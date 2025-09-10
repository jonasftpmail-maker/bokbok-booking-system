// Image optimization utilities for better performance

export const preloadImage = (src: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = reject;
    img.src = src;
  });
};

export const createImagePrefetchLink = (src: string, priority: 'high' | 'low' = 'low') => {
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.href = src;
  link.setAttribute('fetchpriority', priority);
  document.head.appendChild(link);
};

export const optimizeImageForDevice = (src: string, width?: number, height?: number) => {
  // For production, you could add image transformation params
  // e.g., for Cloudinary: `${src}?w=${width}&h=${height}&f_auto&q_auto`
  return src;
};

// Lazy loading intersection observer
export const createLazyImageObserver = (callback: (entries: IntersectionObserverEntry[]) => void) => {
  const options = {
    root: null,
    rootMargin: '50px', // Start loading 50px before visible
    threshold: 0.1
  };

  return new IntersectionObserver(callback, options);
};