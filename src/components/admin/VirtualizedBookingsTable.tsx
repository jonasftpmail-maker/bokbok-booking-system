import { memo, useMemo } from 'react';
import { useVirtualization } from '@/hooks/useVirtualization';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';

interface VirtualizedBookingsTableProps {
  bookings: any[];
  onUpdateStatus: (bookingId: string, status: string) => void;
  onDelete: (bookingId: string, status: string) => void;
  onViewNotes: (booking: any) => void;
  containerHeight?: number;
}

const VirtualizedBookingsTable = memo(({ 
  bookings, 
  onUpdateStatus, 
  onDelete, 
  onViewNotes,
  containerHeight = 600 
}: VirtualizedBookingsTableProps) => {
  const ITEM_HEIGHT = 80; // Approximate height per row

  const {
    startIndex,
    endIndex,
    items: visibleBookings,
    offsetY,
    totalHeight,
    handleScroll
  } = useVirtualization({
    items: bookings,
    itemHeight: ITEM_HEIGHT,
    containerHeight,
    overscan: 3
  });

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'confirmed': return 'default';
      case 'pending': return 'secondary';
      case 'cancelled': return 'destructive';
      case 'completed': return 'outline';
      default: return 'secondary';
    }
  };

  const renderRow = (booking: any, index: number) => (
    <TableRow 
      key={booking.id} 
      className="border-b"
      style={{
        position: 'absolute',
        top: `${(startIndex + index) * ITEM_HEIGHT}px`,
        width: '100%',
        height: `${ITEM_HEIGHT}px`,
        display: 'flex',
        alignItems: 'center'
      }}
    >
      <TableCell className="flex-1 min-w-0">
        <div className="truncate font-medium">
          {booking.profiles?.full_name || booking.profiles?.email || 'Unknown User'}
        </div>
        <div className="text-sm text-muted-foreground truncate">
          {booking.booking_ref}
        </div>
      </TableCell>
      
      <TableCell className="flex-1">
        <div className="truncate">
          {booking.courts?.name || `Court ${booking.court_id}`}
        </div>
        <div className="text-sm text-muted-foreground">
          {format(new Date(booking.booking_date), 'MMM dd, yyyy')}
        </div>
      </TableCell>
      
      <TableCell className="w-24">
        {booking.time_slot}
      </TableCell>
      
      <TableCell className="w-20">
        <Badge variant={getStatusBadgeVariant(booking.status)}>
          {booking.status}
        </Badge>
      </TableCell>
      
      <TableCell className="w-32">
        <div className="flex gap-1">
          {booking.status === 'pending' && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onUpdateStatus(booking.id, 'confirmed')}
              className="h-7 px-2"
            >
              Confirm
            </Button>
          )}
          
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onViewNotes(booking)}
            className="h-7 px-2"
          >
            Notes
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );

  return (
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader className="sticky top-0 bg-background z-10">
          <TableRow>
            <TableHead>Customer</TableHead>
            <TableHead>Court & Date</TableHead>
            <TableHead>Time</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
      
      <div 
        className="overflow-auto"
        style={{ height: containerHeight }}
        onScroll={handleScroll}
      >
        <div 
          className="relative"
          style={{ height: totalHeight }}
        >
          <div style={{ transform: `translateY(${offsetY}px)` }}>
            {visibleBookings.map((booking, index) => renderRow(booking, index))}
          </div>
        </div>
      </div>
    </div>
  );
});

VirtualizedBookingsTable.displayName = 'VirtualizedBookingsTable';

export default VirtualizedBookingsTable;