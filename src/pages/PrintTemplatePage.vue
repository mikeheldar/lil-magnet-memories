<template>
  <q-page class="q-pa-md print-template-page">
    <div class="text-center q-mb-lg no-print">
      <div v-if="orderNumber" class="text-body1 text-grey-7 q-mb-sm">
        Order #{{ orderNumber }}
      </div>
      <div class="q-mt-md">
        <q-btn
          color="primary"
          icon="print"
          label="Print"
          @click="handlePrint"
        />
        <q-btn
          flat
          icon="arrow_back"
          label="Back to Orders"
          @click="$router.push('/orders')"
          class="q-ml-sm"
        />
        <q-btn
          flat
          label="Reset All Images"
          @click="resetAllTransforms"
          class="q-ml-sm"
        />
      </div>
      <div class="q-mt-sm text-caption text-grey-7">
        Click and drag to pan, scroll to zoom. Changes apply to all copies of
        the same image.
      </div>
    </div>

    <!-- Print Pages Container: single sticky tools column + all pages -->
    <div class="print-container">
      <div class="print-workspace">
        <!-- In-flow spacer: fixed panel is positioned from this rect (layout uses transform; sticky breaks) -->
        <div
          ref="printToolsSpacerRef"
          class="print-tools-spacer no-print"
          aria-hidden="true"
        />
        <div ref="printToolsPanelRef" class="print-controls print-controls--fixed">
          <!-- Section: Fine Adjustments -->
          <div class="controls-section">
            <div class="controls-section-header" @click="sectionFineOpen = !sectionFineOpen">
              <span class="controls-section-title">Fine Adjustments</span>
              <q-icon :name="sectionFineOpen ? 'expand_less' : 'expand_more'" size="sm" />
            </div>
            <div v-show="sectionFineOpen" class="controls-section-body">
              <div class="controls-subheader">
                <span class="label">Selected:</span>
                <span class="value" :title="selectedPhotoLabel">{{ selectedPhotoLabel }}</span>
              </div>
              <div v-if="selectedPhotoKey" class="controls-row q-mb-sm">
                <q-toggle
                  :model-value="!isSelectedPhotoLocked"
                  color="primary"
                  dense
                  :icon="isSelectedPhotoLocked ? 'lock' : 'lock_open'"
                  :label="isSelectedPhotoLocked ? (isPhotoUserEdited(findPhotoByKey(selectedPhotoKey)) ? 'Locked (user edit)' : 'Locked') : 'Unlocked for adjust'"
                  @update:model-value="setSelectedPhotoUnlocked"
                />
              </div>
              <div class="controls-group">
            <div class="controls-row">
              <q-btn
                dense
                round
                icon="zoom_in"
                color="primary"
                @click="adjustScale(zoomStep)"
                :disable="!selectedPhotoKey || isSelectedPhotoLocked"
              />
              <q-btn
                dense
                round
                icon="zoom_out"
                color="primary"
                @click="adjustScale(-zoomStep)"
                :disable="!selectedPhotoKey || isSelectedPhotoLocked"
              />
            </div>
            <div class="controls-row move-controls">
              <q-btn
                dense
                round
                icon="keyboard_arrow_up"
                color="primary"
                @click="adjustPosition('y', moveStep * -1)"
                :disable="!selectedPhotoKey || isSelectedPhotoLocked"
              />
              <div class="controls-row-horizontal">
                <q-btn
                  dense
                  round
                  icon="keyboard_arrow_left"
                  color="primary"
                  @click="adjustPosition('x', moveStep * -1)"
                  :disable="!selectedPhotoKey || isSelectedPhotoLocked"
                />
                <q-btn
                  dense
                  round
                  icon="keyboard_arrow_right"
                  color="primary"
                  @click="adjustPosition('x', moveStep)"
                  :disable="!selectedPhotoKey || isSelectedPhotoLocked"
                />
              </div>
              <q-btn
                dense
                round
                icon="keyboard_arrow_down"
                color="primary"
                @click="adjustPosition('y', moveStep)"
                :disable="!selectedPhotoKey || isSelectedPhotoLocked"
              />
            </div>
            <div class="controls-row">
              <q-btn
                dense
                color="primary"
                icon="rotate_90_degrees_cw"
                label="Rotate"
                @click="rotateSelected(90)"
                :disable="!selectedPhotoKey || isSelectedPhotoLocked"
              />
            </div>
            <div class="controls-row">
              <q-btn
                dense
                color="negative"
                icon="restart_alt"
                label="Reset Selected"
                @click="resetSelectedTransform"
                :disable="!selectedPhotoKey || isSelectedPhotoLocked"
              />
            </div>
            <div class="controls-row q-mt-sm">
              <q-btn
                dense
                color="primary"
                icon="zoom_in"
                label="Auto Zoom"
                @click="autoZoom"
                :disable="!selectedPhotoKey || isSelectedPhotoLocked"
              />
            </div>
              </div>
            </div>
          </div>
          <!-- Section: Color Adjustments (default collapsed) -->
          <div class="controls-section">
            <div class="controls-section-header" @click="sectionColorOpen = !sectionColorOpen">
              <span class="controls-section-title">Color Adjustments</span>
              <q-icon :name="sectionColorOpen ? 'expand_less' : 'expand_more'" size="sm" />
            </div>
            <div v-show="sectionColorOpen" class="controls-section-body">
              <div class="q-mt-sm">
              <div class="text-caption q-mb-xs">Brightness</div>
              <q-slider
                v-model="getColorSettings().brightness"
                :min="0"
                :max="200"
                :step="1"
                :label-value="`${getColorSettings().brightness}%`"
                @update:model-value="updateColorSettings"
                :disable="!selectedPhotoKey || isSelectedPhotoLocked"
                dense
              />
            </div>
            <div class="q-mt-sm">
              <div class="text-caption q-mb-xs">Contrast</div>
              <q-slider
                v-model="getColorSettings().contrast"
                :min="0"
                :max="200"
                :step="1"
                :label-value="`${getColorSettings().contrast}%`"
                @update:model-value="updateColorSettings"
                :disable="!selectedPhotoKey || isSelectedPhotoLocked"
                dense
              />
            </div>
            <div class="q-mt-sm">
              <div class="text-caption q-mb-xs">Saturation</div>
              <q-slider
                v-model="getColorSettings().saturation"
                :min="0"
                :max="200"
                :step="1"
                :label-value="`${getColorSettings().saturation}%`"
                @update:model-value="updateColorSettings"
                :disable="!selectedPhotoKey || isSelectedPhotoLocked"
                dense
              />
            </div>
            <div class="controls-row q-mt-sm">
              <q-btn
                dense
                color="primary"
                icon="restart_alt"
                label="Reset Color"
                @click="resetColorSettings"
                :disable="!selectedPhotoKey || isSelectedPhotoLocked"
              />
            </div>
            </div>
          </div>
          <!-- Section: Custom border frame -->
          <div class="controls-section">
            <div class="controls-section-header" @click="sectionBorderOpen = !sectionBorderOpen">
              <span class="controls-section-title">Custom border frame</span>
              <q-icon :name="sectionBorderOpen ? 'expand_less' : 'expand_more'" size="sm" />
            </div>
            <div v-show="sectionBorderOpen" class="controls-section-body">
              <div class="q-mt-sm">
                <q-btn
                  dense
                  color="primary"
                  icon="photo_frame"
                  :label="selectedBorderFrame ? borderFrameDisplayName(selectedBorderFrame) : 'Choose border…'"
                  @click="openBorderFrameDialog"
                  class="full-width border-frame-btn"
                />
                <q-btn
                  v-if="selectedBorderFrame"
                  dense
                  flat
                  color="grey"
                  label="Remove frame"
                  @click="selectedBorderFrame = null"
                  class="full-width q-mt-xs"
                />
              </div>
            </div>
          </div>
        </div>
        <div class="print-pages-column">
          <div
            v-for="(page, pageIndex) in pages"
            :key="pageIndex"
            class="print-page-wrapper"
          >
            <div
              class="print-page"
              :class="{ 'print-page--rect2x3': page.layout === 'rect2x3' }"
            >
              <!-- 2×3 rectangle sheet: same unit as squares (outer frame + corners + inner photo) -->
              <div v-if="page.layout === 'rect2x3'" class="print-grid print-grid--rect2x3">
                <div
                  v-for="(photo, gridIndex) in page.photos"
                  :key="`rect-${pageIndex}-${gridIndex}-${getPhotoKey(photo)}`"
                  class="print-rect-container"
                >
                  <!-- Outer cutting rectangle (mirrors square outer-frame) -->
                  <svg class="outer-frame primary rect-outer-frame" viewBox="0 0 150 100" preserveAspectRatio="none">
                    <rect x="0.5" y="0.5" width="149" height="99" rx="0.5" ry="0.5" />
                  </svg>
                  <svg class="outer-frame secondary rect-outer-frame" viewBox="0 0 150 100" preserveAspectRatio="none">
                    <rect x="0.5" y="0.5" width="149" height="99" rx="0.5" ry="0.5" />
                  </svg>

                  <div class="corner-triangle corner-triangle-outer corner-triangle-top-left" aria-hidden="true" />
                  <div class="corner-triangle corner-triangle-inner corner-triangle-inner-top-left" aria-hidden="true" />
                  <div class="corner-triangle corner-triangle-outer corner-triangle-top-right" aria-hidden="true" />
                  <div class="corner-triangle corner-triangle-inner corner-triangle-inner-top-right" aria-hidden="true" />
                  <div class="corner-triangle corner-triangle-outer corner-triangle-bottom-left" aria-hidden="true" />
                  <div class="corner-triangle corner-triangle-inner corner-triangle-inner-bottom-left" aria-hidden="true" />
                  <div class="corner-triangle corner-triangle-outer corner-triangle-bottom-right" aria-hidden="true" />
                  <div class="corner-triangle corner-triangle-inner corner-triangle-inner-bottom-right" aria-hidden="true" />

                  <div class="border-text border-text-top rect-border-text">Li'l Magnet Memories</div>
                  <div class="border-text border-text-bottom rect-border-text">lilmagnetmemories.com</div>

                  <!-- Inner 3×2 photo rectangle (blue when selected / test) -->
                  <div
                    class="print-rect"
                    :class="{
                      'selected-photo': isPhotoSelected(photo),
                      'test-environment': isTestEnvironment,
                      'photo-locked': isPhotoLocked(photo),
                    }"
                  >
                    <div v-if="isPhotoLocked(photo)" class="photo-lock-badge no-print" aria-hidden="true">
                      <q-icon name="lock" size="14px" />
                    </div>
                    <!-- Sheet rotate is on its own layer so pan/zoom style can't clobber it -->
                    <div
                      class="rect-sheet-rotate"
                      :class="{ 'rect-sheet-rotate--on': needsSheetRotate(photo) }"
                    >
                      <div
                        class="image-wrapper"
                        :class="{ 'image-wrapper--locked': isPhotoLocked(photo) }"
                        :style="getRectImageStyle(photo)"
                        @mousedown="startDrag($event, photo)"
                        @touchstart="startDrag($event, photo)"
                        @wheel.prevent="handleWheel($event, photo)"
                        @click.stop="selectPhoto(photo)"
                      >
                        <img
                          :src="getImageSource(photo)"
                          :alt="photo.name || `Photo ${gridIndex + 1}`"
                          class="print-image"
                          draggable="false"
                          @load="handleImageLoad($event, photo)"
                          @error="handleImageError($event, photo)"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Classic 2.5" square branded sheet -->
              <div v-else class="print-grid">
                <div
                  v-for="(photo, gridIndex) in page.photos"
                  :key="`${pageIndex}-${gridIndex}-${getPhotoKey(photo)}`"
                  class="print-square-container"
                >
              <!-- Outer cutting square template -->
              <svg class="outer-frame primary" viewBox="0 0 100 100">
                <rect
                  x="0.5"
                  y="0.5"
                  width="99"
                  height="99"
                  rx="0.5"
                  ry="0.5"
                />
              </svg>
              <svg class="outer-frame secondary" viewBox="0 0 100 100">
                <rect
                  x="0.5"
                  y="0.5"
                  width="99"
                  height="99"
                  rx="0.5"
                  ry="0.5"
                />
              </svg>

              <!-- Corner triangles: original 34px border geometry; outer #333 outline, inner #fff fill (saves ink) -->
              <div class="corner-triangle corner-triangle-outer corner-triangle-top-left" aria-hidden="true"></div>
              <div class="corner-triangle corner-triangle-inner corner-triangle-inner-top-left" aria-hidden="true"></div>
              <div class="corner-triangle corner-triangle-outer corner-triangle-top-right" aria-hidden="true"></div>
              <div class="corner-triangle corner-triangle-inner corner-triangle-inner-top-right" aria-hidden="true"></div>
              <div class="corner-triangle corner-triangle-outer corner-triangle-bottom-left" aria-hidden="true"></div>
              <div class="corner-triangle corner-triangle-inner corner-triangle-inner-bottom-left" aria-hidden="true"></div>
              <div class="corner-triangle corner-triangle-outer corner-triangle-bottom-right" aria-hidden="true"></div>
              <div class="corner-triangle corner-triangle-inner corner-triangle-inner-bottom-right" aria-hidden="true"></div>

              <!-- Border text labels -->
              <div class="border-text border-text-top">Li'l Magnet Memories</div>
              <div class="border-text border-text-bottom">Li'l Magnet Memories</div>
              <div class="border-text border-text-left">lilmagnetmemories.com</div>
              <div class="border-text border-text-right">lilmagnetmemories.com</div>

              <!-- Inner square frame for image -->
              <div
                class="print-square"
                :class="{
                  'selected-photo': isPhotoSelected(photo),
                  'test-environment': isTestEnvironment,
                  'photo-locked': isPhotoLocked(photo),
                }"
              >
                <div v-if="isPhotoLocked(photo)" class="photo-lock-badge no-print" aria-hidden="true">
                  <q-icon name="lock" size="14px" />
                </div>
                <!-- Guide lines for cutting alignment - shown in all environments -->
                <svg
                  class="guide-lines"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  <!-- Horizontal lines (two parallel lines) -->
                  <line
                    x1="0"
                    y1="33.33"
                    x2="100"
                    y2="33.33"
                    stroke="#ffffff"
                    stroke-width="0.3"
                    vector-effect="non-scaling-stroke"
                  />
                  <line
                    x1="0"
                    y1="66.67"
                    x2="100"
                    y2="66.67"
                    stroke="#ffffff"
                    stroke-width="0.3"
                    vector-effect="non-scaling-stroke"
                  />
                  <!-- Vertical lines (two parallel lines) -->
                  <line
                    x1="33.33"
                    y1="0"
                    x2="33.33"
                    y2="100"
                    stroke="#ffffff"
                    stroke-width="0.3"
                    vector-effect="non-scaling-stroke"
                  />
                  <line
                    x1="66.67"
                    y1="0"
                    x2="66.67"
                    y2="100"
                    stroke="#ffffff"
                    stroke-width="0.3"
                    vector-effect="non-scaling-stroke"
                  />
                </svg>
                <div
                  class="image-wrapper"
                  :class="{ 'image-wrapper--locked': isPhotoLocked(photo) }"
                  :style="getImageStyle(photo)"
                  @mousedown="startDrag($event, photo)"
                  @touchstart="startDrag($event, photo)"
                  @wheel.prevent="handleWheel($event, photo)"
                  @click.stop="selectPhoto(photo)"
                >
                  <img
                    :src="getImageSource(photo)"
                    :alt="photo.name || `Photo ${gridIndex + 1}`"
                    class="print-image"
                    draggable="false"
                    @load="handleImageLoad($event, photo)"
                    @error="handleImageError($event, photo)"
                  />
                </div>
                <div
                  v-if="selectedBorderFrame"
                  class="border-frame-overlay"
                  :style="borderFrameOverlayStyle(selectedBorderFrame)"
                />
              </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Custom border frame picker dialog -->
    <q-dialog v-model="showBorderFrameDialog" persistent>
      <q-card style="min-width: 320px; max-width: 90vw;">
        <q-card-section>
          <div class="text-h6">Choose border frame</div>
        </q-card-section>
        <q-card-section class="q-pt-none">
          <div v-if="borderFrameList.length === 0" class="text-body2 text-grey-7">
            No border frames available. Add frames in the Frame Library.
          </div>
          <div v-else class="border-frame-list">
            <div
              v-for="frame in borderFrameList"
              :key="frame.id"
              class="border-frame-option row items-center q-pa-sm q-mb-sm"
              :class="{ 'border-frame-option-selected': selectedBorderFrame === frame.url }"
              @click="selectBorderFrame(frame)"
            >
              <img
                :src="frame.url"
                :alt="frame.name"
                class="border-frame-thumb"
              />
              <span class="q-ml-sm text-body2">{{ frame.name }}</span>
            </div>
            <q-btn
              flat
              label="None"
              @click="selectBorderFrame(null)"
              class="full-width q-mt-sm"
            />
          </div>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="Close" color="primary" v-close-popup />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue';
