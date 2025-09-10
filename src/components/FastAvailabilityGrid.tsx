import { useMemo, useCallback, memo } from 'react';
import { Button } from '@/components/ui/button';
import { Home, Sun } from 'lucide-react';
import { usePublicCourts, usePublicPricingRules } from '@/hooks/usePublicData';
import { isTimeSlotInPast } from '@/utils/dateUtils';
import { useTimeSlotOptimization, useBookingStatusOptimization } from '@/hooks/usePerformanceOptimization';

interface FastAvailabilityGridProps {
  selectedDate: Date;
  selectedSlots: Array<{courtId: number, date: Date, timeSlot: string}>;
  onSlotClick: (courtId: number, date: Date, timeSlot: string) => void;
  openingTime?: number;
  closingTime?: number;
  bookings: any[];
}

const FastAvailabilityGrid = memo(({ 
  selectedDate, 
  selectedSlots, 
  onSlotClick,
  openingTime = 7,
  closingTime = 22,
  bookings
}: FastAvailabilityGridProps) => {
  // Use public data hooks - faster and work without authentication  
  const { data: courts = [], isLoading: courtsLoading } = usePublicCourts();
  const { data: pricingRules = [] } = usePublicPricingRules();
  
  // Use performance optimization hooks
  const { timeSlots, formatTimeRange } = useTimeSlotOptimization(openingTime, closingTime);
  const { processBookings, getSlotKey } = useBookingStatusOptimization();

  
  // Process bookings once - much faster than repeated calculations
  const processedBookings = useMemo(() => {
    return processBookings(bookings);
  }, [bookings, processBookings]);

  // Simplified discount calculation - only for visible slots
  const getDiscountPercent = useCallback((courtId: number, timeSlot: string) => {
    const targetDay = selectedDate.getDay() === 0 ? 7 : selectedDate.getDay();
    const court = courts.find(c => c.id === courtId);
    if (!court) return 0;

    const rule = pricingRules.find(rule => 
      rule.court_id === courtId &&
      rule.days_of_week?.includes(targetDay) &&
      timeSlot >= rule.start_time.substring(0, 5) &&
      timeSlot < rule.end_time.substring(0, 5)
    );

    if (rule && rule.price_per_hour < court.price_per_hour) {
      return Math.round(((court.price_per_hour - rule.price_per_hour) / court.price_per_hour) * 100);
    }
    return 0;
  }, [courts, pricingRules, selectedDate]);

  // Fast slot status checks
  const getSlotStatus = useCallback((courtId: number, timeSlot: string) => {
    // Past check using Thailand timezone
    const isPast = isTimeSlotInPast(timeSlot, selectedDate);
    if (isPast) return 'past';

    // Booking status check with optimized key
    const slotKey = getSlotKey(courtId, timeSlot);
    const bookingStatus = processedBookings.get(slotKey);
    
    if (bookingStatus === 'confirmed') return 'booked';
    if (bookingStatus === 'pending' || bookingStatus === 'payment_submitted') return 'reserved';

    // Selected check
    if (selectedSlots.some(slot => 
      slot.courtId === courtId && 
      slot.date.toDateString() === selectedDate.toDateString() && 
      slot.timeSlot === timeSlot
    )) return 'selected';

    // Discount check
    if (getDiscountPercent(courtId, timeSlot) > 0) return 'discounted';
    
    return 'available';
  }, [processedBookings, selectedSlots, selectedDate, getDiscountPercent, getSlotKey]);

  const getCourtIcon = (courtId: number) => {
    return courtId <= 2 ? Home : Sun;
  };

  if (courtsLoading || courts.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-green-500 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading courts...</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Legend */}
      <div className="flex justify-center mb-3 text-xs text-gray-600 space-x-4">
        <div className="flex items-center">
          <Home className="w-3 h-3 mr-1" />
          <span>Semi-indoor</span>
        </div>
        <div className="flex items-center">
          <Sun className="w-3 h-3 mr-1" />
          <span>Outdoor</span>
        </div>
      </div>

      {/* Desktop Grid View */}
      <div className="hidden md:block">
        {/* Header */}
        <div className="bg-green-700 text-white rounded-t-lg">
          <div className="grid gap-2 p-4" style={{ gridTemplateColumns: `120px repeat(${courts.length}, 1fr)` }}>
            <div className="font-semibold text-center">Time</div>
            {courts.map((court) => {
              const Icon = getCourtIcon(court.id);
              return (
                <div key={court.id} className="font-semibold text-center flex items-center justify-center">
                  <Icon className="w-4 h-4 mr-1" />
                  {court.name}
                </div>
              );
            })}
          </div>
        </div>

        {/* Grid Body */}
        <div className="bg-white border border-gray-200 rounded-b-lg overflow-hidden">
          {timeSlots.map((timeSlot) => (
            <div 
              key={timeSlot} 
              className="grid gap-2 p-2 border-b border-gray-100 last:border-b-0"
              style={{ gridTemplateColumns: `120px repeat(${courts.length}, 1fr)` }}
            >
              <div className="flex items-center justify-center font-medium text-gray-700 bg-gray-50 rounded px-2 py-3">
                {timeSlot}
              </div>
              {courts.map((court) => {
                const status = getSlotStatus(court.id, timeSlot);
                const discountPercent = status === 'discounted' ? getDiscountPercent(court.id, timeSlot) : 0;
                const isDisabled = ['past', 'booked', 'reserved'].includes(status);
                
                return (
                  <div key={`${court.id}-${timeSlot}`} className="relative">
                    <Button
                      onClick={() => !isDisabled && onSlotClick(court.id, selectedDate, timeSlot)}
                      disabled={isDisabled}
                      className={`
                        w-full h-12 text-sm font-medium transition-all duration-200 rounded-md
                        ${status === 'past'
                          ? 'bg-gray-100 text-gray-500 cursor-not-allowed border border-gray-200'
                          : status === 'booked'
                            ? 'bg-red-100 text-red-700 cursor-not-allowed border border-red-200'
                            : status === 'reserved'
                              ? 'bg-yellow-500 text-white cursor-not-allowed border border-yellow-500'
                              : status === 'selected'
                                ? 'bg-blue-600 text-white hover:bg-blue-700 border border-blue-600'
                                : status === 'discounted'
                                  ? 'bg-emerald-500 text-white hover:bg-emerald-600 border border-emerald-500'
                                  : 'bg-green-500 text-white hover:bg-green-600 border border-green-500'
                        }
                      `}
                      variant="ghost"
                    >
                      {status === 'past' ? 'Past' 
                       : status === 'booked' ? 'Booked' 
                       : status === 'reserved' ? 'Reserved' 
                       : status === 'selected' ? 'Selected' 
                       : 'Available'}
                    </Button>
                    {discountPercent > 0 && (
                      <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center font-bold shadow-sm">
                        -{discountPercent}%
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Mobile Table View */}
      <div className="md:hidden">
        <div className="overflow-x-auto">
          <div className="min-w-fit">
            {/* Header */}
            <div className="bg-green-700 text-white rounded-t-lg overflow-hidden">
              <div className="grid gap-0" style={{ gridTemplateColumns: `45px repeat(${courts.length}, minmax(60px, 1fr))` }}>
                <div className="font-semibold text-center py-2 text-xs border-r border-green-600">Time</div>
                {courts.map((court) => {
                  const Icon = getCourtIcon(court.id);
                  const courtNumber = court.name.match(/\d+/)?.[0] || court.id.toString();
                  return (
                    <div key={court.id} className="font-semibold text-center py-2 text-xs border-r border-green-600 last:border-r-0 px-1 flex flex-col items-center justify-center space-y-0.5">
                      <Icon className="w-3 h-3" />
                      <span className="text-[10px] leading-none font-bold">{courtNumber}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Grid Body */}
            <div className="bg-white border-l border-r border-gray-200">
              {timeSlots.map((timeSlot) => (
                <div 
                  key={timeSlot} 
                  className="grid gap-0 border-b border-gray-200 last:border-b-0"
                  style={{ gridTemplateColumns: `45px repeat(${courts.length}, minmax(60px, 1fr))` }}
                >
                  <div className="flex items-center justify-center font-medium text-gray-700 bg-gray-50 py-1 text-xs border-r border-gray-200">
                    {timeSlot}
                  </div>
                  {courts.map((court) => {
                    const status = getSlotStatus(court.id, timeSlot);
                    const discountPercent = status === 'discounted' ? getDiscountPercent(court.id, timeSlot) : 0;
                    const isDisabled = ['past', 'booked', 'reserved'].includes(status);
                    
                    return (
                      <div key={`${court.id}-${timeSlot}`} className="p-0.5 border-r border-gray-200 last:border-r-0 relative">
                        <Button
                          onClick={() => !isDisabled && onSlotClick(court.id, selectedDate, timeSlot)}
                          disabled={isDisabled}
                          className={`
                            w-full h-6 text-xs font-medium transition-all duration-200 rounded px-1
                            ${status === 'past'
                              ? 'bg-gray-100 text-gray-500 cursor-not-allowed'
                              : status === 'booked'
                                ? 'bg-red-100 text-red-700 cursor-not-allowed'
                                : status === 'reserved'
                                  ? 'bg-yellow-500 text-white cursor-not-allowed'
                                  : status === 'selected'
                                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                                    : status === 'discounted'
                                      ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                                      : 'bg-green-500 text-white hover:bg-green-600'
                            }
                          `}
                          variant="ghost"
                        >
                          {status === 'past' ? 'Past' 
                           : status === 'booked' ? 'Booked' 
                           : status === 'reserved' ? 'Reserved' 
                           : 'Available'}
                        </Button>
                        {discountPercent > 0 && (
                          <div className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold shadow-sm" style={{fontSize: '9px'}}>
                            -{discountPercent}%
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

export default FastAvailabilityGrid;