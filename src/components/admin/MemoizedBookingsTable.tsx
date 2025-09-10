import { memo } from 'react';
import BookingsTable from './BookingsTable';
import { shallowEqual } from '@/utils/memoryOptimization';

interface MemoizedBookingsTableProps {
  bookings: any[];
  onUpdate: () => void;
}

// Memoized wrapper with optimized comparison
const MemoizedBookingsTable = memo(({ bookings, onUpdate }: MemoizedBookingsTableProps) => {
  return <BookingsTable bookings={bookings} onUpdate={onUpdate} />;
}, (prevProps, nextProps) => {
  // Custom comparison to prevent unnecessary re-renders
  const bookingsEqual = 
    prevProps.bookings.length === nextProps.bookings.length &&
    prevProps.bookings.every((booking, index) => {
      const nextBooking = nextProps.bookings[index];
      return booking?.id === nextBooking?.id && 
             booking?.status === nextBooking?.status &&
             booking?.updated_at === nextBooking?.updated_at;
    });

  return bookingsEqual && prevProps.onUpdate === nextProps.onUpdate;
});

MemoizedBookingsTable.displayName = 'MemoizedBookingsTable';

export default MemoizedBookingsTable;