import { useRoute } from 'vue-router';
import { useMeta } from 'quasar';
import { config } from '../config/environment.js';
import { getPrintTemplateFrames } from '../services/frameCatalogService.js';
import {
  getMagnetSize,
  resolvePhotoSizeKey,
} from '../config/magnetSizes.js';

export default {
  name: 'PrintTemplatePage',
  setup() {
    useMeta({
      title: 'Print Template - Lil Magnet Memories',
      meta: {
        description: {
          name: 'description',
          content: 'Print template for custom photo magnets. Optimized layout for printing customer orders.'
        },
        robots: {
          name: 'robots',
          content: 'noindex, nofollow'
        }
      }
    });

    const route = useRoute();
    const photos = ref([]);
    const orderNumber = ref('');

    // Transformation tracking: map photo URL to transform state
    const photoTransforms = ref({});
    const selectedPhotoKey = ref(null);
    // Per-photo lock choice. Absent means user-edited photos stay locked.
    const lockChoice = ref({});

    const INNER_SQUARE_SIZE_INCHES = 2.5625; // 2 9/16 inches target print size
    const INNER_SQUARE_SIZE_PX = INNER_SQUARE_SIZE_INCHES * 96;
    const ZOOM_STEP = 0.05;
    const MOVE_STEP = 5;

    // Drag state
    const isDragging = ref(false);
    const dragPhoto = ref(null); // Store the photo object being dragged
    const dragPhotoUrl = ref(null);
    const dragStartX = ref(0);
    const dragStartY = ref(0);
    const dragStartTransform = ref({ scale: 1, x: 0, y: 0 });
    const hasMoved = ref(false); // Track if touch has moved (to distinguish drag from scroll attempt)

    // Color settings for photos
    const photoColorSettings = ref({}); // key -> { brightness, contrast, saturation }

    // Custom border frame: selected overlay URL (null = no frame)
    const selectedBorderFrame = ref(null);
    const borderFrameList = ref([]);
    const showBorderFrameDialog = ref(false);

    // Collapsible toolbar sections (Color default collapsed)
    const sectionFineOpen = ref(true);
    const sectionColorOpen = ref(false);
    const sectionBorderOpen = ref(true);

    // Fixed-position print tools (Quasar layout transform breaks position: sticky)
    const printToolsSpacerRef = ref(null);
    const printToolsPanelRef = ref(null);
    let printToolsResizeObserver = null;

    /** Sync fixed print tools: horizontal = spacer (scrolls with layout); vertical = under header until footer. */
    const updatePrintToolsFixedPosition = () => {
      const spacer = printToolsSpacerRef.value;
      const panel = printToolsPanelRef.value;
      if (!spacer || !panel) return;

      const r = spacer.getBoundingClientRect();
      panel.style.left = `${Math.round(r.left)}px`;
      panel.style.width = `${Math.round(r.width)}px`;

      const mdUp = window.matchMedia('(min-width: 768px)').matches;
      const minTop = mdUp ? 64 + 48 + 8 : 84 + 8;
      const footerGap = 12;
      const viewportPad = 16;
      const minPanelScrollHeight = 120;

      const panelH = panel.offsetHeight || 0;
      const footer = document.querySelector('.site-footer');

      let top = minTop;
      if (footer && panelH > 0) {
        const fr = footer.getBoundingClientRect();
        const maxTopSoBottomClearsFooter = fr.top - footerGap - panelH;
        top = Math.min(minTop, maxTopSoBottomClearsFooter);
      }
      top = Math.max(0, top);
      panel.style.top = `${Math.round(top)}px`;

      let maxH = window.innerHeight - top - viewportPad;
      if (footer) {
        const fr = footer.getBoundingClientRect();
        maxH = Math.min(maxH, fr.top - top - footerGap);
      }
      maxH = Math.max(minPanelScrollHeight, maxH);
      panel.style.maxHeight = `${Math.round(maxH)}px`;

      const stacked = window.matchMedia('(max-width: 900px)').matches;
      if (stacked) {
        spacer.style.minHeight = `${Math.ceil(panel.offsetHeight)}px`;
      } else {
        spacer.style.minHeight = '';
      }
    };

    // Image dimensions storage: key -> { width, height }
    const photoDimensions = ref({});

    const loadBorderFrameList = async () => {
      try {
        borderFrameList.value = await getPrintTemplateFrames();
      } catch (e) {
        borderFrameList.value = [];
      }
    };

    /** Style object for overlay (keeps template free of nested quotes / template literals). */
    const borderFrameOverlayStyle = (frameUrl) => ({
      backgroundImage: frameUrl ? `url("${frameUrl}")` : 'none',
    });

    const openBorderFrameDialog = async () => {
      if (borderFrameList.value.length === 0) await loadBorderFrameList();
      showBorderFrameDialog.value = true;
    };

    const selectBorderFrame = (frame) => {
      selectedBorderFrame.value = frame?.url || null;
      showBorderFrameDialog.value = false;
    };

    const borderFrameDisplayName = (frameUrl) => {
      if (!frameUrl) return '';
      const match = borderFrameList.value.find((frame) => frame.url === frameUrl);
      if (match?.name) return match.name;
      return frameUrl.split('/').pop()?.replace(/\.[^.]+$/, '') || 'Frame';
    };

    // Get unique photo identifier
    const getPhotoKey = (photo) => {
      return photo.url || photo.name || 'unknown';
    };

    // Calculate scale for normal mode (contain - fits long dimension, whitespace on short)
    const calculateNormalScale = (imgWidth, imgHeight) => {
      const containerSize = INNER_SQUARE_SIZE_PX;
      const scaleX = containerSize / imgWidth;
      const scaleY = containerSize / imgHeight;
      // Use smaller scale to fit entire image (contain behavior)
      return Math.min(scaleX, scaleY);
    };

    // Calculate scale to fill square completely (touches all four sides, no whitespace)
    const calculateAutoScale = (imgWidth, imgHeight) => {
      const containerSize = INNER_SQUARE_SIZE_PX;
      const scaleX = containerSize / imgWidth;
      const scaleY = containerSize / imgHeight;
      // Use larger scale to ensure image touches all four sides of the blue inner square
      return Math.max(scaleX, scaleY);
    };

    // Inner 2×3 photo box in CSS px (3"×2" plus 2mm on every edge), matching the print cell.
    const RECT_INNER_W_PX = (3 + 4 / 25.4) * 96;
    const RECT_INNER_H_PX = (2 + 4 / 25.4) * 96;
    // Set once an incoming rect photo has been fitted, so a later scale of 1 is a real reset.
    const photoRectFitted = ref({});

    // object-fit:contain scale that makes the bitmap touch every edge of the box.
    const coverScaleForBox = (imgWidth, imgHeight, boxWidth, boxHeight, rotationDeg = 0) => {
      if (!imgWidth || !imgHeight || !boxWidth || !boxHeight) return 1;
      const contain = Math.min(boxWidth / imgWidth, boxHeight / imgHeight);
      let displayedWidth = imgWidth * contain;
      let displayedHeight = imgHeight * contain;
      const rot = ((Math.round((Number(rotationDeg) || 0) / 90) * 90) % 360 + 360) % 360;
      if (rot === 90 || rot === 270) {
        const swap = displayedWidth;
        displayedWidth = displayedHeight;
        displayedHeight = swap;
      }
      return Math.max(boxWidth / displayedWidth, boxHeight / displayedHeight);
    };

    // Extract storage path from Firebase Storage URL
    const extractStoragePath = (url) => {
      try {
        const urlObj = new URL(url);
        // Firebase Storage URLs have format: /v0/b/{bucket}/o/{path}?alt=media&token=...
        // The path is URL-encoded, so we need to decode it
        const match = urlObj.pathname.match(/\/o\/(.+?)(?:\?|$)/);
        if (match && match[1]) {
          // Decode the path (handles %2F for slashes, etc.)
          const decodedPath = decodeURIComponent(match[1]);
          return decodedPath;
        }
      } catch (e) {
        console.warn('Failed to extract path from URL:', url, e);
      }
      return null;
    };

    // Refresh expired Firebase Storage URL
    const refreshPhotoUrl = async (photo) => {
      try {
        // Try to get path from photo.fullPath first, then extract from URL
        let path = photo.fullPath;
        if (!path && photo.url) {
          path = extractStoragePath(photo.url);
        }

        if (!path) {
          console.warn('⚠️ Cannot refresh URL: no path available for photo:', photo?.name);
          return null;
        }

        // Ensure storage is initialized by getting the instance
        const { getStorage: getStorageInstance } = await import('firebase/storage');
        const { default: getApp } = await import('../firebase/config.js');
        const storageInstance = getStorageInstance(getApp());
        
        // Get fresh download URL from Firebase Storage
        const fileRef = storageRef(storageInstance, path);
        
        if (!fileRef) {
          console.error('❌ Failed to create storage reference for path:', path);
          return null;
        }
        
        const freshUrl = await getDownloadURL(fileRef);
        
        console.log('✅ Refreshed URL for photo:', photo?.name);
        return freshUrl;
      } catch (error) {
        console.error('❌ Failed to refresh URL for photo:', photo?.name, error);
        if (error.code) {
          console.error('Error code:', error.code);
        }
        return null;
      }
    };

    // Get image source with proper fallback handling
    const getImageSource = (photo) => {
      if (!photo) return '';

      // Filter out blob URLs - they're temporary and won't work
      if (photo.url && photo.url.startsWith('blob:')) {
        console.warn('⚠️ Photo has blob URL (temporary, will not work):', {
          name: photo.name,
          blobUrl: photo.url,
          hasPreview: !!photo.preview,
        });
        // Try preview if available
        if (photo.preview && !photo.preview.startsWith('blob:')) {
          return photo.preview;
        }
        // Return empty to trigger error handler
        return '';
      }

      // Prefer Firebase Storage URL, fallback to preview
      if (photo.url && photo.url.startsWith('http')) {
        try {
          // Verify URL is valid
          new URL(photo.url);
          return photo.url;
        } catch (e) {
          console.warn('⚠️ Invalid URL format:', photo.url, e);
          // Try preview as fallback
          if (photo.preview && !photo.preview.startsWith('blob:')) {
            return photo.preview;
          }
          return '';
        }
      }

      // Fallback to preview if available
      if (photo.preview && !photo.preview.startsWith('blob:')) {
        return photo.preview;
      }

      return photo.url || photo.preview || '';
    };

    // Handle image loading errors
    const handleImageError = async (event, photo) => {
      const failedSrc = event.target.src;
      const photoName = photo?.name || 'Unknown';

      console.error('❌ Failed to load photo in PrintTemplate:', {
        name: photoName,
        failedSource: failedSrc,
        hasUrl: !!photo?.url,
        url: photo?.url,
        hasPreview: !!photo?.preview,
        isBlobUrl: failedSrc.startsWith('blob:'),
      });

      // Try to refresh expired Firebase Storage URL first
      if (failedSrc && failedSrc.includes('firebasestorage.googleapis.com')) {
        const freshUrl = await refreshPhotoUrl(photo);
        if (freshUrl && event.target) {
          event.target.src = freshUrl;
          return; // Successfully refreshed, exit early
        }
      }

      // Try fallback if available
      if (photo?.url && photo.url !== failedSrc && !photo.url.startsWith('blob:')) {
        console.log('⚠️ Trying fallback URL for:', photoName);
        event.target.src = photo.url;
      } else if (
        photo?.preview &&
        photo.preview !== failedSrc &&
        !photo.preview.startsWith('blob:')
      ) {
        console.log('⚠️ Trying fallback preview for:', photoName);
        event.target.src = photo.preview;
      } else {
        console.error('❌ All image sources failed for photo:', photoName);
        // Image will show broken image icon
      }
    };

    // Handle image load to set initial scale and store dimensions
    const handleImageLoad = (event, photo) => {
      const img = event.target;
      const key = getPhotoKey(photo);
      const naturalWidth = img.naturalWidth;
      const naturalHeight = img.naturalHeight;

      // Store dimensions for later use
      if (naturalWidth > 0 && naturalHeight > 0) {
        photoDimensions.value[key] = {
          width: naturalWidth,
          height: naturalHeight,
        };
      }

      if (naturalWidth > 0 && naturalHeight > 0 && resolvePhotoSizeKey(photo) === 'rect2x3') {
        // Fit once on arrival. getRectImageStyle may already have stored identity (scale 1).
        if (!photoRectFitted.value[key]) {
          const box = rectImageBox(photo);
          photoTransforms.value[key] = {
            scale: coverScaleForBox(naturalWidth, naturalHeight, box.width, box.height, 0),
            x: 0,
            y: 0,
            rotation: 0,
          };
          photoRectFitted.value[key] = true;
          photoAutoScaleMode.value[key] = true;
        }
        return;
      }

      // Only set initial scale if transform doesn't exist yet (first load)
      if (!photoTransforms.value[key]) {
        if (naturalWidth > 0 && naturalHeight > 0 && resolvePhotoSizeKey(photo) !== 'rect2x3') {
          // Square sheet: default to normal mode (contain inside the inner square)
          const initialScale = calculateNormalScale(naturalWidth, naturalHeight);
          photoTransforms.value[key] = {
            scale: initialScale,
            x: 0,
            y: 0,
          };
          photoAutoScaleMode.value[key] = false;
        } else {
          // 2×3 is fitted in the rect branch above; this is only a fallback.
          photoTransforms.value[key] = {
            scale: 1,
            x: 0,
            y: 0,
          };
          photoAutoScaleMode.value[key] = false;
        }
      }
    };

    // Auto zoom to fill square - zooms until image touches all four blue sides (no whitespace)
    const autoZoom = () => {
      if (!selectedPhotoKey.value || isSelectedPhotoLocked.value) {
        return;
      }

      const key = selectedPhotoKey.value;
      const dimensions = photoDimensions.value[key];

      if (!dimensions) {
        return; // Can't zoom if dimensions not available
      }

      const photo = findPhotoByKey(key);
      if (photo && resolvePhotoSizeKey(photo) === 'rect2x3') {
        const box = rectImageBox(photo);
        const current = getTransformByKey(key);
        updateTransformByKey(key, {
          scale: coverScaleForBox(
            dimensions.width,
            dimensions.height,
            box.width,
            box.height,
            current.rotation || 0
          ),
          x: 0,
          y: 0,
        });
        return;
      }

      const containerSize = INNER_SQUARE_SIZE_PX;
      const imgWidth = dimensions.width;
      const imgHeight = dimensions.height;

      // Calculate what the displayed size would be with object-fit: contain
      // (image is 100% width/height of container, scaled to fit)
      const aspectRatio = imgWidth / imgHeight;
      let displayedWidth, displayedHeight;

      if (aspectRatio > 1) {
        // Landscape: width fills container
        displayedWidth = containerSize;
        displayedHeight = containerSize / aspectRatio;
      } else {
        // Portrait: height fills container
        displayedWidth = containerSize * aspectRatio;
        displayedHeight = containerSize;
      }

      // Calculate scale needed to make displayed image fill the square (cover behavior)
      const scaleX = containerSize / displayedWidth;
      const scaleY = containerSize / displayedHeight;
      const newScale = Math.max(scaleX, scaleY);

      // Update transform with new scale, reset position to center
      updateTransformByKey(key, {
        scale: newScale,
        x: 0,
        y: 0,
      });
    };

    // Initialize transform for a photo if not exists
    const getTransformByKey = (key) => {
      if (!key) {
        return { scale: 1, x: 0, y: 0 };
      }
      if (!photoTransforms.value[key]) {
        photoTransforms.value[key] = {
          scale: 1,
          x: 0,
          y: 0,
          rotation: 0,
        };
      }
      return photoTransforms.value[key];
    };

    const getTransform = (photo) => {
      const key = getPhotoKey(photo);
      return getTransformByKey(key);
    };

    // Apply transform to all instances of this photo
    const updateTransformByKey = (key, updates) => {
      if (!key) {
        return;
      }
      const transform = getTransformByKey(key);
      Object.assign(transform, updates);
    };

    const updateTransform = (photo, updates) => {
      const key = getPhotoKey(photo);
      updateTransformByKey(key, updates);
    };

    const selectPhoto = (photo) => {
      if (!photo) {
        selectedPhotoKey.value = null;
        return;
      }
      const key = getPhotoKey(photo);
      selectedPhotoKey.value = key;
      getTransformByKey(key);
    };

    const isPhotoSelected = (photo) => {
      if (!photo) {
        return false;
      }
      return selectedPhotoKey.value === getPhotoKey(photo);
    };

    const findPhotoByKey = (key) =>
      photos.value.find((p) => getPhotoKey(p) === key);

    const isPhotoUserEdited = (photo) => {
      if (!photo) return false;
      if (photo.isEdited || photo.edit?.isEdited || photo.editMeta?.isEdited) return true;
      const edit = photo.editMeta || photo.edit;
      if (!edit) return false;
      return Number(edit.rotation) > 0 || !!edit.frameId || !!edit.frameUrl;
    };

    const isPhotoLocked = (photo) => {
      if (!photo) return false;
      const key = getPhotoKey(photo);
      const choice = lockChoice.value[key];
      if (choice === 'locked') return true;
      if (choice === 'unlocked') return false;
      return isPhotoUserEdited(photo);
    };

    const isSelectedPhotoLocked = computed(() => {
      if (!selectedPhotoKey.value) return false;
      return isPhotoLocked(findPhotoByKey(selectedPhotoKey.value));
    });

    const setSelectedPhotoUnlocked = (unlocked) => {
      if (!selectedPhotoKey.value) return;
      lockChoice.value = {
        ...lockChoice.value,
        [selectedPhotoKey.value]: unlocked ? 'unlocked' : 'locked',
      };
    };

    const selectedPhotoLabel = computed(() => {
      if (!selectedPhotoKey.value) {
        return 'None';
      }
      const photo = findPhotoByKey(selectedPhotoKey.value);
      if (!photo) {
        return 'Photo';
      }
      return photo.name || photo.displayName || 'Photo';
    });

    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

    // Get CSS transform style for an image
    const getImageStyle = (photo) => {
      const transform = getTransform(photo);
      const colorSettings = getColorSettingsByKey(getPhotoKey(photo));
      const filter = `brightness(${colorSettings.brightness}%) contrast(${colorSettings.contrast}%) saturate(${colorSettings.saturation}%)`;
      return {
        transform: `translate(${transform.x}px, ${transform.y}px) rotate(${transform.rotation || 0}deg) scale(${transform.scale})`,
        transformOrigin: 'center center',
        transition: isDragging.value ? 'none' : 'transform 0.1s ease-out',
        filter: filter,
      };
    };

    // Color settings management
    const getColorSettingsByKey = (key) => {
      if (!key) {
        return { brightness: 100, contrast: 100, saturation: 100 };
      }
      if (!photoColorSettings.value[key]) {
        photoColorSettings.value[key] = {
          brightness: 100,
          contrast: 100,
          saturation: 100,
        };
      }
      return photoColorSettings.value[key];
    };

    const getColorSettings = () => {
      if (!selectedPhotoKey.value) {
        return { brightness: 100, contrast: 100, saturation: 100 };
      }
      return getColorSettingsByKey(selectedPhotoKey.value);
    };

    const updateColorSettings = () => {
      // Settings are already updated via v-model
      // This function is called to trigger reactivity if needed
    };

    const resetColorSettings = () => {
      if (selectedPhotoKey.value) {
        photoColorSettings.value[selectedPhotoKey.value] = {
          brightness: 100,
          contrast: 100,
          saturation: 100,
        };
      }
    };

    // Document-level drag handlers (mouse)
    const handleDocumentMouseMove = (event) => {
      if (isDragging.value && dragPhoto.value) {
        handleDrag(event, dragPhoto.value);
      }
    };

    const handleDocumentMouseUp = () => {
      if (isDragging.value) {
        endDrag();
      }
    };

    // Check if touch point is within any image wrapper's bounding box
    const isTouchOverImageArea = (clientX, clientY) => {
      const imageWrappers = document.querySelectorAll('.image-wrapper');
      for (const wrapper of imageWrappers) {
        const rect = wrapper.getBoundingClientRect();
        // Add a small buffer (20px) around the wrapper for easier dragging
        const buffer = 20;
        if (
          clientX >= rect.left - buffer &&
          clientX <= rect.right + buffer &&
          clientY >= rect.top - buffer &&
          clientY <= rect.bottom + buffer
        ) {
          return true;
        }
      }
      return false;
    };

    // Document-level drag handlers (touch)
    const handleDocumentTouchMove = (event) => {
      if (isDragging.value && dragPhoto.value && event.touches.length === 1) {
        const touch = event.touches[0];
        const isOverImage = isTouchOverImageArea(touch.clientX, touch.clientY);

        // Check if touch has moved enough to be considered a drag (vs a scroll)
        const deltaX = touch.clientX - dragStartX.value;
        const deltaY = touch.clientY - dragStartY.value;
        const movement = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

        // Only consider it a drag if moved more than 5px
        if (movement > 5) {
          hasMoved.value = true;
        }

        // Only prevent scrolling if touch is over an image wrapper area AND we've detected movement
        if (isOverImage && hasMoved.value) {
          handleDrag(event.touches[0], dragPhoto.value);
          event.preventDefault(); // Prevent scrolling while dragging over image
        } else {
          // Touch moved outside image area or not enough movement yet - allow scrolling
          // Don't end drag here - keep it active in case they come back over an image
          // The drag will end naturally on touchend
        }
      }
    };

    const handleDocumentTouchEnd = () => {
      if (isDragging.value) {
        endDrag();
      }
    };

    // Start dragging
    const startDrag = (event, photo) => {
      // Always allow click-select; block pan when the photo is locked
      if (isPhotoLocked(photo)) {
        selectPhoto(photo);
        return;
      }

      // Handle mouse events - only left button
      if (event.type === 'mousedown' && event.button !== 0) {
        return;
      }

      // For touch events, only handle single touch (multi-touch is for pinch zoom)
      if (event.type === 'touchstart' && event.touches.length !== 1) {
        return;
      }

      isDragging.value = true;
      hasMoved.value = false;
      dragPhoto.value = photo;
      dragPhotoUrl.value = getPhotoKey(photo);
      selectPhoto(photo);

      // Get coordinates from either mouse or touch event
      const clientX =
        event.clientX || (event.touches && event.touches[0].clientX);
      const clientY =
        event.clientY || (event.touches && event.touches[0].clientY);

      dragStartX.value = clientX;
      dragStartY.value = clientY;
      const transform = getTransform(photo);
      dragStartTransform.value = { ...transform };

      // Attach document-level listeners for smooth dragging
      if (event.type === 'mousedown') {
        document.addEventListener('mousemove', handleDocumentMouseMove);
        document.addEventListener('mouseup', handleDocumentMouseUp);
        event.preventDefault(); // Prevent default for mouse
      } else if (event.type === 'touchstart') {
        document.addEventListener('touchmove', handleDocumentTouchMove, {
          passive: false,
        });
        document.addEventListener('touchend', handleDocumentTouchEnd);
        // Don't prevent default on touchstart - let scrolling work naturally
        // We'll only prevent default on touchmove if actually dragging over image
      }
    };

    // Calculate max translation based on scale and container size
    // Container corresponds to the inner print square size
    const getMaxTranslate = (scale) => {
      const containerSize = INNER_SQUARE_SIZE_PX;
      // Allow base movement of 100px even at scale 1, and more as we zoom in
      // At scale 1: 100px movement (allows panning even when not zoomed)
      // At scale 2: increases based on container size
      const baseMovement = 100;
      const scaleBasedMovement = (containerSize / 2) * (scale - 1);
      return baseMovement + Math.max(0, scaleBasedMovement);
    };

    // Handle dragging (works with both mouse events and touch objects)
    const handleDrag = (eventOrTouch, photo) => {
      if (!isDragging.value || !photo || !dragPhoto.value) {
        return;
      }

      // Verify we're dragging the correct photo
      if (getPhotoKey(photo) !== dragPhotoUrl.value) {
        return;
      }

      // Get coordinates from either mouse event or touch object
      // Both have clientX/clientY directly
      const clientX = eventOrTouch.clientX;
      const clientY = eventOrTouch.clientY;

      if (clientX === undefined || clientY === undefined) {
        return;
      }

      const deltaX = clientX - dragStartX.value;
      const deltaY = clientY - dragStartY.value;

      const transform = dragStartTransform.value;
      const maxTranslate = getMaxTranslate(transform.scale);

      // Clamp translation to keep image within bounds
      const newX = Math.max(
        -maxTranslate,
        Math.min(maxTranslate, transform.x + deltaX)
      );
      const newY = Math.max(
        -maxTranslate,
        Math.min(maxTranslate, transform.y + deltaY)
      );

      updateTransform(photo, { x: newX, y: newY });
    };

    const adjustScale = (delta) => {
      if (!selectedPhotoKey.value || isSelectedPhotoLocked.value) {
        return;
      }
      const transform = { ...getTransformByKey(selectedPhotoKey.value) };
      const newScale = clamp(transform.scale + delta, 0.5, 3);
      const maxTranslate = getMaxTranslate(newScale);
      const clampedX = clamp(transform.x, -maxTranslate, maxTranslate);
      const clampedY = clamp(transform.y, -maxTranslate, maxTranslate);
      updateTransformByKey(selectedPhotoKey.value, {
        scale: newScale,
        x: clampedX,
        y: clampedY,
      });
    };

    const adjustPosition = (axis, delta) => {
      if (
        !selectedPhotoKey.value ||
        isSelectedPhotoLocked.value ||
        (axis !== 'x' && axis !== 'y')
      ) {
        return;
      }
      const transform = { ...getTransformByKey(selectedPhotoKey.value) };
      const maxTranslate = getMaxTranslate(transform.scale);
      const newValue = clamp(
        transform[axis] + delta,
        -maxTranslate,
        maxTranslate
      );
      updateTransformByKey(selectedPhotoKey.value, { [axis]: newValue });
    };

    const resetSelectedTransform = () => {
      if (!selectedPhotoKey.value || isSelectedPhotoLocked.value) {
        return;
      }
      const key = selectedPhotoKey.value;
      const photo = findPhotoByKey(key);
      const dimensions = photoDimensions.value[key];
      if (photo && dimensions && resolvePhotoSizeKey(photo) === 'rect2x3') {
        const box = rectImageBox(photo);
        updateTransformByKey(key, {
          scale: coverScaleForBox(dimensions.width, dimensions.height, box.width, box.height, 0),
          x: 0,
          y: 0,
          rotation: 0,
        });
        return;
      }
      updateTransformByKey(key, { scale: 1, x: 0, y: 0, rotation: 0 });
    };

    const rotateSelected = (deltaDeg = 90) => {
      if (!selectedPhotoKey.value || isSelectedPhotoLocked.value) return;
      const key = selectedPhotoKey.value;
      const current = getTransformByKey(key);
      const rotation = (((current.rotation || 0) + deltaDeg) % 360 + 360) % 360;
      const photo = findPhotoByKey(key);
      const dimensions = photoDimensions.value[key];
      let scale = current.scale;
      if (dimensions && photo && resolvePhotoSizeKey(photo) === 'rect2x3') {
        const box = rectImageBox(photo);
        scale = coverScaleForBox(dimensions.width, dimensions.height, box.width, box.height, rotation);
      }
      updateTransformByKey(key, { rotation, scale, x: 0, y: 0 });
    };

    // End dragging
    const endDrag = () => {
      // Remove document-level listeners (both mouse and touch)
      document.removeEventListener('mousemove', handleDocumentMouseMove);
      document.removeEventListener('mouseup', handleDocumentMouseUp);
      document.removeEventListener('touchmove', handleDocumentTouchMove);
      document.removeEventListener('touchend', handleDocumentTouchEnd);

      isDragging.value = false;
      hasMoved.value = false;
      dragPhoto.value = null;
      dragPhotoUrl.value = null;
    };

    // Handle wheel zoom
    const handleWheel = (event, photo) => {
      event.preventDefault();
      selectPhoto(photo);
      if (isPhotoLocked(photo)) {
        return;
      }
      const delta = event.deltaY > 0 ? -0.1 : 0.1;
      const transform = getTransform(photo);
      const newScale = Math.max(0.5, Math.min(3, transform.scale + delta));

      // When zooming, adjust position to zoom toward cursor
      const rect = event.currentTarget.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;

      // Calculate new position to zoom toward cursor
      // The factor of 0.3 provides smooth zoom-to-cursor behavior
      const scaleDiff = newScale - transform.scale;
      const newX = transform.x - x * scaleDiff * 0.3;
      const newY = transform.y - y * scaleDiff * 0.3;

      // Clamp position using the new scale
      const maxTranslate = getMaxTranslate(newScale);
      const clampedX = Math.max(-maxTranslate, Math.min(maxTranslate, newX));
      const clampedY = Math.max(-maxTranslate, Math.min(maxTranslate, newY));

      updateTransform(photo, {
        scale: newScale,
        x: clampedX,
        y: clampedY,
      });
    };

    // Reset all transformations
    const resetAllTransforms = () => {
      photoTransforms.value = {};
    };

    // Handle print button click - hide non-print elements then open system print dialog
    const handlePrint = () => {
      // Programmatically hide Quasar layout elements before printing
      const hideSelectors = '.q-header, .q-drawer, .q-drawer-container, .q-drawer__backdrop, .q-footer, .site-footer, .q-layout__section--marginal, .drawer-header-fill, .drawer-menu-container, .drawer-under-header';
      const elementsToHide = document.querySelectorAll(hideSelectors);
      const noPrintElements = document.querySelectorAll(
        '.no-print, .print-controls, .print-tools-spacer'
      );

      // Store original display values and hide
      const originals = [];
      elementsToHide.forEach(el => {
        originals.push({ el, display: el.style.display });
        el.style.display = 'none';
      });
      noPrintElements.forEach(el => {
        originals.push({ el, display: el.style.display });
        el.style.display = 'none';
      });

      // Reset q-page-container inline padding (Quasar sets this dynamically)
      const pageContainer = document.querySelector('.q-page-container');
      let origPadding = null;
      if (pageContainer) {
        origPadding = pageContainer.style.cssText;
        pageContainer.style.paddingTop = '0px';
        pageContainer.style.paddingLeft = '0px';
        pageContainer.style.paddingRight = '0px';
      }

      // Defer print so hide styles are applied before browser captures print layout
      setTimeout(() => {
        window.print();
        // Restore after print dialog closes (print() blocks until user dismisses)
        originals.forEach(({ el, display }) => {
          el.style.display = display;
        });
        if (pageContainer && origPadding !== null) {
          pageContainer.style.cssText = origPadding;
        }
      }, 100);
    };

    // Parse photos and quantities from query parameters
    const parseOrderData = () => {
      try {
        const photosParam = route.query.photos;
        const quantitiesParam = route.query.quantities;

        const parsedPhotos = photosParam ? JSON.parse(photosParam) : [];
        const parsedQuantities = quantitiesParam
          ? JSON.parse(quantitiesParam)
          : [];

        // Expand photos based on quantities
        const expandedPhotos = [];
        parsedPhotos.forEach((photo, index) => {
          const quantity = parsedQuantities[index] || 1;
          // Add the photo the number of times specified by quantity
          for (let i = 0; i < quantity; i++) {
            expandedPhotos.push(photo);
          }
        });

        photos.value = expandedPhotos;

        if (expandedPhotos.length > 0) {
          selectedPhotoKey.value = getPhotoKey(expandedPhotos[0]);
        } else {
          selectedPhotoKey.value = null;
        }

        if (route.query.orderNumber) {
          orderNumber.value = route.query.orderNumber;
        }

        console.log(
          'Parsed photos (expanded):',
          photos.value.length,
          'total photos'
        );
      } catch (error) {
        console.error('Error parsing order data:', error);
      }
    };

    // Organize photos into pages by size family (max 6 per sheet). Square and 2×3
    // never share a page — each layout has its own cell geometry.
    const pages = computed(() => {
      const groups = { square: [], rect2x3: [] };
      for (const photo of photos.value) {
        const key = resolvePhotoSizeKey(photo);
        if (key === 'rect2x3') groups.rect2x3.push(photo);
        else groups.square.push(photo);
      }

      const pagesArray = [];
      for (const layout of ['square', 'rect2x3']) {
        const list = groups[layout];
        const perPage = getMagnetSize(layout).sheet?.cols * getMagnetSize(layout).sheet?.rows || 6;
        for (let i = 0; i < list.length; i += perPage) {
          pagesArray.push({
            layout,
            photos: list.slice(i, i + perPage),
          });
        }
      }
      return pagesArray;
    });

    // Portrait-edited 2×3 magnets (baked 2×3) are rotated onto the landscape
    // print cell. Landscape-edited (baked 3×2) already match the cell — no rotate.
    // When orientation meta is missing, infer from the image's natural aspect.
    const needsSheetRotate = (photo) => {
      if (resolvePhotoSizeKey(photo) !== 'rect2x3') return false;

      const explicit =
        photo?.frameOrientation ||
        photo?.editMeta?.frameOrientation ||
        photo?.edit?.frameOrientation;
      if (explicit === 'landscape') return false;
      if (explicit === 'portrait') return true;

      const dims = photoDimensions.value[getPhotoKey(photo)];
      if (dims?.width > 0 && dims?.height > 0) {
        // Portrait bake (taller than wide) needs the -90° sheet turn.
        return dims.height > dims.width;
      }

      // Default without dims: don't rotate — avoids shrinking landscape uploads.
      return false;
    };

    // Box the bitmap is contained in. Portrait sheets are rotated after contain,
    // so cover math uses the pre-rotate (swapped) box.
    const rectImageBox = (photo) => {
      if (needsSheetRotate(photo)) {
        return { width: RECT_INNER_H_PX, height: RECT_INNER_W_PX };
      }
      return { width: RECT_INNER_W_PX, height: RECT_INNER_H_PX };
    };

    const getRectImageStyle = (photo) => {
      const transform = getTransform(photo);
      const colorSettings = getColorSettingsByKey(getPhotoKey(photo));
      // Pan/zoom only — sheet rotation lives on .rect-sheet-rotate so these don't fight.
      return {
        transform: `translate(${transform.x}px, ${transform.y}px) rotate(${transform.rotation || 0}deg) scale(${transform.scale})`,
        transformOrigin: 'center center',
        filter: `brightness(${colorSettings.brightness}%) contrast(${colorSettings.contrast}%) saturate(${colorSettings.saturation}%)`,
      };
    };

    // Computed property for test environment check
    const isTestEnvironment = computed(() => {
      return config?.isTest === true;
    });

    onMounted(() => {
      parseOrderData();
      loadBorderFrameList();
      nextTick(() => {
        requestAnimationFrame(() => {
          updatePrintToolsFixedPosition();
          requestAnimationFrame(updatePrintToolsFixedPosition);
        });
      });
      window.addEventListener('scroll', updatePrintToolsFixedPosition, true);
      window.addEventListener('resize', updatePrintToolsFixedPosition);
      if (typeof ResizeObserver !== 'undefined') {
        nextTick(() => {
          const spacer = printToolsSpacerRef.value;
          if (spacer) {
            printToolsResizeObserver = new ResizeObserver(updatePrintToolsFixedPosition);
            printToolsResizeObserver.observe(spacer);
            const panel = printToolsPanelRef.value;
            if (panel) printToolsResizeObserver.observe(panel);
          }
        });
      }
    });

    onUnmounted(() => {
      window.removeEventListener('scroll', updatePrintToolsFixedPosition, true);
      window.removeEventListener('resize', updatePrintToolsFixedPosition);
      if (printToolsResizeObserver) {
        printToolsResizeObserver.disconnect();
        printToolsResizeObserver = null;
      }
      // Clean up document listeners if component unmounts while dragging
      if (isDragging.value) {
        document.removeEventListener('mousemove', handleDocumentMouseMove);
        document.removeEventListener('mouseup', handleDocumentMouseUp);
        document.removeEventListener('touchmove', handleDocumentTouchMove);
        document.removeEventListener('touchend', handleDocumentTouchEnd);
      }
    });

    return {
      photos,
      orderNumber,
      pages,
      photoTransforms,
      isDragging,
      selectedPhotoKey,
      selectedPhotoLabel,
      selectPhoto,
      isPhotoSelected,
      adjustScale,
      adjustPosition,
      rotateSelected,
      resetSelectedTransform,
      zoomStep: ZOOM_STEP,
      moveStep: MOVE_STEP,
      getImageStyle,
      getRectImageStyle,
      needsSheetRotate,
      findPhotoByKey,
      isPhotoUserEdited,
      isPhotoLocked,
      isSelectedPhotoLocked,
      setSelectedPhotoUnlocked,
      startDrag,
      handleDrag,
      endDrag,
      handleWheel,
      resetAllTransforms,
      getColorSettings,
      updateColorSettings,
      resetColorSettings,
      handlePrint,
      getImageSource,
      handleImageError,
      handleImageLoad,
      autoZoom,
      isTestEnvironment, // Computed property for test environment check
      // Custom border frame
      selectedBorderFrame,
      borderFrameList,
      borderFrameOverlayStyle,
      showBorderFrameDialog,
      openBorderFrameDialog,
      selectBorderFrame,
      borderFrameDisplayName,
      sectionFineOpen,
      sectionColorOpen,
      sectionBorderOpen,
      printToolsSpacerRef,
      printToolsPanelRef,
      getPhotoKey,
    };
  },
};
</script>

