// Preload critical resources
export const preloadImage = (src: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = reject;
    img.src = src;
  });
};

export const preloadCriticalImages = async () => {
  const criticalImages = [
    '/lovable-uploads/37113836-2e6c-48e8-ae86-26f6bf34a086.png',
    '/lovable-uploads/b5c97ba5-9056-4ca4-a423-c90cb74eefed.png'
  ];

  try {
    // Create prefetch links first for immediate browser optimization
    criticalImages.forEach(src => {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = src;
      link.setAttribute('fetchpriority', 'high');
      document.head.appendChild(link);
    });

    // Then preload with shorter timeout for faster perceived performance
    const promises = criticalImages.map(src => {
      return new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => resolve();
        img.onerror = () => resolve(); // Don't block on errors
        img.src = src;
      });
    });
    
    // Reduced timeout for faster initial render
    await Promise.race([
      Promise.all(promises),
      new Promise(resolve => setTimeout(resolve, 1000)) // 1s timeout
    ]);
  } catch (error) {
    console.warn('Failed to preload some images:', error);
  }
};

// Preload pages that users are likely to visit
export const preloadRoute = (routePath: string) => {
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.href = routePath;
  document.head.appendChild(link);
};

export const preloadCriticalRoutes = () => {
  // Preload common routes in parallel
  const routes = ['/auth', '/my-bookings', '/admin'];
  routes.forEach(route => {
    setTimeout(() => preloadRoute(route), 50);
  });
};