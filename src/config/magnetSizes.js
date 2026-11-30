/**
 * Magnet size registry.
 *
 * The classic custom photo magnet is a 2.5" × 2.5" square. The registry generalizes
 * that single hard-coded size so a new physical size (e.g. the 2" × 3" rectangle) only
 * needs an entry here — the photo editor viewport, the baked preview/output canvas, and
 * the print template all derive their geometry from `widthIn` / `heightIn`.
 *
 * Base `rect2x3` stores the portrait physical size (2" wide × 3" tall). Customers can
 * flip the *frame* to landscape (3×2) in the editor via `frameOrientation`.
 */

export const DEFAULT_MAGNET_SIZE_KEY = 'square';
export const DEFAULT_FRAME_ORIENTATION = 'portrait';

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
    // Square sheet layout (existing branded template).
    sheet: {
      cols: 2,
      rows: 3,
      cellOrientation: 'square',
    },
  },
  rect2x3: {
    key: 'rect2x3',
    label: '2" × 3" Rectangle',
    shortLabel: '2" × 3"',
    // Portrait base (2 wide × 3 tall). Landscape flips these via orientation helpers.
    widthIn: 2,
    heightIn: 3,
    printWidthIn: 2.0625,
    printHeightIn: 3.0625,
    // Sheet geometry matched to the vendor landscape 2×3 reference on letter (8.5×11):
    // 2 cols × 3 rows of 3"×2" cells, ~0.6" column gutter, ~1.1" row gutter (photo edge to edge).
    print: null,
    sheet: {
      cols: 2,
      rows: 3,
      // Print sheet cells are landscape (3W × 2H), matching the vendor reference page.
      cellOrientation: 'landscape',
      cellWidthIn: 3.0,
      cellHeightIn: 2.0,
      gapXIn: 0.6,
      // Photo-edge to photo-edge vertical gap (labels sit above each photo, outside the frame).
      gapYIn: 1.1,
      pagePaddingXIn: 0.55,
      // Top padding to the first photo row (labels render above this).
      pagePaddingYIn: 0.87,
      estimated: true,
    },
  },
};

export function getMagnetSize(key) {
  return MAGNET_SIZES[key] || MAGNET_SIZES[DEFAULT_MAGNET_SIZE_KEY];
}

export function normalizeFrameOrientation(orientation, sizeKey = DEFAULT_MAGNET_SIZE_KEY) {
  const size = getMagnetSize(sizeKey);
  if (size.widthIn === size.heightIn) return DEFAULT_FRAME_ORIENTATION;
  return orientation === 'landscape' ? 'landscape' : 'portrait';
}

/**
 * Physical W×H for a size, optionally flipped for landscape frame orientation.
 * Square sizes ignore orientation.
 */
export function getOrientedMagnetSize(key, orientation = DEFAULT_FRAME_ORIENTATION) {
  const size = getMagnetSize(key);
  if (size.widthIn === size.heightIn) {
    return { ...size, orientation: DEFAULT_FRAME_ORIENTATION };
  }
  const landscape = normalizeFrameOrientation(orientation, key) === 'landscape';
  const shortEdge = Math.min(size.widthIn, size.heightIn);
  const longEdge = Math.max(size.widthIn, size.heightIn);
  const widthIn = landscape ? longEdge : shortEdge;
  const heightIn = landscape ? shortEdge : longEdge;
  const printShort = Math.min(size.printWidthIn || shortEdge, size.printHeightIn || longEdge);
  const printLong = Math.max(size.printWidthIn || shortEdge, size.printHeightIn || longEdge);
  return {
    ...size,
    orientation: landscape ? 'landscape' : 'portrait',
    widthIn,
    heightIn,
    printWidthIn: landscape ? printLong : printShort,
    printHeightIn: landscape ? printShort : printLong,
  };
}

export function getMagnetAspectRatio(key, orientation = DEFAULT_FRAME_ORIENTATION) {
  const s = getOrientedMagnetSize(key, orientation);
  return s.widthIn / s.heightIn;
}

/**
 * Output pixel dimensions for a baked magnet of this size + frame orientation.
 * The longer physical edge maps to `longEdgePx` so DPI stays consistent.
 */
export function getMagnetOutputSize(key, longEdgePx = 1200, orientation = DEFAULT_FRAME_ORIENTATION) {
  const s = getOrientedMagnetSize(key, orientation);
  const dpi = longEdgePx / Math.max(s.widthIn, s.heightIn);
  return {
    width: Math.round(s.widthIn * dpi),
    height: Math.round(s.heightIn * dpi),
  };
}

export function isRectangularMagnet(key) {
  const s = getMagnetSize(key);
  return s.widthIn !== s.heightIn;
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

  // Cart/order items use `productName`; product docs use name/description/title.
  const text = `${product.description || ''} ${product.name || ''} ${product.title || ''} ${product.productName || ''}`.toLowerCase();
  if (/\b2\s*(?:x|by|×|-)\s*3\b|\brectangle\b|\brect\b/.test(text)) return 'rect2x3';
  return DEFAULT_MAGNET_SIZE_KEY;
}

/** Resolve size key from a photo / order fragment. */
export function resolvePhotoSizeKey(photo, context = null) {
  if (photo?.sizeKey && MAGNET_SIZES[photo.sizeKey]) return photo.sizeKey;
  if (photo?.editMeta?.sizeKey && MAGNET_SIZES[photo.editMeta.sizeKey]) return photo.editMeta.sizeKey;
  if (context?.sizeKey && MAGNET_SIZES[context.sizeKey]) return context.sizeKey;
  return resolveProductSizeKey(context || photo || null);
}

export function resolvePhotoFrameOrientation(photo) {
  const key = resolvePhotoSizeKey(photo);
  const fromMeta =
    photo?.frameOrientation ||
    photo?.editMeta?.frameOrientation ||
    photo?.edit?.frameOrientation;
  return normalizeFrameOrientation(fromMeta, key);
}