<style>
@page {
  size: letter;
  margin: 0;
}

:root {
  --inner-square-size: 246px; /* 2 9/16 in at 96dpi */
  --outer-square-size: 313px;
  --outer-square-size-secondary: calc(var(--outer-square-size) + 7.6px);
  --triangle-size: 34px;
  --grid-gap: 19.2px;
  --page-padding-x: 43.2px; /* 0.45in */
  --page-padding-y: 14.4px; /* 0.15in */
}

/* Print-specific styles */
@media print {
  * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  html,
  body {
    width: 100% !important;
    height: 100% !important;
    margin: 0 !important;
    padding: 0 !important;
    background: white !important;
    overflow: visible !important;
  }

  /* Hide ALL non-print elements with display:none so they take ZERO space */
  .no-print,
  .q-header,
  .q-layout__header,
  .q-toolbar,
  .q-drawer,
  .q-drawer-container,
  .q-drawer__backdrop,
  .q-layout__section--marginal,
  .q-footer,
  .site-footer,
  .print-controls,
  .drawer-header-fill,
  .drawer-menu-container,
  .drawer-under-header {
    display: none !important;
  }

  /* Reset ALL Quasar layout wrappers - remove padding/margin/transforms */
  #q-app,
  .q-layout,
  .q-page-container,
  .q-page,
  .print-template-page {
    display: block !important;
    position: static !important;
    margin: 0 !important;
    padding: 0 !important;
    padding-top: 0 !important;
    padding-left: 0 !important;
    padding-right: 0 !important;
    padding-bottom: 0 !important;
    background: white !important;
    width: 100% !important;
    height: auto !important;
    min-height: 0 !important;
    transform: none !important;
    border: none !important;
    box-shadow: none !important;
    overflow: visible !important;
  }

  .print-container {
    display: block !important;
    position: static !important;
    width: 100% !important;
    height: auto !important;
    margin: 0 !important;
    padding: 0 !important;
  }

  .print-workspace,
  .print-pages-column {
    display: block !important;
    width: 100% !important;
    margin: 0 !important;
    padding: 0 !important;
    gap: 0 !important;
  }

  .print-tools-spacer {
    display: none !important;
  }

  .print-page-wrapper {
    display: block !important;
    width: 100% !important;
    page-break-inside: avoid !important;
    position: static !important;
    margin: 0 !important;
    padding: 0 !important;
    gap: 0 !important;
  }

  .print-page {
    width: 8.5in !important;
    height: 11in !important;
    page-break-after: always !important;
    page-break-inside: avoid !important;
    margin: 0 auto !important;
    padding: var(--page-padding-y) var(--page-padding-x) !important;
    background: white !important;
    border: none !important;
    display: flex !important;
    flex-direction: column !important;
    position: static !important;
    left: 0 !important;
    top: 0 !important;
  }

  .print-page:last-child {
    page-break-after: auto !important;
  }

  .print-grid {
    display: grid !important;
    grid-template-columns: repeat(2, var(--outer-square-size)) !important;
    grid-auto-rows: var(--outer-square-size) !important;
    gap: var(--grid-gap) !important;
    justify-content: center !important;
    align-content: start !important;
    width: 100% !important;
    margin: 0 auto !important;
  }

  .print-page--rect2x3 {
    /* Inner photo = 3"×2" plus 2mm bleed on every edge (4mm wider and taller).
       Border shrinks by that 2mm so the outer cut frame stays put. */
    --rect-inner-w: calc(3in + 4mm) !important;
    --rect-inner-h: calc(2in + 4mm) !important;
    --rect-border: calc(0.35in - 2mm) !important;
    /* Hypotenuse midpoint of the corner triangle sits on the photo corner. */
    --triangle-size: var(--rect-border) !important;
    --rect-outer-w: calc(var(--rect-inner-w) + 2 * var(--rect-border)) !important;
    --rect-outer-h: calc(var(--rect-inner-h) + 2 * var(--rect-border)) !important;
    --rect-gap: 0.2in !important;
    padding: 0.25in 0.4in !important;
    align-items: center !important;
  }

  .print-grid--rect2x3 {
    display: grid !important;
    grid-template-columns: repeat(2, var(--rect-outer-w)) !important;
    grid-auto-rows: var(--rect-outer-h) !important;
    gap: var(--rect-gap) !important;
    justify-content: center !important;
    align-content: start !important;
    width: 100% !important;
    margin: 0 auto !important;
  }

  .print-rect-container {
    width: var(--rect-outer-w) !important;
    height: var(--rect-outer-h) !important;
    position: relative !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    page-break-inside: avoid !important;
  }

  .print-rect-container .rect-outer-frame {
    width: var(--rect-outer-w) !important;
    height: var(--rect-outer-h) !important;
  }

  .print-rect-container .outer-frame.primary.rect-outer-frame {
    left: 0 !important;
    top: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    margin: 0 !important;
  }

  .print-rect-container .outer-frame.secondary.rect-outer-frame {
    /* Equal inset on all sides so grey border isn’t farther on the bottom */
    width: calc(var(--rect-outer-w) + 8px) !important;
    height: calc(var(--rect-outer-h) + 8px) !important;
    left: -4px !important;
    top: -4px !important;
    right: auto !important;
    bottom: auto !important;
    margin: 0 !important;
  }

  .print-rect-container .rect-border-text.border-text-top {
    top: calc(var(--rect-border) / 3.5 + 1.2mm) !important;
    width: calc(var(--rect-outer-w) - var(--triangle-size) * 2) !important;
  }

  .print-rect-container .rect-border-text.border-text-bottom {
    bottom: calc(var(--rect-border) / 3.5 + 1.2mm) !important;
    width: calc(var(--rect-outer-w) - var(--triangle-size) * 2) !important;
  }

  .print-rect-container .rect-border-text.border-text-left {
    left: calc(var(--rect-border) / 2.7) !important;
    width: calc(var(--rect-outer-h) - var(--triangle-size) * 2) !important;
  }

  .print-rect-container .rect-border-text.border-text-right {
    right: calc(var(--rect-border) / 2.7) !important;
    width: calc(var(--rect-outer-h) - var(--triangle-size) * 2) !important;
  }

  .print-rect {
    width: var(--rect-inner-w) !important;
    height: var(--rect-inner-h) !important;
    border: 1px solid #333 !important;
    box-sizing: border-box !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    overflow: hidden !important;
    background: white !important;
    position: relative !important;
    z-index: 2 !important;
  }

  .print-rect.test-environment {
    border: 2px solid #1976d2 !important;
  }

  .print-rect.selected-photo {
    outline: 2px solid #1976d2 !important;
  }

  .photo-lock-badge,
  .photo-lock-badge.no-print {
    display: none !important;
  }

  .image-wrapper--locked {
    cursor: default !important;
  }

  .rect-sheet-rotate {
    position: absolute !important;
    inset: 0 !important;
    overflow: hidden !important;
  }

  .rect-sheet-rotate--on {
    inset: auto !important;
    width: var(--rect-inner-h) !important;
    height: var(--rect-inner-w) !important;
    top: 50% !important;
    left: 50% !important;
    transform: translate(-50%, -50%) rotate(-90deg) !important;
  }

  .rect-sheet-rotate .image-wrapper {
    position: absolute !important;
    inset: 0 !important;
  }

  .print-rect .print-image {
    width: 100% !important;
    height: 100% !important;
    /* Baked editor crop already matches magnet aspect — contain fills the blue box */
    object-fit: contain !important;
  }

  .print-square-container {
    width: var(--outer-square-size) !important;
    height: var(--outer-square-size) !important;
    position: relative !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    page-break-inside: avoid !important;
  }

  /* Outer cutting square template - dashed border for cutting guide */
  .outer-frame {
    position: absolute !important;
    width: var(--outer-square-size) !important;
    height: var(--outer-square-size) !important;
    pointer-events: none !important;
    z-index: 1 !important;
    top: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    left: 0 !important;
    margin: auto !important;
  }

  .outer-frame rect {
    fill: none !important;
    stroke: #333 !important;
    stroke-width: 1 !important;
    stroke-dasharray: 4 4 !important;
    vector-effect: non-scaling-stroke !important;
  }

  .outer-frame.secondary rect {
    stroke-dasharray: none !important;
  }

  .outer-frame.secondary {
    width: var(--outer-square-size-secondary) !important;
    height: var(--outer-square-size-secondary) !important;
    opacity: 0.6 !important;
    z-index: 0 !important;
    left: -3.5px !important;
    top: -2px !important;
    right: -2px !important;
    bottom: -2px !important;
    margin: auto !important;
  }

  .outer-frame.primary {
    left: -0.5px !important;
    top: 0 !important;
    right: auto !important;
    bottom: 0 !important;
    margin: 0 !important;
  }

  /* Corner triangles: original border-trick size (--triangle-size); outer #333, inner #fff */
  .corner-triangle {
    position: absolute !important;
    width: 0 !important;
    height: 0 !important;
    pointer-events: none !important;
  }

  .corner-triangle-outer {
    z-index: 3 !important;
  }

  .corner-triangle-inner {
    z-index: 4 !important;
  }

  .corner-triangle-top-left {
    top: 0 !important;
    left: 0 !important;
    border-top: var(--triangle-size) solid #333 !important;
    border-left: var(--triangle-size) solid #333 !important;
    border-right: var(--triangle-size) solid transparent !important;
    border-bottom: var(--triangle-size) solid transparent !important;
  }

  .corner-triangle-inner-top-left {
    top: 1px !important;
    left: 1px !important;
    border-top: calc(var(--triangle-size) - 2px) solid #fff !important;
    border-left: calc(var(--triangle-size) - 2px) solid #fff !important;
    border-right: calc(var(--triangle-size) - 2px) solid transparent !important;
    border-bottom: calc(var(--triangle-size) - 2px) solid transparent !important;
  }

  .corner-triangle-top-right {
    top: 0 !important;
    right: 0 !important;
    border-top: var(--triangle-size) solid #333 !important;
    border-right: var(--triangle-size) solid #333 !important;
    border-left: var(--triangle-size) solid transparent !important;
    border-bottom: var(--triangle-size) solid transparent !important;
  }

  .corner-triangle-inner-top-right {
    top: 1px !important;
    right: 1px !important;
    border-top: calc(var(--triangle-size) - 2px) solid #fff !important;
    border-right: calc(var(--triangle-size) - 2px) solid #fff !important;
    border-left: calc(var(--triangle-size) - 2px) solid transparent !important;
    border-bottom: calc(var(--triangle-size) - 2px) solid transparent !important;
  }

  .corner-triangle-bottom-left {
    bottom: 0 !important;
    left: 0 !important;
    border-bottom: var(--triangle-size) solid #333 !important;
    border-left: var(--triangle-size) solid #333 !important;
    border-right: var(--triangle-size) solid transparent !important;
    border-top: var(--triangle-size) solid transparent !important;
  }

  .corner-triangle-inner-bottom-left {
    bottom: 1px !important;
    left: 1px !important;
    border-bottom: calc(var(--triangle-size) - 2px) solid #fff !important;
    border-left: calc(var(--triangle-size) - 2px) solid #fff !important;
    border-right: calc(var(--triangle-size) - 2px) solid transparent !important;
    border-top: calc(var(--triangle-size) - 2px) solid transparent !important;
  }

  .corner-triangle-bottom-right {
    bottom: 0 !important;
    right: 0 !important;
    border-bottom: var(--triangle-size) solid #333 !important;
    border-right: var(--triangle-size) solid #333 !important;
    border-left: var(--triangle-size) solid transparent !important;
    border-top: var(--triangle-size) solid transparent !important;
  }

  .corner-triangle-inner-bottom-right {
    bottom: 1px !important;
    right: 1px !important;
    border-bottom: calc(var(--triangle-size) - 2px) solid #fff !important;
    border-right: calc(var(--triangle-size) - 2px) solid #fff !important;
    border-left: calc(var(--triangle-size) - 2px) solid transparent !important;
    border-top: calc(var(--triangle-size) - 2px) solid transparent !important;
  }

  /* Border text labels */
  .border-text {
    position: absolute !important;
    color: #333 !important;
    font-size: 11px !important;
    font-weight: 600 !important;
    letter-spacing: 0.5px !important;
    pointer-events: none !important;
    z-index: 2 !important;
    white-space: nowrap !important;
  }

  .border-text-top {
    top: calc(((var(--outer-square-size) - var(--inner-square-size)) / 3.8)) !important;
    left: 50% !important;
    transform: translate(-50%) rotate(180deg) !important;
    width: calc(var(--outer-square-size) - var(--triangle-size) * 2) !important;
    text-align: center !important;
  }

  .border-text-bottom {
    bottom: calc((var(--outer-square-size) - var(--inner-square-size)) / 4) !important;
    left: 50% !important;
    transform: translate(-50%) !important;
    width: calc(var(--outer-square-size) - var(--triangle-size) * 2) !important;
    text-align: center !important;
  }

  .border-text-left {
    left: calc((var(--outer-square-size) - var(--inner-square-size)) / 2.7) !important;
    top: 30% !important;
    transform: translateY(-50%) rotate(90deg) !important;
    transform-origin: left !important;
    width: calc(var(--outer-square-size) - var(--triangle-size) * 2) !important;
    text-align: left !important;
  }

  .border-text-right {
    right: calc((var(--outer-square-size) - var(--inner-square-size)) / 2.7) !important;
    top: 30% !important;
    transform: translateY(-50%) rotate(-90deg) !important;
    transform-origin: right !important;
    width: calc(var(--outer-square-size) - var(--triangle-size) * 2) !important;
    text-align: right !important;
  }


  .print-square {
    width: var(--inner-square-size) !important;
    height: var(--inner-square-size) !important;
    border: 1px solid #333 !important;
    box-sizing: border-box !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    overflow: hidden !important;
    background: white !important;
    position: relative !important;
    z-index: 2 !important;
  }

  /* Test environment: hide blue guide line from print output */
  .print-square.test-environment {
    border: none !important;
  }

  /* Guide lines SVG - HIDE in print */
  .guide-lines {
    display: none !important;
    visibility: hidden !important;
  }

  .image-wrapper {
    width: 100% !important;
    height: 100% !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
  }

  .print-image {
    width: 100% !important;
    height: 100% !important;
    object-fit: contain !important;
  }

  .border-frame-overlay {
    position: absolute !important;
    left: 0 !important;
    top: 0 !important;
    width: 100% !important;
    height: 100% !important;
    background-size: contain !important;
    background-position: center !important;
    background-repeat: no-repeat !important;
    pointer-events: none !important;
    z-index: 2 !important;
  }

  /* Selection / test highlight is screen-only — print the cut line */
  .selected-photo,
  .print-rect.selected-photo,
  .print-square.selected-photo,
  .print-rect.test-environment,
  .print-square.test-environment {
    outline: none !important;
    border: 1px solid #333 !important;
  }
}

