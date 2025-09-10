import { memo } from 'react';
import AvailabilityGrid from './AvailabilityGrid';
import { isSameDate, compareBookingSlots } from '@/utils/memoryOptimization';

interface MemoizedAvailabilityGridProps {
  selectedDate: Date;
  selectedSlots: Array<{courtId: number, date: Date, timeSlot: string}>;
  onSlotClick: (courtId: number, date: Date, timeSlot: string) => void;
  openingTime?: number;
  closingTime?: number;
  preloadedData?: {
    courts: any[];
    bookings: any[];
  };
  refreshKey: number;
}

// Memoize the AvailabilityGrid to prevent unnecessary re-renders
const MemoizedAvailabilityGrid = memo(({ 
  refreshKey, 
  ...props 
}: MemoizedAvailabilityGridProps) => {
  return <AvailabilityGrid key={refreshKey} {...props} />;
}, (prevProps, nextProps) => {
  // Optimized comparison function using memory-efficient utilities
  return (
    isSameDate(prevProps.selectedDate, nextProps.selectedDate) &&
    prevProps.refreshKey === nextProps.refreshKey &&
    compareBookingSlots(prevProps.selectedSlots, nextProps.selectedSlots) &&
    prevProps.openingTime === nextProps.openingTime &&
    prevProps.closingTime === nextProps.closingTime &&
    prevProps.preloadedData === nextProps.preloadedData
  );
});

MemoizedAvailabilityGrid.displayName = 'MemoizedAvailabilityGrid';

export default MemoizedAvailabilityGrid;