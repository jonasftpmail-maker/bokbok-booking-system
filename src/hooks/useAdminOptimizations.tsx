import { useMemo, useCallback } from 'react';

/**
 * Performance-optimized hooks specifically for admin dashboard
 */

// Optimized booking status calculator
export const useBookingStatusOptimizer = () => {
  const calculateStatusMetrics = useCallback((bookings: any[]) => {
    const metrics = bookings.reduce((acc, booking) => {
      acc[booking.status] = (acc[booking.status] || 0) + 1;
      if (booking.total_amount) {
        acc.totalRevenue = (acc.totalRevenue || 0) + booking.total_amount;
      }
      return acc;
    }, {} as Record<string, number>);

    return {
      confirmed: metrics.confirmed || 0,
      pending: metrics.pending || 0,
      cancelled: metrics.cancelled || 0,
      totalRevenue: metrics.totalRevenue || 0,
    };
  }, []);

  return { calculateStatusMetrics };
};

// Memory-efficient data processor for large datasets
export const useDataProcessor = () => {
  const processInChunks = useCallback((
    data: any[],
    processor: (chunk: any[]) => any,
    chunkSize = 100
  ) => {
    const results = [];
    
    for (let i = 0; i < data.length; i += chunkSize) {
      const chunk = data.slice(i, i + chunkSize);
      results.push(processor(chunk));
    }
    
    return results.flat();
  }, []);

  const memoizedSort = useMemo(() => {
    return (data: any[], sortKey: string, direction: 'asc' | 'desc' = 'desc') => {
      return [...data].sort((a, b) => {
        const aVal = a[sortKey];
        const bVal = b[sortKey];
        
        if (aVal < bVal) return direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return direction === 'asc' ? 1 : -1;
        return 0;
      });
    };
  }, []);

  return {
    processInChunks,
    memoizedSort,
  };
};