// Email audience builder — Phase 1 of the in-house past-customer email plan
// (~/system/projects/plans/lil_magnet_customer_email_inhouse.md). No Klaviyo.
//
// Pure functions only: given raw `orders` and `newsletter_subscribers` docs,
// build one deduped contact per lowercased email plus segment counts.
// Nothing here writes to Firestore or sends email. The server-side
// rebuildEmailContacts job (later phase) should apply these same rules.

export const MS_DAY = 24 * 60 * 60 * 1000;

// Orders that never became a real purchase don't make someone a customer.
// (pending_payment is kept: pay-at-event orders legitimately sit there.)
export const NON_PURCHASE_STATUSES = [
  'cancelled',
  'payment_failed',
  'no_payment_details',
  'failed',
];

// Our own inboxes — never part of a marketing audience.
export const INTERNAL_EMAILS = [
  'michael.helmandarley@gmail.com',
  'amy.helmandarley@gmail.com',
  'info@lilmagnetmemories.com',
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email) {
  if (typeof email !== 'string') return '';
  const e = email.trim().toLowerCase();
  return EMAIL_RE.test(e) ? e : '';
}

// Tolerant timestamp handling (Firestore Timestamp, ms, ISO, Date, {seconds}).
export function toDate(ts) {
  if (ts === null || ts === undefined || ts === '') return null;
  try {
    let d;
    if (typeof ts.toDate === 'function') d = ts.toDate();
    else if (ts instanceof Date) d = ts;
    else if (typeof ts === 'object' && 'seconds' in ts)
      d = new Date(ts.seconds * 1000 + (ts.nanoseconds || 0) / 1e6);
    else d = new Date(ts);
    return isNaN(d.getTime()) ? null : d;
  } catch {
    return null;
  }
}

// Same precedence as the sales dashboard.
export function orderDate(order) {
  return (
    toDate(order.submissionDateClient) ||
    toDate(order.submissionDate) ||
    toDate(order.createdAt)
  );
}

function isTestOrder(order) {
  return (
    order.isTest === true || order.isTesting === true || order.testOrder === true
  );
}

function productTypesOf(order) {
  const types = new Set();
  (Array.isArray(order.cartItems) ? order.cartItems : []).forEach((item) => {
    const t = item?.sizeKey || item?.productType || item?.productId;
    if (t) types.add(String(t));
  });
  return [...types];
}

/**
 * Build deduped contacts from orders + newsletter subscribers.
 * opts.extraInternalEmails: more addresses to exclude.
 * opts.suppressed: emails that must be treated as unsubscribed.
 * @returns {{contacts: object[], skipped: object}}
 */
export function buildContacts(orders = [], subscribers = [], opts = {}) {
  const internal = new Set(
    [...INTERNAL_EMAILS, ...(opts.extraInternalEmails || [])].map((e) =>
      String(e).trim().toLowerCase()
    )
  );
  const skipped = { noEmail: 0, internal: 0, test: 0, nonPurchase: 0, undated: 0 };
  const map = new Map();

  const get = (email) => {
    if (!map.has(email)) {
      map.set(email, {
        email,
        firstName: '',
        lastName: '',
        orderCount: 0,
        totalSpent: 0,
        firstOrderAt: null,
        lastOrderAt: null,
        productTypes: [],
        sources: [],
        status: 'subscribed',
        newsletterAt: null,
      });
    }
    return map.get(email);
  };

  orders.forEach((order) => {
    if (!order) return;
    const email = normalizeEmail(order.customer?.email);
    if (!email) return void skipped.noEmail++;
    if (internal.has(email)) return void skipped.internal++;
    if (isTestOrder(order)) return void skipped.test++;
    if (NON_PURCHASE_STATUSES.includes(order.status))
      return void skipped.nonPurchase++;

    const c = get(email);
    if (!c.sources.includes('order')) c.sources.push('order');
    if (!c.firstName && order.customer.firstName)
      c.firstName = String(order.customer.firstName).trim();
    if (!c.lastName && order.customer.lastName)
      c.lastName = String(order.customer.lastName).trim();
    c.orderCount += 1;
    c.totalSpent += Number(order.totalAmount) || 0;
    productTypesOf(order).forEach((t) => {
      if (!c.productTypes.includes(t)) c.productTypes.push(t);
    });
    const d = orderDate(order);
    if (!d) {
      skipped.undated++;
      return;
    }
    if (!c.firstOrderAt || d < c.firstOrderAt) c.firstOrderAt = d;
    if (!c.lastOrderAt || d > c.lastOrderAt) c.lastOrderAt = d;
  });

  subscribers.forEach((s) => {
    const email = normalizeEmail(s?.email);
    if (!email) return void skipped.noEmail++;
    if (internal.has(email)) return void skipped.internal++;
    const c = get(email);
    if (!c.sources.includes('newsletter')) c.sources.push('newsletter');
    c.newsletterAt = toDate(s.subscribedAt) || c.newsletterAt;
    // An unsubscribe/bounce always wins — never re-subscribe someone.
    const st = String(s.status || '').toLowerCase();
    if (st === 'unsubscribed' || st === 'bounced') c.status = st;
  });

  (opts.suppressed || []).forEach((e) => {
    const c = map.get(normalizeEmail(e));
    if (c) c.status = 'unsubscribed';
  });

  const contacts = [...map.values()].map((c) => ({
    ...c,
    totalSpent: Math.round(c.totalSpent * 100) / 100,
  }));
  contacts.sort(
    (a, b) => (b.lastOrderAt?.getTime() || 0) - (a.lastOrderAt?.getTime() || 0)
  );
  return { contacts, skipped };
}

export function daysSince(d, now = new Date()) {
  return d ? Math.floor((now.getTime() - d.getTime()) / MS_DAY) : null;
}

const lapsed = (days) => (c, now) => (daysSince(c.lastOrderAt, now) ?? -1) >= days;

// Segments shown on the admin page. Only status 'subscribed' is reachable.
export const SEGMENTS = [
  { key: 'all', label: 'Everyone reachable', test: () => true },
  { key: 'customers', label: 'Past customers (1+ order)', test: (c) => c.orderCount >= 1 },
  { key: 'once', label: 'Ordered once', test: (c) => c.orderCount === 1 },
  { key: 'repeat', label: 'Ordered 2+ times', test: (c) => c.orderCount >= 2 },
  { key: 'lapsed60', label: 'Last order 60+ days ago', test: lapsed(60) },
  { key: 'lapsed120', label: 'Last order 120+ days ago', test: lapsed(120) },
  { key: 'lapsed365', label: 'Last order 365+ days ago', test: lapsed(365) },
  { key: 'newsletterOnly', label: 'Newsletter only (never ordered)', test: (c) => c.orderCount === 0 },
];

export function segmentContacts(contacts, key, now = new Date()) {
  const seg = SEGMENTS.find((s) => s.key === key) || SEGMENTS[0];
  return contacts.filter((c) => c.status === 'subscribed' && seg.test(c, now));
}

export function segmentCounts(contacts, now = new Date()) {
  const out = {};
  SEGMENTS.forEach((s) => {
    out[s.key] = segmentContacts(contacts, s.key, now).length;
  });
  out.total = contacts.length;
  out.unreachable = contacts.filter((c) => c.status !== 'subscribed').length;
  return out;
}
