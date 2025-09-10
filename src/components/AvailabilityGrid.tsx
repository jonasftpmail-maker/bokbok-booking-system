import { useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Home, Sun } from 'lucide-react';
import { usePricingRules } from '@/hooks/useOptimizedQueries';
import { isTimeSlotInPast } from '@/utils/dateUtils';

interface AvailabilityGridProps {
  selectedDate: Date;
  selectedSlots: Array<{courtId: number, date: Date, timeSlot: string}>;
  onSlotClick: (courtId: number, date: Date, timeSlot: string) => void;
  openingTime?: number;
  closingTime?: number;
  preloadedData?: {
    courts: any[];
    bookings: any[];
  };
}

const AvailabilityGrid = ({ 
  selectedDate, 
  selectedSlots, 
  onSlotClick,
  openingTime = 7,
  closingTime = 22,
  preloadedData
}: AvailabilityGridProps) => {
  // Use the optimized query hook for pricing rules
  const { data: pricingRules = [] } = usePricingRules();

  // Extract courts and bookings from preloaded data
  const courts = preloadedData?.courts || [];
  const bookedSlots = useMemo(() => {
    if (!preloadedData?.bookings) return [];
    
    // Expand multi-slot bookings to individual slot records for compatibility
    const expandedBookings: any[] = [];
    preloadedData.bookings.forEach(booking => {
      if (booking.court_ids && booking.time_slots && Array.isArray(booking.court_ids) && Array.isArray(booking.time_slots)) {
        // Multi-slot booking - expand to individual slots
        booking.court_ids.forEach((courtId: number, index: number) => {
          const timeSlot = booking.time_slots[index];
          if (timeSlot && courtId) {
            expandedBookings.push({
              court_id: courtId,
              time_slot: timeSlot,
              status: booking.status,
              booking_type: booking.booking_type,
              external_booking_provider: booking.external_booking_provider,
              player_count: booking.player_count,
              player_count_actual: booking.player_count_actual
            });
          }
        });
      } else if (booking.court_id && booking.time_slot) {
        // Single slot booking (legacy format)
        expandedBookings.push(booking);
      }
    });
    
    
    return expandedBookings;
  }, [preloadedData?.bookings]);

  // Generate time slots using useMemo for better performance
  const timeSlots = useMemo(() => {
    const slots = [];
    for (let hour = openingTime; hour <= closingTime; hour++) {
      slots.push(`${hour.toString().padStart(2, '0')}:00`);
    }
    return slots;
  }, [openingTime, closingTime]);

  // Calculate discounted slots using useMemo for better performance
  const discountedSlots = useMemo(() => {
    if (!courts.length || !pricingRules.length) return {};
    
    const targetDay = selectedDate.getDay() === 0 ? 7 : selectedDate.getDay();
    const discountMap: {[key: string]: number} = {};
    
    // Filter pricing rules for the current day first
    const dayRules = pricingRules.filter(rule => 
      rule.days_of_week?.includes(targetDay)
    );
    
    
    for (const court of courts) {
      for (const timeSlot of timeSlots) {
        // Find applicable pricing rule for this court and time slot
        const applicableRule = dayRules.find(rule => 
          rule.court_id === court.id &&
          timeSlot >= rule.start_time.substring(0, 5) &&
          timeSlot < rule.end_time.substring(0, 5)
        );
        
        
        
        if (applicableRule && applicableRule.price_per_hour < court.price_per_hour) {
          // Calculate the original discount percentage that the pricing rule was intended to provide
          // We need to determine what percentage discount the rule represents
          // For now, we'll calculate based on the assumption that pricing rules represent a fixed discount
          const discountPercent = Math.round(((court.price_per_hour - applicableRule.price_per_hour) / court.price_per_hour) * 100);
          
          discountMap[`${court.id}-${timeSlot}`] = discountPercent;
        }
      }
    }
    
    
    return discountMap;
  }, [courts, pricingRules, selectedDate, timeSlots]);

  // Memoized slot checking functions for better performance
  const isSlotBooked = useCallback((courtId: number, timeSlot: string) => {
    return bookedSlots.some(booking => 
      booking.court_id === courtId && 
      booking.time_slot.substring(0, 5) === timeSlot &&
      booking.status === 'confirmed'
    );
  }, [bookedSlots]);

  const isSlotReserved = useCallback((courtId: number, timeSlot: string) => {
    return bookedSlots.some(booking => 
      booking.court_id === courtId && 
      booking.time_slot.substring(0, 5) === timeSlot &&
      (booking.status === 'pending' || booking.status === 'payment_submitted')
    );
  }, [bookedSlots]);

  const isSlotMaintenance = useCallback((courtId: number, timeSlot: string) => {
    return bookedSlots.some(booking => 
      booking.court_id === courtId && 
      booking.time_slot.substring(0, 5) === timeSlot &&
      booking.booking_type === 'maintenance'
    );
  }, [bookedSlots]);

  const isSlotSelected = useCallback((courtId: number, timeSlot: string) => {
    return selectedSlots.some(slot => 
      slot.courtId === courtId && 
      slot.date.toDateString() === selectedDate.toDateString() && 
      slot.timeSlot === timeSlot
    );
  }, [selectedSlots, selectedDate]);

  const isSlotInPast = useCallback((timeSlot: string) => {
    return isTimeSlotInPast(timeSlot, selectedDate);
  }, [selectedDate]);

  // Check if this slot has any booking (for any type)
  const hasAnyBooking = useCallback((courtId: number, timeSlot: string) => {
    return bookedSlots.some(booking => 
      booking.court_id === courtId && 
      booking.time_slot.substring(0, 5) === timeSlot
    );
  }, [bookedSlots]);

  const getCourtIcon = (courtId: number) => {
    return courtId <= 2 ? Home : Sun;
  };

  // Show loading if no data is available
  if (!courts.length) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-green-500 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading availability...</p>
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
                const isBooked = isSlotBooked(court.id, timeSlot);
                const isReserved = isSlotReserved(court.id, timeSlot);
                const isMaintenance = isSlotMaintenance(court.id, timeSlot);
                const isSelected = isSlotSelected(court.id, timeSlot);
                const isPast = isSlotInPast(timeSlot);
                const isDisabled = isBooked || isReserved || isMaintenance || isPast;
                const discountPercent = discountedSlots[`${court.id}-${timeSlot}`];
                const isDiscounted = !!discountPercent;
                
                return (
                  <div key={`${court.id}-${timeSlot}`} className="relative">
                    <Button
                      onClick={() => !isDisabled && onSlotClick(court.id, selectedDate, timeSlot)}
                      disabled={isDisabled}
                      className={`
                        w-full h-12 text-sm font-medium transition-all duration-200 rounded-md
                        ${isPast
                          ? 'bg-gray-100 text-gray-500 cursor-not-allowed border border-gray-200 hover:bg-gray-100'
                          : isBooked 
                            ? 'bg-red-100 text-red-700 cursor-not-allowed border border-red-200 hover:bg-red-100'
                            : isReserved
                              ? 'bg-yellow-500 text-white cursor-not-allowed border border-yellow-500 hover:bg-yellow-500'
                              : isMaintenance
                                ? 'bg-orange-100 text-orange-700 cursor-not-allowed border border-orange-200 hover:bg-orange-100'
                                : isSelected
                                  ? 'bg-blue-600 text-white hover:bg-blue-700 border border-blue-600'
                                  : isDiscounted
                                    ? 'bg-emerald-500 text-white hover:bg-emerald-600 border border-emerald-500'
                                    : 'bg-green-500 text-white hover:bg-green-600 border border-green-500'
                        }
                      `}
                      variant="ghost"
                    >
                      {isPast ? 'Past' : isBooked ? 'Booked' : isReserved ? 'Reserved' : isMaintenance ? 'Maintenance' : isSelected ? 'Selected' : 'Available'}
                    </Button>
                    {isDiscounted && !isDisabled && (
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
            {timeSlots.map((timeSlot) => {
              return (
                <div 
                  key={timeSlot} 
                  className="grid gap-0 border-b border-gray-200 last:border-b-0"
                  style={{ gridTemplateColumns: `45px repeat(${courts.length}, minmax(60px, 1fr))` }}
                >
                  <div className="flex items-center justify-center font-medium text-gray-700 bg-gray-50 py-1 text-xs border-r border-gray-200">
                    {timeSlot}
                  </div>
                  {courts.map((court) => {
                    const isBooked = isSlotBooked(court.id, timeSlot);
                    const isReserved = isSlotReserved(court.id, timeSlot);
                    const isMaintenance = isSlotMaintenance(court.id, timeSlot);
                    const isSelected = isSlotSelected(court.id, timeSlot);
                    const isPast = isSlotInPast(timeSlot);
                    const isDisabled = isBooked || isReserved || isMaintenance || isPast;
                    const discountPercent = discountedSlots[`${court.id}-${timeSlot}`];
                    const isDiscounted = !!discountPercent;
                    
                    return (
                      <div key={`${court.id}-${timeSlot}`} className="p-0.5 border-r border-gray-200 last:border-r-0 relative">
                        <Button
                          onClick={() => !isDisabled && onSlotClick(court.id, selectedDate, timeSlot)}
                          disabled={isDisabled}
                          className={`
                            w-full h-6 text-xs font-medium transition-all duration-200 rounded px-1
                            ${isPast
                              ? 'bg-gray-100 text-gray-500 cursor-not-allowed hover:bg-gray-100'
                              : isBooked 
                                ? 'bg-red-100 text-red-700 cursor-not-allowed hover:bg-red-100'
                                : isReserved
                                  ? 'bg-yellow-500 text-white cursor-not-allowed hover:bg-yellow-500'
                                  : isMaintenance
                                    ? 'bg-orange-100 text-orange-700 cursor-not-allowed hover:bg-orange-100'
                                    : isSelected
                                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                                       : isDiscounted
                                         ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                                        : 'bg-green-500 text-white hover:bg-green-600'
                            }
                          `}
                          variant="ghost"
                        >
                          {isPast ? 'Past' : isBooked ? 'Booked' : isReserved ? 'Reserved' : isMaintenance ? 'Maintenance' : 'Available'}
                        </Button>
                        {isDiscounted && !isDisabled && (
                          <div className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold shadow-sm" style={{fontSize: '9px'}}>
                            -{discountPercent}%
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};

export default AvailabilityGrid;