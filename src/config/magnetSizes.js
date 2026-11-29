/**
 * Magnet size registry.
 *
 * The classic custom photo magnet is a 2.5" × 2.5" square. The registry generalizes
 * that single hard-coded size so a new physical size (e.g. the 2" × 3" rectangle) only
 * needs an entry here — the photo editor viewport, the baked preview/output canvas, and
 * (eventually) the print template all derive their geometry from `widthIn` / `heightIn`.
 *
 * `aspectRatio` is width / height (a value < 1 is taller than wide, like 2×3).
 */

export const DEFAULT_MAGNET_SIZE_KEY = 'square';

export const MAGNET_SIZES = {
  square: {
    key: 'square',
    label: '2.5" × 2.5" Square',
    shortLabel: '2.5" Square',
    widthIn: 2.5,
    heightIn: 2.5,
    // Target printed size including the slight overcut used on the print sheet
    // (matches PrintTemplatePage's legacy INNER_SQUARE_SIZE_INCHES = 2 9/16").
    printWidthIn: 2.5625,
    printHeightIn: 2.5625,
    // Real vendor "Create Template" values for the square product (print side).
    print: { bleedH: 0.1, bleedV: 0.1, cutH: 0.287, cutV: 0.286, spaceH: 0.097, spaceV: 0.66 },
  },
  rect2x3: {
    key: 'rect2x3',
    label: '2" × 3" Rectangle',
    shortLabel: '2" × 3"',
    widthIn: 2,
    heightIn: 3,
    printWidthIn: 2.0625,
    printHeightIn: 3.0625,
    // Print-side bleed/cut/spacing for the 2×3 come from the vendor's Create Template
    // tool once chosen — left null so nobody trusts fabricated cut-line numbers that
    // would feed a real cutter. The physical size above is what drives the preview.
    print: null,
  },
};

export function getMagnetSize(key) {
  return MAGNET_SIZES[key] || MAGNET_SIZES[DEFAULT_MAGNET_SIZE_KEY];
}

export function getMagnetAspectRatio(key) {
  const s = getMagnetSize(key);
  return s.widthIn / s.heightIn;
}

/**
 * Output pixel dimensions for a baked magnet of this size. The longer physical edge
 * maps to `longEdgePx`, so DPI is consistent across sizes (square → 1200×1200 at the
 * default, 2×3 → 800×1200).
 */
export function getMagnetOutputSize(key, longEdgePx = 1200) {
  const s = getMagnetSize(key);
  const dpi = longEdgePx / Math.max(s.widthIn, s.heightIn);
  return {
    width: Math.round(s.widthIn * dpi),
    height: Math.round(s.heightIn * dpi),
  };
}

/**
 * Resolve a size key from a product document. Admin can set `sizeKey` (or `size` /
 * `magnetSize`) explicitly; otherwise we fall back to a heuristic on the product text
 * so simply naming a product "2x3 Photo Magnet" routes it to the rectangle flow.
 */
export function resolveProductSizeKey(product) {
  if (!product) return DEFAULT_MAGNET_SIZE_KEY;
  const explicit = product.sizeKey || product.size || product.magnetSize;
  if (explicit && MAGNET_SIZES[explicit]) return explicit;

  const text = `${product.description || ''} ${product.name || ''} ${product.title || ''}`.toLowerCase();
  if (/\b2\s*(?:x|by|×|-)\s*3\b|\brectangle\b|\brect\b/.test(text)) return 'rect2x3';
  return DEFAULT_MAGNET_SIZE_KEY;
}
