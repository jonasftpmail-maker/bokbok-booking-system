import { useEffect, useCallback } from 'react';

interface PerformanceMetrics {
  gridLoadTime: number;
  dataFetchTime: number;
  firstContentfulPaint: number;
  timeToInteractive: number;
}

export const usePerformanceMonitor = () => {
  const trackTiming = useCallback((name: string, startTime: number) => {
    const endTime = performance.now();
    const duration = endTime - startTime;
    
    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`🚀 Performance: ${name} took ${duration.toFixed(2)}ms`);
    }
    
    // Store in sessionStorage for debugging
    const existingMetrics = JSON.parse(sessionStorage.getItem('performance-metrics') || '{}');
    existingMetrics[name] = duration;
    sessionStorage.setItem('performance-metrics', JSON.stringify(existingMetrics));
    
    return duration;
  }, []);

  const measureDataFetch = useCallback((fetchFunction: () => Promise<any>) => {
    const startTime = performance.now();
    return fetchFunction().then(result => {
      trackTiming('data-fetch', startTime);
      return result;
    });
  }, [trackTiming]);

  const measureGridRender = useCallback((renderFunction: () => void) => {
    const startTime = performance.now();
    renderFunction();
    requestAnimationFrame(() => {
      trackTiming('grid-render', startTime);
    });
  }, [trackTiming]);

  // Track Core Web Vitals
  useEffect(() => {
    // First Contentful Paint
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.name === 'first-contentful-paint') {
          trackTiming('first-contentful-paint', 0);
        }
      }
    });
    
    observer.observe({ entryTypes: ['paint'] });

    // Cleanup
    return () => observer.disconnect();
  }, [trackTiming]);

  const getMetrics = useCallback((): PerformanceMetrics | null => {
    const stored = sessionStorage.getItem('performance-metrics');
    return stored ? JSON.parse(stored) : null;
  }, []);

  const clearMetrics = useCallback(() => {
    sessionStorage.removeItem('performance-metrics');
  }, []);

  return {
    trackTiming,
    measureDataFetch,
    measureGridRender,
    getMetrics,
    clearMetrics,
  };
};

// Performance comparison helper
export const comparePerformance = () => {
  const metrics = JSON.parse(sessionStorage.getItem('performance-metrics') || '{}');
  
  const optimizations = {
    'Parallel Data Fetching': metrics['data-fetch'] < 1000 ? '✅ Fast' : '⚠️ Slow',
    'Grid Rendering': metrics['grid-render'] < 500 ? '✅ Fast' : '⚠️ Slow',
    'First Contentful Paint': metrics['first-contentful-paint'] < 2000 ? '✅ Fast' : '⚠️ Slow',
  };

  console.table(optimizations);
  return optimizations;
};