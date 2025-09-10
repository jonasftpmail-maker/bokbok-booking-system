import { memo, useMemo, useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Home, Sun } from 'lucide-react';
import { useVirtualization } from '@/hooks/useVirtualization';
import { useTimeSlotOptimization, useBookingStatusOptimization } from '@/hooks/usePerformanceOptimization';
import { isTimeSlotInPast, getThailandToday, getMaxBookingDateSync } from '@/utils/dateUtils';
import { supabase } from '@/integrations/supabase/client';

interface VirtualizedAvailabilityGridProps {
  selectedDate: Date;
  selectedSlots: Array<{courtId: number, date: Date, timeSlot: string}>;
  onSlotClick: (courtId: number, date: Date, timeSlot: string) => void;
  courts: any[];
  bookings: any[];
  pricingRules: any[];
  openingTime?: number;
  closingTime?: number;
}

const VirtualizedAvailabilityGrid = memo(({ 
  selectedDate, 
  selectedSlots, 
  onSlotClick,
  courts = [],
  bookings = [],
  pricingRules = [],
  openingTime = 7,
  closingTime = 22
}: VirtualizedAvailabilityGridProps) => {
  // Fix timezone issue - use local date string instead of ISO string
  const localDateString = selectedDate.getFullYear() + '-' + 
    String(selectedDate.getMonth() + 1).padStart(2, '0') + '-' + 
    String(selectedDate.getDate()).padStart(2, '0');

  console.log('🎯 VirtualizedAvailabilityGrid STARTED', {
    selectedDate: selectedDate.toISOString().split('T')[0],
    selectedDateRaw: selectedDate,
    selectedDateLocal: selectedDate.toLocaleDateString(),
    localDateString: localDateString,
    courtsCount: courts.length,
    bookingsCount: bookings.length,
    bookings: bookings.map(b => ({
      ref: b.booking_ref,
      court: b.court_id,
      date: b.booking_date,
      time: b.time_slot,
      status: b.status
    }))
  });

  // Debug specific date and court
  if (localDateString === '2025-09-04') {
    console.log('🔥 Sept 4th 2025 Debug - All bookings:', bookings);
    console.log('🔥 Court 1 bookings on Sept 4th:', bookings.filter(b => 
      b.booking_date === '2025-09-04' && b.court_id === 1
    ));
    console.log('🔥 All Court 1 bookings regardless of date:', bookings.filter(b => b.court_id === 1));
  }
  const { timeSlots } = useTimeSlotOptimization(openingTime, closingTime);
  const [maxBookingDate, setMaxBookingDate] = useState<Date>(getMaxBookingDateSync());

  // Fetch the configurable booking advance limit
  useEffect(() => {
    const fetchMaxDate = async () => {
      try {
        const { data, error } = await supabase
          .from('system_settings')
          .select('setting_value')
          .eq('setting_key', 'booking_advance_limit_days')
          .single();

        if (!error && data) {
          const advanceDays = parseInt(data.setting_value) || 28;
          setMaxBookingDate(getMaxBookingDateSync(advanceDays));
        }
      } catch (error) {
        console.warn('Failed to fetch booking advance limit, using default');
      }
    };

    fetchMaxDate();
  }, []);
  const { processBookings, getSlotKey } = useBookingStatusOptimization();
  
  // Process bookings once for performance - store full booking objects
  const processedBookings = useMemo(() => {
    const bookingMap = new Map();
    
    bookings.forEach(booking => {
      if (booking.court_ids && booking.time_slots && Array.isArray(booking.court_ids) && Array.isArray(booking.time_slots)) {
        // Multi-slot booking - expand each court_id/time_slot combination
        booking.court_ids.forEach((courtId: number, index: number) => {
          const timeSlot = booking.time_slots[index];
          if (courtId && timeSlot) {
            const slotKey = getSlotKey(courtId, timeSlot);
            bookingMap.set(slotKey, booking);
            
            // Debug reclub bookings
            if (booking.is_reclub_booking) {
              console.log('🚀 Multi-slot Reclub booking processed:', {
                bookingId: booking.id,
                courtId,
                timeSlot,
                slotKey,
                booking_type: booking.booking_type,
                is_reclub_booking: booking.is_reclub_booking
              });
            }
          }
        });
      } else if (booking.court_id && booking.time_slot) {
        // Single slot booking (legacy format)
        const originalTimeSlot = booking.time_slot;
        const normalizedTimeSlot = booking.time_slot.substring(0, 5);
        const slotKey = getSlotKey(booking.court_id, normalizedTimeSlot);
        bookingMap.set(slotKey, booking);
        
        // Debug reclub bookings - especially legacy format
        if (booking.is_reclub_booking) {
          console.log('🎯 Legacy Reclub booking processed:', {
            bookingId: booking.id,
            court_id: booking.court_id,
            originalTimeSlot,
            normalizedTimeSlot,
            slotKey,
            booking_type: booking.booking_type,
            is_reclub_booking: booking.is_reclub_booking
          });
        }
      }
    });
    
    console.log('🎯 VirtualizedGrid processedBookings:', {
      originalBookings: bookings.length,
      processedSlots: bookingMap.size,
      bookingMap: Array.from(bookingMap.entries()).map(([key, booking]) => ({ 
        key, 
        status: booking.status, 
        booking_type: booking.booking_type, 
        is_reclub_booking: booking.is_reclub_booking 
      }))
    });
    
    return bookingMap;
  }, [bookings, getSlotKey]);

  // Optimized discount calculation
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

  // Fast slot status calculation
  const getSlotStatus = useCallback((courtId: number, timeSlot: string) => {
    if (isTimeSlotInPast(timeSlot, selectedDate)) return 'past';
    
    // Check if the selected date is beyond the booking advance limit
    if (selectedDate > maxBookingDate) return 'past';

    const slotKey = getSlotKey(courtId, timeSlot);
    const booking = processedBookings.get(slotKey);
    
    if (booking?.status === 'confirmed') return 'booked';
    if (booking?.status === 'pending' || booking?.status === 'payment_submitted') return 'reserved';
    if (booking?.status === 'maintenance') return 'maintenance';

    if (selectedSlots.some(slot => 
      slot.courtId === courtId && 
      slot.date.toDateString() === selectedDate.toDateString() && 
      slot.timeSlot === timeSlot
    )) return 'selected';

    if (getDiscountPercent(courtId, timeSlot) > 0) return 'discounted';
    
    return 'available';
  }, [processedBookings, selectedSlots, selectedDate, getDiscountPercent, getSlotKey, maxBookingDate]);

  // Helper function to get booking details for a slot
  const getSlotBooking = useCallback((courtId: number, timeSlot: string) => {
    const slotKey = getSlotKey(courtId, timeSlot);
    return processedBookings.get(slotKey);
  }, [processedBookings, getSlotKey]);

  // Show all time slots without virtualization for better UX
  const containerHeight = 'auto'; // Remove height constraint
  const visibleTimeSlots = timeSlots; // Show all slots
  const totalHeight = 'auto';
  const offsetY = 0;
  
  const getCourtIcon = (courtId: number) => {
    return courtId <= 2 ? Home : Sun;
  };

  if (courts.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-green-500 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading courts...</p>
        <div className="mt-4 text-xs text-gray-500">
          <button 
            onClick={() => window.location.reload()} 
            className="text-blue-600 hover:underline"
          >
            Reload page if this takes too long
          </button>
        </div>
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

      {/* Desktop Virtual Grid */}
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

        {/* Grid Body - Show all slots without scrolling */}
        <div className="bg-white border border-gray-200 rounded-b-lg">
          <div>
            <div>
              {visibleTimeSlots.map((timeSlot, index) => (
                <div 
                  key={timeSlot} 
                  className="grid gap-2 p-2 border-b border-gray-100"
                  style={{ gridTemplateColumns: `120px repeat(${courts.length}, 1fr)` }}
                >
                  <div className="flex items-center justify-center font-medium text-gray-700 bg-gray-50 rounded px-2">
                    {timeSlot}
                  </div>
                  {courts.map((court) => {
                    const status = getSlotStatus(court.id, timeSlot);
                    const discountPercent = status === 'discounted' ? getDiscountPercent(court.id, timeSlot) : 0;
                    const isDisabled = ['past', 'booked', 'reserved', 'maintenance'].includes(status);
                    const booking = getSlotBooking(court.id, timeSlot);
                    const isReclubOpenPlay = booking?.booking_type === 'open_play' && booking?.is_reclub_booking === true;
                    
                    // Debug reclub icon display logic - desktop
                    if (booking) {
                      console.log('🎪 Desktop booking check:', {
                        courtId: court.id,
                        timeSlot,
                        bookingId: booking.id,
                        booking_type: booking.booking_type,
                        is_reclub_booking: booking.is_reclub_booking,
                        isReclubOpenPlay,
                        status: booking.status
                      });
                    }
                    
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
                                  : status === 'maintenance'
                                    ? 'bg-orange-100 text-orange-700 cursor-not-allowed border border-orange-200'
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
                           : status === 'maintenance' ? 'Maintenance'
                           : status === 'selected' ? 'Selected' 
                           : 'Available'}
                        </Button>
                        
                        {discountPercent > 0 && (
                          <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center font-bold shadow-sm">
                            -{discountPercent}%
                          </div>
                        )}
                        
                        {isReclubOpenPlay && (
                          <div className="absolute -top-1 -left-1 w-6 h-6 rounded-full overflow-hidden shadow-sm border-2 border-white">
                            <img 
                              src="/reclub-logo.png" 
                              alt="Reclub Open Play"
                              className="w-full h-full object-cover"
                              title="Reclub Open Play Session Available"
                            />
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

      {/* Mobile optimized view (non-virtualized for better touch experience) */}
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
            <div className="bg-white border-l border-r border-gray-200 max-h-96 overflow-y-auto">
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
                    const isDisabled = ['past', 'booked', 'reserved', 'maintenance'].includes(status);
                    const booking = getSlotBooking(court.id, timeSlot);
                    const isReclubOpenPlay = booking?.booking_type === 'open_play' && booking?.is_reclub_booking === true;
                    
                    // Debug reclub icon display logic - mobile
                    if (booking) {
                      console.log('📱 Mobile booking check:', {
                        courtId: court.id,
                        timeSlot,
                        bookingId: booking.id,
                        booking_type: booking.booking_type,
                        is_reclub_booking: booking.is_reclub_booking,
                        isReclubOpenPlay,
                        status: booking.status
                      });
                    }
                    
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
                                  : status === 'maintenance'
                                    ? 'bg-orange-100 text-orange-700 cursor-not-allowed'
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
                           : status === 'maintenance' ? 'Maintenance'
                           : 'Available'}
                        </Button>
                        
                        {discountPercent > 0 && (
                          <div className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold shadow-sm" style={{fontSize: '9px'}}>
                            -{discountPercent}%
                          </div>
                        )}
                        
                        {isReclubOpenPlay && (
                          <div className="absolute -top-0.5 -left-0.5 w-4 h-4 rounded-full overflow-hidden shadow-sm border border-white">
                            <img 
                              src="/reclub-logo.png" 
                              alt="Reclub Open Play"
                              className="w-full h-full object-cover"
                              title="Reclub Open Play Session Available"
                            />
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

export default VirtualizedAvailabilityGrid;