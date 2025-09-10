// First-time visitor optimization utilities
import { preloadCriticalImages } from './preloader';

// Resource hints for faster loading
export const addResourceHints = () => {
  const head = document.head;
  
  // DNS prefetch for external resources
  const dnsPrefetch = document.createElement('link');
  dnsPrefetch.rel = 'dns-prefetch';
  dnsPrefetch.href = 'https://hcmyxaunjotqykztryzu.supabase.co';
  head.appendChild(dnsPrefetch);
  
  // Preconnect to Supabase for faster API calls
  const preconnect = document.createElement('link');
  preconnect.rel = 'preconnect';
  preconnect.href = 'https://hcmyxaunjotqykztryzu.supabase.co';
  preconnect.crossOrigin = '';
  head.appendChild(preconnect);
};

// Service Worker for caching (production only)
export const registerServiceWorker = async () => {
  if ('serviceWorker' in navigator) {
    // Only register service worker in production
    if (import.meta.env.PROD) {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js', {
          scope: '/'
        });
        console.log('SW registered:', registration);
      } catch (error) {
        console.log('SW registration failed:', error);
      }
    } else {
      // Unregister service worker in development to prevent interference
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (const registration of registrations) {
          await registration.unregister();
          console.log('SW unregistered for development:', registration);
        }
      } catch (error) {
        console.log('SW unregistration failed:', error);
      }
    }
  }
};

// Critical CSS inlining helper
export const inlineCriticalCSS = () => {
  // Add critical styles inline to prevent FOUC
  const criticalCSS = `
    .loading-skeleton {
      background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
      background-size: 200% 100%;
      animation: loading 1.5s infinite;
    }
    @keyframes loading {
      0% { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }
    .fast-grid {
      display: grid;
      gap: 0.5rem;
      will-change: transform;
    }
  `;
  
  const style = document.createElement('style');
  style.textContent = criticalCSS;
  document.head.appendChild(style);
};

// Prefetch likely pages and API endpoints to improve navigation speed
export const prefetchLikelyPages = () => {
  const routes = ['/auth', '/my-bookings'];
  routes.forEach(route => {
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = route;
    document.head.appendChild(link);
  });
  
  // Note: API prefetch removed to prevent 401 errors since browser prefetch 
  // requests don't include authentication headers. Edge Function handles 
  // optimized data fetching with proper authentication.
};

// Initialize all first-time optimizations
export const initializeFirstTimeOptimizations = async () => {
  // Run synchronous optimizations immediately
  addResourceHints();
  inlineCriticalCSS();
  
  // Defer other optimizations to not block rendering
  setTimeout(() => {
    prefetchLikelyPages();
    preloadCriticalImages();
  }, 100);
  
  // Register service worker after page load
  setTimeout(() => {
    registerServiceWorker();
  }, 1000);
};

// Fast loading state configuration
export const createFastLoadingState = () => {
  return {
    isLoading: true,
    skeletonConfig: {
      className: "fast-grid grid-cols-7 gap-2 p-4",
      itemCount: 21,
      itemClassName: "h-12 loading-skeleton rounded"
    }
  };
};