import { memo, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useTimeSlotOptimization, useBookingStatusOptimization } from '@/hooks/usePerformanceOptimization';
import { formatDateForDatabase } from '@/utils/dateUtils';

interface OptimizedVirtualizedGridProps {
  selectedDate: Date;
  selectedSlots: Array<{courtId: number, date: Date, timeSlot: string}>;
  onSlotClick: (courtId: number, date: Date, timeSlot: string) => void;
  courts: any[];
  bookings: any[];
  pricingRules: any[];
  openingTime?: number;
  closingTime?: number;
}

import ReclubSlot from '@/components/ReclubSlot';

// Memoized slot button component to prevent unnecessary re-renders
const SlotButton = memo(({ 
  courtId, 
  timeSlot, 
  status, 
  discount, 
  onClick,
  selectedDate 
}: {
  courtId: number;
  timeSlot: string;
  status: string;
  discount: number;
  onClick: (courtId: number, date: Date, timeSlot: string) => void;
  selectedDate: Date;
}) => {
  const handleClick = useCallback(() => {
    onClick(courtId, selectedDate, timeSlot);
  }, [onClick, courtId, selectedDate, timeSlot]);

  const buttonClass = useMemo(() => {
    const baseClass = "w-full h-12 text-xs relative transition-all duration-200";
    switch (status) {
      case 'available':
        return `${baseClass} bg-muted hover:bg-muted/80 text-muted-foreground border border-border`;
      case 'booked':
        return `${baseClass} bg-destructive/10 text-destructive cursor-not-allowed border border-destructive/20`;
      case 'selected':
        return `${baseClass} bg-primary text-primary-foreground border border-primary`;
      case 'past':
        return `${baseClass} bg-muted/50 text-muted-foreground/50 cursor-not-allowed border border-border/50`;
      default:
        return `${baseClass} bg-muted hover:bg-muted/80 text-muted-foreground border border-border`;
    }
  }, [status]);

  return (
    <Button
      variant="ghost"
      className={buttonClass}
      onClick={handleClick}
      disabled={status === 'booked' || status === 'past'}
    >
      {timeSlot.substring(0, 5)}
      {discount > 0 && (
        <Badge variant="secondary" className="absolute -top-1 -right-1 text-xs px-1 py-0">
          -{discount}%
        </Badge>
      )}
    </Button>
  );
});

SlotButton.displayName = 'SlotButton';

