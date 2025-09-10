// Service Worker for enhanced performance caching
const CACHE_NAME = 'bokbok-pickleball-v4';
const COURT_DATA_CACHE = 'court-data-v3';
const API_CACHE_TIME = 10 * 60 * 1000; // 10 minutes

const CRITICAL_RESOURCES = [
  '/',
  '/index.html',
  '/src/index.css',
  '/lovable-uploads/37113836-2e6c-48e8-ae86-26f6bf34a086.png',
  '/lovable-uploads/b5c97ba5-9056-4ca4-a423-c90cb74eefed.png'
];

// API endpoints to cache aggressively (rarely changing data)
const STATIC_API_PATTERNS = [
  /\/rest\/v1\/courts/,
  /\/rest\/v1\/court_pricing_rules/,
  /\/rest\/v1\/system_settings/
];

// Dynamic API patterns (cache with shorter TTL)
const DYNAMIC_API_PATTERNS = [
  /\/rest\/v1\/bookings/
];

// Install event - cache critical resources
self.addEventListener('install', event => {
  event.waitUntil(
    Promise.all([
      caches.open(CACHE_NAME).then(cache => {
        console.log('Caching critical resources');
        return cache.addAll(CRITICAL_RESOURCES);
      }),
      caches.open(COURT_DATA_CACHE)
    ]).catch(error => {
      console.warn('Failed to cache some resources:', error);
    })
  );
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME && cacheName !== COURT_DATA_CACHE) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch event - intelligent caching strategy
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  
  const url = new URL(event.request.url);
  const isApiRequest = url.hostname.includes('supabase.co');
  
  if (isApiRequest) {
    event.respondWith(handleApiRequest(event.request));
  } else {
    event.respondWith(handleStaticAssets(event.request));
  }
});

async function handleApiRequest(request) {
  const url = new URL(request.url);
  const cacheKey = url.pathname + url.search;
  
  const isStaticApi = STATIC_API_PATTERNS.some(pattern => pattern.test(request.url));
  const isDynamicApi = DYNAMIC_API_PATTERNS.some(pattern => pattern.test(request.url));
  
  if (isStaticApi) {
    // Cache-first for static data (courts, pricing rules)
    const cache = await caches.open(COURT_DATA_CACHE);
    const cached = await cache.match(cacheKey);
    
    if (cached) {
      const cachedTime = cached.headers.get('sw-cached-time');
      const isExpired = cachedTime && (Date.now() - parseInt(cachedTime)) > API_CACHE_TIME;
      
      if (!isExpired) {
        console.log('Serving static API from cache:', request.url);
        return cached;
      }
    }
    
    try {
      const response = await fetch(request);
      if (response.ok) {
        const responseClone = response.clone();
        const headers = new Headers(responseClone.headers);
        headers.set('sw-cached-time', Date.now().toString());
        
        const modifiedResponse = new Response(responseClone.body, {
          status: responseClone.status,
          statusText: responseClone.statusText,
          headers: headers
        });
        
        cache.put(cacheKey, modifiedResponse.clone());
        return response;
      }
    } catch (error) {
      if (cached) return cached;
      throw error;
    }
  }
  
  if (isDynamicApi) {
    // Network-first for dynamic data (bookings)
    try {
      const response = await fetch(request);
      
      // Optionally cache successful responses for short time
      if (response.ok) {
        const cache = await caches.open(COURT_DATA_CACHE);
        const responseClone = response.clone();
        const headers = new Headers(responseClone.headers);
        headers.set('sw-cached-time', Date.now().toString());
        
        const modifiedResponse = new Response(responseClone.body, {
          status: responseClone.status,
          statusText: responseClone.statusText,
          headers: headers
        });
        
        // Short cache for dynamic data (30 seconds)
        setTimeout(() => cache.delete(cacheKey), 30 * 1000);
        cache.put(cacheKey, modifiedResponse.clone());
      }
      
      return response;
    } catch (error) {
      const cache = await caches.open(COURT_DATA_CACHE);
      const cached = await cache.match(cacheKey);
      if (cached) return cached;
      throw error;
    }
  }
  
  // Default: just fetch without caching
  return fetch(request);
}

async function handleStaticAssets(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  
  if (cached) {
    console.log('Serving static asset from cache:', request.url);
    return cached;
  }
  
  try {
    const response = await fetch(request);
    
    if (response.ok) {
      const shouldCache = request.url.includes('.png') || 
                         request.url.includes('.jpg') || 
                         request.url.includes('.css') ||
                         request.url.includes('.js') ||
                         request.url.includes('.svg');
      
      if (shouldCache) {
        cache.put(request, response.clone());
      }
    }
    
    return response;
  } catch (error) {
    // Fallback for offline scenarios
    if (request.url.includes('.png') || request.url.includes('.jpg')) {
      return new Response('', { status: 200, statusText: 'OK' });
    }
    throw error;
  }
}