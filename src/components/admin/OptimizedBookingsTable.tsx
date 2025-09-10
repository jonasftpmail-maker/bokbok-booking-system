import { memo, useMemo } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDateForDatabase } from '@/utils/dateUtils';

interface OptimizedBookingsTableProps {
  bookings: any[];
  onPaymentSlipClick: (booking: any) => void;
  onNotesClick: (booking: any) => void;
}

// Memoized row component to prevent unnecessary re-renders
const BookingRow = memo(({ 
  booking, 
  onPaymentSlipClick, 
  onNotesClick 
}: { 
  booking: any; 
  onPaymentSlipClick: (booking: any) => void;
  onNotesClick: (booking: any) => void;
}) => {
  const statusVariant = useMemo(() => {
    switch (booking.status) {
      case 'confirmed': return 'default';
      case 'pending': return 'secondary';
      case 'cancelled': return 'destructive';
      case 'completed': return 'outline';
      default: return 'secondary';
    }
  }, [booking.status]);

  const displayTimeSlot = useMemo(() => {
    if (booking.is_multi_slot_booking && booking.time_slots?.length > 0) {
      const sortedSlots = [...booking.time_slots].sort();
      const startTime = sortedSlots[0];
      const endTime = sortedSlots[sortedSlots.length - 1];
      const [endHour, endMinute] = endTime.split(':').map(Number);
      const finalEndTime = `${String(endHour + 1).padStart(2, '0')}:${String(endMinute).padStart(2, '0')}`;
      return `${startTime}–${finalEndTime}`;
    }
    return booking.time_slot ? `${booking.time_slot}–${(parseInt(booking.time_slot.split(':')[0]) + 1).toString().padStart(2, '0')}:${booking.time_slot.split(':')[1]}` : 'N/A';
  }, [booking.is_multi_slot_booking, booking.time_slots, booking.time_slot]);

  const displayCourt = useMemo(() => {
    if (booking.is_multi_slot_booking && booking.court_ids?.length > 0) {
      const uniqueCourts = [...new Set(booking.court_ids)].sort();
      return uniqueCourts.map(id => `Court ${id}`).join(', ');
    }
    return booking.courts?.name || `Court ${booking.court_id}`;
  }, [booking.is_multi_slot_booking, booking.court_ids, booking.courts?.name, booking.court_id]);

  return (
    <TableRow key={booking.id}>
      <TableCell className="font-mono text-sm">{booking.booking_ref}</TableCell>
      <TableCell>{booking.profiles?.full_name || 'N/A'}</TableCell>
      <TableCell>{formatDateForDatabase(new Date(booking.booking_date))}</TableCell>
      <TableCell>{displayTimeSlot}</TableCell>
      <TableCell>{displayCourt}</TableCell>
      <TableCell>
        <Badge variant={statusVariant}>{booking.status}</Badge>
      </TableCell>
      <TableCell className="text-right">฿{booking.total_amount}</TableCell>
      <TableCell>
        <div className="flex gap-2">
          {booking.payment_slip_url && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => onPaymentSlipClick(booking)}
            >
              View Slip
            </Button>
          )}
          {booking.special_notes && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => onNotesClick(booking)}
            >
              Notes
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
});

BookingRow.displayName = 'BookingRow';

const OptimizedBookingsTable = memo(({ 
  bookings, 
  onPaymentSlipClick, 
  onNotesClick 
}: OptimizedBookingsTableProps) => {
  // Pre-sort bookings for better performance
  const sortedBookings = useMemo(() => {
    return [...bookings].sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [bookings]);

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Booking Ref</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead>Date</TableHead>
          <TableHead>Time</TableHead>
          <TableHead>Court</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Amount</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sortedBookings.map(booking => (
          <BookingRow
            key={booking.id}
            booking={booking}
            onPaymentSlipClick={onPaymentSlipClick}
            onNotesClick={onNotesClick}
          />
        ))}
      </TableBody>
    </Table>
  );
});

OptimizedBookingsTable.displayName = 'OptimizedBookingsTable';

export default OptimizedBookingsTable;