const OptimizedVirtualizedGrid = memo(({
  selectedDate,
  selectedSlots,
  onSlotClick,
  courts,
  bookings,
  pricingRules,
  openingTime = 7,
  closingTime = 22
}: OptimizedVirtualizedGridProps) => {
  const { timeSlots } = useTimeSlotOptimization(openingTime, closingTime);
  const { getSlotKey, processBookings } = useBookingStatusOptimization();
  
  // Memoize processed bookings for performance
  const processedBookings = useMemo(() => {
    return processBookings(bookings);
  }, [bookings, processBookings]);

  // Memoize discount calculation
  const getDiscountPercent = useCallback((courtId: number, timeSlot: string) => {
    const selectedDateStr = formatDateForDatabase(selectedDate);
    const currentDate = new Date();
    const selectedDateTime = new Date(`${selectedDateStr}T${timeSlot}:00`);
    const timeDiff = selectedDateTime.getTime() - currentDate.getTime();
    const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
    
    const activeRule = pricingRules.find(rule => 
      rule.court_id === courtId &&
      rule.active &&
      daysDiff >= 1 &&
      daysDiff <= 7
    );
    
    if (!activeRule) return 0;
    
    const courtDefaultPrice = courts.find(c => c.id === courtId)?.price_per_hour || 0;
    const discount = Math.round(((courtDefaultPrice - activeRule.price_per_hour) / courtDefaultPrice) * 100);
    return Math.max(0, discount);
  }, [selectedDate, pricingRules, courts]);

  // Check if this is a Reclub Open Play booking
  const isReclubOpenPlay = useCallback((courtId: number, timeSlot: string) => {
    return bookings.some(booking => 
      booking.court_id === courtId && 
      booking.time_slot?.substring(0, 5) === timeSlot &&
      booking.booking_type === 'open_play' &&
      booking.external_booking_provider === 'reclub' &&
      booking.reclub_url
    );
  }, [bookings]);

  const getReclubBooking = useCallback((courtId: number, timeSlot: string) => {
    return bookings.find(booking => 
      booking.court_id === courtId && 
      booking.time_slot?.substring(0, 5) === timeSlot &&
      booking.booking_type === 'open_play' &&
      booking.external_booking_provider === 'reclub' &&
      booking.reclub_url
    );
  }, [bookings]);

  // Memoize slot status calculation
  const getSlotStatus = useCallback((courtId: number, timeSlot: string) => {
    const slotKey = getSlotKey(courtId, timeSlot);
    const bookingStatus = processedBookings.get(slotKey);
    
    if (bookingStatus && bookingStatus !== 'cancelled') {
      return 'booked';
    }
    
    const isSelected = selectedSlots.some(slot => 
      slot.courtId === courtId && slot.timeSlot === timeSlot
    );
    
    if (isSelected) {
      return 'selected';
    }
    
    // Check if slot is in the past
    const now = new Date();
    const slotDateTime = new Date(`${formatDateForDatabase(selectedDate)}T${timeSlot}:00`);
    if (slotDateTime < now) {
      return 'past';
    }
    
    return 'available';
  }, [getSlotKey, processedBookings, selectedSlots, selectedDate]);

  // Memoize the grid structure
  const gridData = useMemo(() => {
    return courts.map(court => ({
      ...court,
      slots: timeSlots.map(timeSlot => ({
        timeSlot,
        status: getSlotStatus(court.id, timeSlot),
        discount: getDiscountPercent(court.id, timeSlot)
      }))
    }));
  }, [courts, timeSlots, getSlotStatus, getDiscountPercent]);

  if (!courts.length) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading courts...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Court Type Legend */}
      <div className="flex gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-emerald-500 rounded-full"></div>
          <span>Semi-indoor</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
          <span>Outdoor</span>
        </div>
      </div>

      {/* Desktop Grid */}
      <div className="hidden md:block overflow-x-auto">
        <div className="min-w-full">
          <div className="grid grid-cols-[120px_repeat(var(--time-slots),1fr)] gap-2" 
               style={{ '--time-slots': timeSlots.length } as any}>
            {/* Header */}
            <div className="font-medium text-sm p-2">Court</div>
            {timeSlots.map(timeSlot => (
              <div key={timeSlot} className="font-medium text-sm p-2 text-center">
                {timeSlot.substring(0, 5)}
              </div>
            ))}
            
            {/* Court Rows */}
            {gridData.map(court => (
              <div key={court.id} className="contents">
                <div className="flex items-center gap-2 p-2 bg-muted/50 rounded">
                  <div className={`w-3 h-3 rounded-full ${
                    court.type === 'semi-indoor' ? 'bg-emerald-500' : 'bg-blue-500'
                  }`}></div>
                  <span className="font-medium text-sm">{court.name}</span>
                </div>
                {court.slots.map(slot => {
                  const isReclubSlot = isReclubOpenPlay(court.id, slot.timeSlot);
                  const reclubBooking = getReclubBooking(court.id, slot.timeSlot);
                  
                  // Render Reclub slot if it's a Reclub Open Play booking
                  if (isReclubSlot && reclubBooking) {
                    return (
                      <ReclubSlot
                        key={`${court.id}-${slot.timeSlot}`}
                        reclubUrl={reclubBooking.reclub_url}
                        playerCount={reclubBooking.player_count_actual || reclubBooking.player_count}
                        timeSlot={slot.timeSlot}
                        courtName={court.name}
                        size="md"
                        className="w-full h-12"
                      />
                    );
                  }
                  
                  return (
                    <SlotButton
                      key={`${court.id}-${slot.timeSlot}`}
                      courtId={court.id}
                      timeSlot={slot.timeSlot}
                      status={slot.status}
                      discount={slot.discount}
                      onClick={onSlotClick}
                      selectedDate={selectedDate}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile View */}
      <div className="md:hidden space-y-4">
        {gridData.map(court => (
          <div key={court.id} className="bg-card border rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className={`w-3 h-3 rounded-full ${
                court.type === 'semi-indoor' ? 'bg-emerald-500' : 'bg-blue-500'
              }`}></div>
              <h3 className="font-medium">{court.name}</h3>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {court.slots.map(slot => {
                const isReclubSlot = isReclubOpenPlay(court.id, slot.timeSlot);
                const reclubBooking = getReclubBooking(court.id, slot.timeSlot);
                
                // Render Reclub slot if it's a Reclub Open Play booking
                if (isReclubSlot && reclubBooking) {
                  return (
                    <ReclubSlot
                      key={`${court.id}-${slot.timeSlot}`}
                      reclubUrl={reclubBooking.reclub_url}
                      playerCount={reclubBooking.player_count_actual || reclubBooking.player_count}
                      timeSlot={slot.timeSlot}
                      courtName={court.name}
                      size="sm"
                      className="w-full h-12"
                    />
                  );
                }
                
                return (
                  <SlotButton
                    key={`${court.id}-${slot.timeSlot}`}
                    courtId={court.id}
                    timeSlot={slot.timeSlot}
                    status={slot.status}
                    discount={slot.discount}
                    onClick={onSlotClick}
                    selectedDate={selectedDate}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});

OptimizedVirtualizedGrid.displayName = 'OptimizedVirtualizedGrid';

export default OptimizedVirtualizedGrid;