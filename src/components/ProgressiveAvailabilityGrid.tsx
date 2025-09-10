import { memo, useState, useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import VirtualizedAvailabilityGrid from './VirtualizedAvailabilityGrid';
import { useParallelDataFetching, usePrefetchNextDay } from '@/hooks/useParallelDataFetching';

interface ProgressiveAvailabilityGridProps {
  selectedDate: Date;
  selectedSlots: Array<{courtId: number, date: Date, timeSlot: string}>;
  onSlotClick: (courtId: number, date: Date, timeSlot: string) => void;
  openingTime?: number;
  closingTime?: number;
}

const ProgressiveAvailabilityGrid = memo(({ 
  selectedDate, 
  selectedSlots, 
  onSlotClick,
  openingTime = 7,
  closingTime = 22
}: ProgressiveAvailabilityGridProps) => {
  const [showSkeleton, setShowSkeleton] = useState(true);
  
  // Parallel data fetching for current date
  const { courts, availability, pricingRules, isLoading, isError, errors } = useParallelDataFetching(selectedDate);
  
  // Background prefetch for next day
  usePrefetchNextDay(selectedDate);
  
  // Performance optimization with timeout protection
  useEffect(() => {
    if (!isLoading && courts.length > 0) {
      const timer = setTimeout(() => {
        setShowSkeleton(false);
      }, 100); // Small delay for smoother transition
      
      return () => clearTimeout(timer);
    } else {
      setShowSkeleton(true);
    }
  }, [isLoading, courts.length]);

  // Timeout protection: force show content after 20 seconds
  useEffect(() => {
    const timeoutTimer = setTimeout(() => {
      if (showSkeleton) {
        console.warn('[ProgressiveGrid] Forcing content display after 20 seconds');
        setShowSkeleton(false);
      }
    }, 20000);

    return () => clearTimeout(timeoutTimer);
  }, [showSkeleton]);

  // Error state
  if (isError && errors.length > 0) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600 mb-4">Failed to load court availability</p>
        <button 
          onClick={() => window.location.reload()} 
          className="text-blue-600 hover:underline"
        >
          Retry
        </button>
      </div>
    );
  }

  // Progressive loading: show skeleton first, then optimized grid
  if (showSkeleton || isLoading) {
    console.log('📊 ProgressiveAvailabilityGrid: Showing skeleton', { showSkeleton, isLoading });
    return <GridSkeleton openingTime={openingTime} closingTime={closingTime} />;
  }

  console.log('📊 ProgressiveAvailabilityGrid: Rendering VirtualizedAvailabilityGrid', {
    courts: courts.length,
    bookings: availability.length,
    selectedDate: selectedDate.toISOString().split('T')[0]
  });

  return (
    <VirtualizedAvailabilityGrid
      selectedDate={selectedDate}
      selectedSlots={selectedSlots}
      onSlotClick={onSlotClick}
      courts={courts}
      bookings={availability}
      pricingRules={pricingRules}
      openingTime={openingTime}
      closingTime={closingTime}
    />
  );
});

// Optimized skeleton component
const GridSkeleton = memo(({ openingTime = 7, closingTime = 22 }: { openingTime?: number; closingTime?: number }) => {
  const timeSlotCount = closingTime - openingTime + 1;
  const courtCount = 4; // Estimated court count for skeleton

  return (
    <div className="w-full">
      {/* Legend skeleton */}
      <div className="flex justify-center mb-3 space-x-4">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-16" />
      </div>

      {/* Desktop skeleton */}
      <div className="hidden md:block">
        {/* Header skeleton */}
        <div className="bg-gray-200 rounded-t-lg p-4">
          <div className="grid gap-2" style={{ gridTemplateColumns: `120px repeat(${courtCount}, 1fr)` }}>
            <Skeleton className="h-6 w-16" />
            {Array(courtCount).fill(0).map((_, i) => (
              <Skeleton key={i} className="h-6 w-20" />
            ))}
          </div>
        </div>

        {/* Grid skeleton */}
        <div className="bg-white border border-gray-200 rounded-b-lg p-2 space-y-2">
          {Array(Math.min(8, timeSlotCount)).fill(0).map((_, rowIndex) => (
            <div key={rowIndex} className="grid gap-2" style={{ gridTemplateColumns: `120px repeat(${courtCount}, 1fr)` }}>
              <Skeleton className="h-12 w-16" />
              {Array(courtCount).fill(0).map((_, colIndex) => (
                <Skeleton key={colIndex} className="h-12 w-full" />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Mobile skeleton */}
      <div className="md:hidden">
        <div className="overflow-x-auto">
          <div className="min-w-fit">
            {/* Header skeleton */}
            <div className="bg-gray-200 rounded-t-lg p-2">
              <div className="grid gap-0" style={{ gridTemplateColumns: `45px repeat(${courtCount}, minmax(60px, 1fr))` }}>
                <Skeleton className="h-6 w-10" />
                {Array(courtCount).fill(0).map((_, i) => (
                  <Skeleton key={i} className="h-6 w-12" />
                ))}
              </div>
            </div>

            {/* Grid skeleton */}
            <div className="bg-white border border-gray-200 space-y-1 p-1">
              {Array(Math.min(6, timeSlotCount)).fill(0).map((_, rowIndex) => (
                <div key={rowIndex} className="grid gap-0" style={{ gridTemplateColumns: `45px repeat(${courtCount}, minmax(60px, 1fr))` }}>
                  <Skeleton className="h-6 w-10" />
                  {Array(courtCount).fill(0).map((_, colIndex) => (
                    <Skeleton key={colIndex} className="h-6 w-12" />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

export default ProgressiveAvailabilityGrid;