/* Screen styles */
@media screen {
  .print-container {
    display: block;
    width: 100%;
    max-width: 100%;
    padding: 1rem 1rem 2rem;
    box-sizing: border-box;
  }

  .print-tools-spacer {
    width: 180px;
    flex-shrink: 0;
    box-sizing: border-box;
  }

  .print-workspace {
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    justify-content: center;
    gap: 1.5rem;
    width: 100%;
    max-width: 1400px;
    margin: 0 auto;
    position: relative;
  }

  .print-pages-column {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1.5rem;
    flex: 1;
    min-width: 0;
  }

  .print-page-wrapper {
    display: block;
    position: relative;
    width: 100%;
    max-width: 100%;
  }

  .print-page {
    width: 8.5in;
    height: 11in;
    background: white;
    box-shadow: 0 0 6px rgba(0, 0, 0, 0.1);
    display: flex;
    flex-direction: column;
    padding: var(--page-padding-y) var(--page-padding-x);
    border: 1px solid #ddd;
  }

  .print-grid {
    display: grid;
    grid-template-columns: repeat(2, var(--outer-square-size));
    grid-auto-rows: var(--outer-square-size);
    gap: var(--grid-gap);
    justify-content: center;
    align-content: start;
    flex: 0 0 auto;
    min-height: 0;
    margin-bottom: 0;
  }

  .print-square-container {
    width: var(--outer-square-size);
    height: var(--outer-square-size);
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* Outer cutting square template - dashed border for cutting guide */
  .outer-frame {
    position: absolute;
    width: var(--outer-square-size);
    height: var(--outer-square-size);
    pointer-events: none;
    z-index: 1;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    margin: auto;
  }

  .outer-frame rect {
    fill: none;
    stroke: #333;
    stroke-width: 1;
    stroke-dasharray: 4 4;
    vector-effect: non-scaling-stroke;
  }

  .outer-frame.secondary rect {
    stroke-dasharray: none;
  }

  .outer-frame.secondary {
    width: var(--outer-square-size-secondary);
    height: var(--outer-square-size-secondary);
    opacity: 0.6;
    z-index: 0;
    left: -3.5px;
    top: -2px;
    right: -2px;
    bottom: -2px;
    margin: auto;
  }

  .outer-frame.primary {
    left: -0.5px;
    top: 0;
    right: auto;
    bottom: 0;
    margin: 0;
  }

  .corner-triangle {
    position: absolute;
    width: 0;
    height: 0;
    pointer-events: none;
  }

  .corner-triangle-outer {
    z-index: 3;
  }

  .corner-triangle-inner {
    z-index: 4;
  }

  .corner-triangle-top-left {
    top: 0;
    left: 0;
    border-top: var(--triangle-size) solid #333;
    border-left: var(--triangle-size) solid #333;
    border-right: var(--triangle-size) solid transparent;
    border-bottom: var(--triangle-size) solid transparent;
  }

  .corner-triangle-inner-top-left {
    top: 1px;
    left: 1px;
    border-top: calc(var(--triangle-size) - 2px) solid #fff;
    border-left: calc(var(--triangle-size) - 2px) solid #fff;
    border-right: calc(var(--triangle-size) - 2px) solid transparent;
    border-bottom: calc(var(--triangle-size) - 2px) solid transparent;
  }

  .corner-triangle-top-right {
    top: 0;
    right: 0;
    border-top: var(--triangle-size) solid #333;
    border-right: var(--triangle-size) solid #333;
    border-left: var(--triangle-size) solid transparent;
    border-bottom: var(--triangle-size) solid transparent;
  }

  .corner-triangle-inner-top-right {
    top: 1px;
    right: 1px;
    border-top: calc(var(--triangle-size) - 2px) solid #fff;
    border-right: calc(var(--triangle-size) - 2px) solid #fff;
    border-left: calc(var(--triangle-size) - 2px) solid transparent;
    border-bottom: calc(var(--triangle-size) - 2px) solid transparent;
  }

  .corner-triangle-bottom-left {
    bottom: 0;
    left: 0;
    border-bottom: var(--triangle-size) solid #333;
    border-left: var(--triangle-size) solid #333;
    border-right: var(--triangle-size) solid transparent;
    border-top: var(--triangle-size) solid transparent;
  }

  .corner-triangle-inner-bottom-left {
    bottom: 1px;
    left: 1px;
    border-bottom: calc(var(--triangle-size) - 2px) solid #fff;
    border-left: calc(var(--triangle-size) - 2px) solid #fff;
    border-right: calc(var(--triangle-size) - 2px) solid transparent;
    border-top: calc(var(--triangle-size) - 2px) solid transparent;
  }

  .corner-triangle-bottom-right {
    bottom: 0;
    right: 0;
    border-bottom: var(--triangle-size) solid #333;
    border-right: var(--triangle-size) solid #333;
    border-left: var(--triangle-size) solid transparent;
    border-top: var(--triangle-size) solid transparent;
  }

  .corner-triangle-inner-bottom-right {
    bottom: 1px;
    right: 1px;
    border-bottom: calc(var(--triangle-size) - 2px) solid #fff;
    border-right: calc(var(--triangle-size) - 2px) solid #fff;
    border-left: calc(var(--triangle-size) - 2px) solid transparent;
    border-top: calc(var(--triangle-size) - 2px) solid transparent;
  }

  /* Border text labels */
  .border-text {
    position: absolute;
    color: #333;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.5px;
    pointer-events: none;
    z-index: 2;
    white-space: nowrap;
  }

  .border-text-top {
    top: calc(((var(--outer-square-size) - var(--inner-square-size)) / 3.8));
    left: 50%;
    transform: translate(-50%) rotate(180deg);
    width: calc(var(--outer-square-size) - var(--triangle-size) * 2);
    text-align: center;
  }

  .border-text-bottom {
    bottom: calc((var(--outer-square-size) - var(--inner-square-size)) / 4);
    left: 50%;
    transform: translate(-50%);
    width: calc(var(--outer-square-size) - var(--triangle-size) * 2);
    text-align: center;
  }

  .border-text-left {
    left: calc((var(--outer-square-size) - var(--inner-square-size)) / 2.7);
    top: 30%;
    transform: translateY(-50%) rotate(90deg);
    transform-origin: left;
    width: calc(var(--outer-square-size) - var(--triangle-size) * 2);
    text-align: left;
  }

  .border-text-right {
    right: calc((var(--outer-square-size) - var(--inner-square-size)) / 2.7);
    top: 30%;
    transform: translateY(-50%) rotate(-90deg);
    transform-origin: right;
    width: calc(var(--outer-square-size) - var(--triangle-size) * 2);
    text-align: right;
  }

  .print-square {
    width: var(--inner-square-size);
    height: var(--inner-square-size);
    border: 1px solid #333;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    background: white;
    position: relative;
    z-index: 2;
  }

  /* Test environment: blue border and guide lines */
  .print-square.test-environment {
    border: 2px solid #1976d2; /* Blue border in test - 1px thicker */
  }

  /* Guide lines SVG - positioned absolutely to stay in place */
  .guide-lines {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none; /* Don't interfere with image dragging */
    z-index: 1; /* Behind image but visible */
  }

  .image-wrapper {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: grab;
    user-select: none;
    touch-action: none;
  }

  .image-wrapper:active {
    cursor: grabbing;
  }

  .print-image {
    width: 100%;
    height: 100%;
    object-fit: contain;
    pointer-events: none;
  }

  .border-frame-overlay {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    background-size: contain;
    background-position: center;
    background-repeat: no-repeat;
    pointer-events: none;
    z-index: 2;
  }

  .print-footer {
    text-align: center;
    padding-top: 0.15in;
    font-size: 10pt;
    color: #666;
    margin-top: 0.15in;
    flex-shrink: 0;
  }

  /*
   * Fixed tools panel: Quasar layout transform breaks position:sticky.
   * JS sets left/width from spacer (horizontal tracks layout / scroll) and
   * top/max-height so it sits under the header but stops above .site-footer.
   */
  .print-controls.print-controls--fixed {
    position: fixed;
    z-index: 2500;
    box-sizing: border-box;
    margin: 0;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    padding: 1rem;
    background: white;
    border: 1px solid #d0d0d0;
    border-radius: 8px;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
  }

  @media (max-width: 900px) {
    .print-workspace {
      flex-direction: column;
      align-items: center;
    }

    .print-tools-spacer {
      width: 100%;
      max-width: 320px;
      margin-left: auto;
      margin-right: auto;
    }

    .print-controls.print-controls--fixed {
      max-width: 320px;
    }
  }

  .controls-section {
    border-top: 1px solid #d0d0d0;
    padding-top: 0.5rem;
    margin-top: 0.5rem;
  }
  .controls-section:first-child {
    border-top: none;
    padding-top: 0;
    margin-top: 0;
  }
  .controls-section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    cursor: pointer;
    font-weight: 600;
    font-size: 0.9rem;
    margin-bottom: 0.25rem;
    user-select: none;
    padding: 2px 0;
  }
  .controls-section-header:hover {
    color: var(--q-primary);
  }
  .controls-section-title {
    flex: 1;
  }
  .controls-section-body {
    margin-top: 0.25rem;
  }

  .controls-header {
    font-weight: 600;
    margin-bottom: 0.5rem;
  }

  .controls-subheader {
    font-size: 0.9rem;
    margin-bottom: 0.75rem;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .controls-subheader .label {
    color: #666;
    margin-right: 0.25rem;
  }

  .controls-subheader .value {
    color: #333;
    font-weight: 500;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }

  .controls-group {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    
    // Add 20px spacing above on medium+ screens to move it down from subheader
    @media (min-width: 768px) {
      margin-top: 20px;
    }
  }

  .controls-row {
    display: flex;
    justify-content: center;
    gap: 0.5rem;
  }

  .controls-row-horizontal {
    display: flex;
    gap: 0.5rem;
  }

  .move-controls {
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
  }

  .selected-photo {
    border: 2px solid #1976d2;
  }

  /* Custom border frame button: padding so label doesn't touch edges, slightly smaller text */
  .border-frame-btn {
    min-height: 40px;
    padding-left: 1rem;
    padding-right: 1rem;
    font-size: 0.85rem;
  }
  /* Custom border frame dialog */
  .border-frame-list {
    max-height: 60vh;
    overflow-y: auto;
  }
  .border-frame-option {
    cursor: pointer;
    border-radius: 8px;
    border: 2px solid transparent;
  }
  .border-frame-option:hover {
    background: rgba(0, 0, 0, 0.04);
  }
  .border-frame-option-selected {
    border-color: #1976d2;
    background: rgba(25, 118, 210, 0.08);
  }
  .border-frame-thumb {
    width: 64px;
    height: 64px;
    object-fit: contain;
    background: #f5f5f5;
    border-radius: 4px;
  }

  /* ——— 2×3 rectangle print sheet (per-magnet outer + corners like squares) ——— */
  .print-page--rect2x3 {
    /* Inner photo = 3"×2" plus 2mm bleed on every edge (4mm wider and taller).
       Border shrinks by that 2mm so the outer cut frame stays put. */
    --rect-inner-w: calc(3in + 4mm);
    --rect-inner-h: calc(2in + 4mm);
    --rect-border: calc(0.35in - 2mm);
    /* Hypotenuse midpoint of the corner triangle sits on the photo corner. */
    --triangle-size: var(--rect-border);
    --rect-outer-w: calc(var(--rect-inner-w) + 2 * var(--rect-border));
    --rect-outer-h: calc(var(--rect-inner-h) + 2 * var(--rect-border));
    --rect-gap: 0.2in;
    padding: 0.25in 0.4in;
    align-items: center;
  }

  .print-grid--rect2x3 {
    display: grid;
    grid-template-columns: repeat(2, var(--rect-outer-w));
    grid-auto-rows: var(--rect-outer-h);
    gap: var(--rect-gap);
    justify-content: center;
    align-content: start;
    width: 100%;
    flex: 0 0 auto;
  }

  .print-rect-container {
    width: var(--rect-outer-w);
    height: var(--rect-outer-h);
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .print-rect-container .rect-outer-frame {
    width: var(--rect-outer-w);
    height: var(--rect-outer-h);
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    margin: auto;
    pointer-events: none;
    z-index: 1;
  }

  .print-rect-container .outer-frame.primary.rect-outer-frame {
    left: 0;
    top: 0;
    right: 0;
    bottom: 0;
    margin: 0;
  }

  .print-rect-container .outer-frame.secondary.rect-outer-frame {
    /* Equal inset on all sides so grey border isn’t farther on the bottom */
    width: calc(var(--rect-outer-w) + 8px);
    height: calc(var(--rect-outer-h) + 8px);
    left: -4px;
    top: -4px;
    right: auto;
    bottom: auto;
    margin: 0;
    opacity: 0.6;
    z-index: 0;
  }

  .print-rect-container .rect-border-text.border-text-top {
    top: calc(var(--rect-border) / 3.5 + 1.2mm);
    left: 50%;
    transform: translate(-50%);
    width: calc(var(--rect-outer-w) - var(--triangle-size) * 2);
    text-align: center;
  }

  .print-rect-container .rect-border-text.border-text-bottom {
    bottom: calc(var(--rect-border) / 3.5 + 1.2mm);
    left: 50%;
    transform: translate(-50%);
    width: calc(var(--rect-outer-w) - var(--triangle-size) * 2);
    text-align: center;
  }

  .print-rect-container .rect-border-text.border-text-left {
    left: calc(var(--rect-border) / 2.7);
    top: 30%;
    transform: translateY(-50%) rotate(90deg);
    transform-origin: left;
    width: calc(var(--rect-outer-h) - var(--triangle-size) * 2);
    text-align: left;
  }

  .print-rect-container .rect-border-text.border-text-right {
    right: calc(var(--rect-border) / 2.7);
    top: 30%;
    transform: translateY(-50%) rotate(-90deg);
    transform-origin: right;
    width: calc(var(--rect-outer-h) - var(--triangle-size) * 2);
    text-align: right;
  }

  .print-rect {
    width: var(--rect-inner-w);
    height: var(--rect-inner-h);
    border: 1px solid #333;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    background: white;
    position: relative;
    z-index: 2;
  }

  .print-rect.test-environment {
    border: 2px solid #1976d2;
  }

  .print-rect.selected-photo {
    outline: 2px solid #1976d2;
  }

  .photo-lock-badge {
    position: absolute;
    top: 4px;
    right: 4px;
    z-index: 8;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: rgba(33, 33, 33, 0.72);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
  }

  .image-wrapper--locked {
    cursor: default;
  }

  .rect-sheet-rotate {
    position: absolute;
    inset: 0;
    overflow: hidden;
  }

  .rect-sheet-rotate--on {
    inset: auto;
    width: var(--rect-inner-h);
    height: var(--rect-inner-w);
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%) rotate(-90deg);
  }

  .rect-sheet-rotate .image-wrapper {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: grab;
  }

  .print-rect .print-image {
    width: 100%;
    height: 100%;
    /* Baked editor crop already matches magnet aspect — contain fills the blue box */
    object-fit: contain;
    pointer-events: none;
    user-select: none;
  }
}
</style>
