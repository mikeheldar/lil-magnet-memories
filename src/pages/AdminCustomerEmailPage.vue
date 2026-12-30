<template>
  <q-page class="q-pa-md">
    <div class="text-center q-mb-lg">
      <div class="text-h4 text-weight-bold text-primary q-mb-sm">
        <q-icon name="forward_to_inbox" size="32px" class="q-mr-sm" />
        Customer Email
      </div>
      <div class="text-subtitle1 text-grey-7">
        Who we could email: past customers + newsletter signups, deduped
      </div>
    </div>

    <q-banner class="bg-blue-1 text-blue-10 q-mb-md" rounded>
      <template v-slot:avatar>
        <q-icon name="info" color="blue-8" />
      </template>
      Read-only audience view (Phase 1). Nothing on this page sends email or
      changes any data. Unsubscribed or bounced contacts are never counted as
      reachable.
    </q-banner>

    <q-banner v-if="loadError" class="bg-negative text-white q-mb-md" rounded>
      <template v-slot:avatar>
        <q-icon name="error" />
      </template>
      {{ loadError }}
    </q-banner>

    <div class="row q-col-gutter-md q-mb-md">
      <div
        v-for="seg in segmentCards"
        :key="seg.key"
        class="col-6 col-sm-4 col-md-3"
      >
        <q-card
          flat
          bordered
          class="cursor-pointer seg-card"
          :class="{ 'seg-card--active': selectedSegment === seg.key }"
          @click="selectedSegment = seg.key"
        >
          <q-card-section class="q-pa-sm">
            <div class="text-caption text-grey-7">{{ seg.label }}</div>
            <div class="text-h5 text-weight-bold">
              <q-skeleton v-if="loading" type="text" width="40px" />
              <span v-else>{{ seg.count }}</span>
            </div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <div v-if="!loading && !loadError" class="text-caption text-grey-7 q-mb-md">
      {{ counts.total }} unique contacts · {{ counts.unreachable }} unsubscribed/bounced
      · skipped {{ skipped.nonPurchase }} cancelled/failed orders,
      {{ skipped.internal }} internal, {{ skipped.test }} test,
      {{ skipped.noEmail }} without a valid email
      <span v-if="skipped.undated">
        · {{ skipped.undated }} orders had no date (counted, but not in "last order" segments)
      </span>
    </div>

    <q-card>
      <q-card-section>
        <div class="row items-center q-col-gutter-md q-mb-md">
          <div class="col-12 col-md-4">
            <q-input
              v-model="search"
              dense
              filled
              clearable
              label="Search name or email"
            >
              <template v-slot:prepend>
                <q-icon name="search" />
              </template>
            </q-input>
          </div>
          <div class="col-auto">
            <q-chip color="primary" text-color="white" icon="people">
              {{ selectedLabel }}: {{ visibleContacts.length }}
            </q-chip>
          </div>
          <q-space />
          <div class="col-auto">
            <q-btn
              color="grey-7"
              icon="refresh"
              label="Refresh"
              flat
              :loading="loading"
              @click="load"
            />
            <q-btn
              color="primary"
              icon="download"
              label="Export CSV"
              class="q-ml-sm"
              :disable="visibleContacts.length === 0"
              @click="exportCsv"
            />
          </div>
        </div>

        <q-table
          :rows="visibleContacts"
          :columns="columns"
          row-key="email"
          :loading="loading"
          flat
          :pagination="{ rowsPerPage: 25, sortBy: 'lastOrderAt', descending: true }"
          no-data-label="No contacts in this segment"
        />
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script>
import { ref, computed, onMounted } from 'vue';
import { useQuasar, useMeta, exportFile, date } from 'quasar';
import { firebaseService } from '../services/firebaseService';
import {
  buildContacts,
  segmentContacts,
  segmentCounts,
  daysSince,
  SEGMENTS,
} from '../utils/emailAudience';

