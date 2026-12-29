import { route } from 'quasar/wrappers';
import {
  createMemoryHistory,
  createRouter,
  createWebHashHistory,
  createWebHistory,
} from 'vue-router';

import routes from './routes';
import { authService } from '../services/authService';
import { useProductTypeVisibility } from '../composables/useProductTypeVisibility.js';

/*
 * If not building with SSR mode, you can
 * directly export the Router instantiation;
 *
 * The function below can be async too; either use
 * async/await or return a Promise which resolves
 * with the Router instance.
 */

export default route(function (/* { store, ssrContext } */) {
  const createHistory = process.env.SERVER
    ? createMemoryHistory
    : process.env.VUE_ROUTER_MODE === 'history'
    ? createWebHistory
    : createWebHashHistory;

  const Router = createRouter({
    scrollBehavior: () => ({ left: 0, top: 0 }),
    routes,

    // Leave this as is and make changes in quasar.conf.js instead!
    // quasar.conf.js -> build -> vueRouterMode
    // quasar.conf.js -> build -> publicPath
    history: createHistory(process.env.VUE_ROUTER_BASE),
  });

  // Initialize auth service
  authService.init();

  // Initialize product type visibility settings early to prevent menu flash
  // Note: This is fire-and-forget - MainLayout will await it in onMounted
  // Starting it early helps reduce load time, but we don't block router initialization
  const { initializeVisibility } = useProductTypeVisibility();
  initializeVisibility().catch(err => {
    console.error('Error initializing visibility in router:', err);
  });

  // Recover from stale dynamic-import (chunk) load failures.
  //
  // Each route is a lazy import(); Vite emits content-hashed chunk files. When a
  // new build deploys, the chunk hashes change. A browser tab that was loaded
  // against the PREVIOUS build still references the old hashes, so clicking a
  // link that lazy-loads a route (e.g. "Start Creating Magnets" -> PhotoUploadPage)
  // requests a chunk the server no longer has. Vercel's SPA catch-all then serves
  // index.html (text/html) for that missing /assets/*.js, and the browser throws
  // "Failed to load module script: Expected a JavaScript module ... got text/html".
  // The navigation silently fails and the button appears dead.
  //
  // The fix: when a navigation fails because a module/chunk could not be loaded,
  // force a single full-page reload onto the fresh index.html (which references the
  // current chunk hashes) and continue to the intended route. A sessionStorage
  // timestamp guards against reload loops if the chunk is genuinely unavailable.
  if (!process.env.SERVER && typeof window !== 'undefined') {
    const CHUNK_RELOAD_KEY = 'lmm:chunk-reload-at';
    const isChunkLoadError = (err: unknown): boolean => {
      const msg =
        (err && typeof err === 'object' && 'message' in err
          ? String((err as { message?: unknown }).message ?? '')
          : String(err ?? '')) || '';
      return (
        /Failed to fetch dynamically imported module/i.test(msg) ||
        /error loading dynamically imported module/i.test(msg) ||
        /Importing a module script failed/i.test(msg) ||
        /Failed to load module script/i.test(msg) ||
        /expected a javascript.*module/i.test(msg) ||
        /ChunkLoadError/i.test(msg) ||
        /Loading chunk \d+ failed/i.test(msg)
      );
    };

    Router.onError((error, to) => {
      if (!isChunkLoadError(error)) return;
      const now = Date.now();
      let last = 0;
      try {
        last = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
      } catch {
        last = 0;
      }
      // Only auto-reload once per 10s window to avoid a reload loop.
      if (now - last < 10000) {
        console.error('Chunk load failed again after reload; not reloading:', error);
        return;
      }
      try {
        window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
      } catch {
        // sessionStorage unavailable (private mode / blocked) — reload anyway.
      }
      const target = to && to.fullPath ? to.fullPath : window.location.pathname;
      console.warn('Stale app chunk detected; reloading to pick up the new build:', target);
      window.location.assign(target);
    });
  }

  // Add authentication and admin guards
  Router.beforeEach(async (to, from, next) => {
    const requiresAuth = to.matched.some((record) => record.meta.requiresAuth);
    const requiresAdmin = to.matched.some(
      (record) => record.meta.requiresAdmin
    );
    const requiresOperator = to.matched.some(
      (record) => record.meta.requiresOperator
    );
    const isAuthenticated = authService.isAuthenticated();

    // Use async admin check for better accuracy, but fallback to sync if needed
    let isAdmin = authService.isAdmin(); // Quick sync check first
    if ((requiresAdmin || requiresOperator) && !isAdmin) {
      // If sync check says not admin but route requires admin, do async check
      try {
        isAdmin = await authService.isAdminAsync();
      } catch (error) {
        console.error('Error in async admin check, using sync result:', error);
      }
    }

    let isOperator = isAdmin;
    if (requiresOperator && !isOperator) {
      try {
        isOperator = await authService.isOperator();
      } catch (error) {
        console.error('Error in operator check:', error);
      }
    }

    // Photo upload page - always allow navigation (handles both market events and online orders)
    // The page itself adapts based on market event status, so no need to block navigation
    if (to.path === '/photo-upload' || to.path === '/photo-upload-market') {
      console.log('Route guard: Allowing navigation to photo upload page');
      next();
      return;
    }

    console.log('Route guard:', {
      to: to.path,
      from: from.path,
      requiresAuth,
      requiresAdmin,
      requiresOperator,
      isAuthenticated,
      isAdmin,
      isOperator,
    });

    if (requiresAuth && !isAuthenticated) {
      // Redirect to landing page if trying to access protected route without auth
      console.log('Redirecting to home page - not authenticated');
      next('/');
    } else if (requiresAdmin && !isAdmin) {
      // Redirect to orders page if trying to access admin route without admin privileges
      console.log('Redirecting to orders page - not admin');
      next('/orders');
    } else if (requiresOperator && !isOperator) {
      console.log('Redirecting to orders page - not operator');
      next('/orders');
    } else {
      console.log('Route guard: allowing navigation');
      next();
    }
  });

  return Router;
});