export default {
  name: 'AdminCustomerEmailPage',
  setup() {
    useMeta({
      title: 'Customer Email - Lil Magnet Memories',
      meta: {
        robots: { name: 'robots', content: 'noindex, nofollow' },
      },
    });

    const $q = useQuasar();
    const contacts = ref([]);
    const skipped = ref({ noEmail: 0, internal: 0, test: 0, nonPurchase: 0, undated: 0 });
    const loading = ref(false);
    const loadError = ref('');
    const search = ref('');
    const selectedSegment = ref('customers');

    const fmt = (d) => (d ? date.formatDate(d, 'MMM D, YYYY') : '—');

    const columns = [
      {
        name: 'name',
        label: 'Name',
        field: (r) => [r.firstName, r.lastName].filter(Boolean).join(' ') || '—',
        align: 'left',
        sortable: true,
      },
      { name: 'email', label: 'Email', field: 'email', align: 'left', sortable: true },
      { name: 'orderCount', label: 'Orders', field: 'orderCount', align: 'right', sortable: true },
      {
        name: 'totalSpent',
        label: 'Spent',
        field: 'totalSpent',
        align: 'right',
        sortable: true,
        format: (v) => '$' + Number(v || 0).toFixed(2),
      },
      {
        name: 'lastOrderAt',
        label: 'Last order',
        field: 'lastOrderAt',
        align: 'left',
        sortable: true,
        sort: (a, b) => (a?.getTime() || 0) - (b?.getTime() || 0),
        format: (v) => (v ? `${fmt(v)} (${daysSince(v)}d)` : '—'),
      },
      {
        name: 'sources',
        label: 'Source',
        field: (r) => r.sources.join(' + '),
        align: 'left',
      },
      { name: 'status', label: 'Status', field: 'status', align: 'left', sortable: true },
    ];

    const counts = computed(() => segmentCounts(contacts.value));

    const segmentCards = computed(() =>
      SEGMENTS.map((s) => ({ ...s, count: counts.value[s.key] ?? 0 }))
    );

    const selectedLabel = computed(
      () => (SEGMENTS.find((s) => s.key === selectedSegment.value) || SEGMENTS[0]).label
    );

    const visibleContacts = computed(() => {
      const rows = segmentContacts(contacts.value, selectedSegment.value);
      const term = (search.value || '').trim().toLowerCase();
      if (!term) return rows;
      return rows.filter(
        (c) =>
          c.email.includes(term) ||
          `${c.firstName} ${c.lastName}`.toLowerCase().includes(term)
      );
    });

    const load = async () => {
      loading.value = true;
      loadError.value = '';
      try {
        // getOrdersForAnalytics: no orderBy, so legacy orders missing a date
        // field aren't silently dropped by Firestore.
        const [orders, subscribers] = await Promise.all([
          firebaseService.getOrdersForAnalytics(),
          firebaseService.getNewsletterSubscribers().catch((e) => {
            console.warn('Newsletter subscribers unavailable:', e);
            return [];
          }),
        ]);
        const built = buildContacts(orders, subscribers);
        contacts.value = built.contacts;
        skipped.value = built.skipped;
      } catch (error) {
        console.error('Error building email audience:', error);
        loadError.value =
          error.code === 'permission-denied'
            ? 'Permission denied — admin access is required.'
            : 'Could not load orders. Please try again.';
        contacts.value = [];
      } finally {
        loading.value = false;
      }
    };

    const csvEscape = (val) => {
      const str = String(val ?? '');
      return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };

    const exportCsv = () => {
      const header = [
        'email',
        'first_name',
        'last_name',
        'order_count',
        'total_spent',
        'first_order',
        'last_order',
        'days_since_last_order',
        'product_types',
        'sources',
        'status',
      ];
      const ymd = (d) => (d ? date.formatDate(d, 'YYYY-MM-DD') : '');
      const lines = visibleContacts.value.map((c) =>
        [
          c.email,
          c.firstName,
          c.lastName,
          c.orderCount,
          c.totalSpent.toFixed(2),
          ymd(c.firstOrderAt),
          ymd(c.lastOrderAt),
          daysSince(c.lastOrderAt) ?? '',
          c.productTypes.join('|'),
          c.sources.join('|'),
          c.status,
        ]
          .map(csvEscape)
          .join(',')
      );
      const csv = [header.join(','), ...lines].join('\n');
      const fileName = `customer-email-${selectedSegment.value}-${date.formatDate(new Date(), 'YYYYMMDD')}.csv`;
      if (!exportFile(fileName, csv, 'text/csv')) {
        $q.notify({ type: 'negative', message: 'Browser blocked the download', position: 'top' });
      }
    };

    onMounted(load);

    return {
      contacts,
      skipped,
      counts,
      segmentCards,
      selectedSegment,
      selectedLabel,
      visibleContacts,
      columns,
      loading,
      loadError,
      search,
      load,
      exportCsv,
    };
  },
};
</script>

<style lang="scss" scoped>
.q-page {
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  min-height: 100vh;
}
.seg-card {
  transition: box-shadow 0.15s ease;
}
.seg-card--active {
  border-color: var(--q-primary);
  box-shadow: 0 0 0 2px var(--q-primary) inset;
}
</style>
