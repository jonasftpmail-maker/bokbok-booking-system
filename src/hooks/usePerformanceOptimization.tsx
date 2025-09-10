import { useMemo, useCallback } from 'react';
import { formatDateForDatabase, getThailandToday } from '@/utils/dateUtils';

// Performance-optimized date management hook
export const useDateOptimization = () => {
  const today = useMemo(() => getThailandToday(), []);
  const todayString = useMemo(() => formatDateForDatabase(today), [today]);
  
  const createDateKey = useCallback((date: Date) => {
    return formatDateForDatabase(date);
  }, []);
  
  const isDateToday = useCallback((date: Date) => {
    return formatDateForDatabase(date) === todayString;
  }, [todayString]);
  
  return {
    today,
    todayString,
    createDateKey,
    isDateToday
  };
};

// Optimized time slot management
export const useTimeSlotOptimization = (openingTime = 7, closingTime = 22) => {
  const timeSlots = useMemo(() => {
    const slots = [];
    for (let hour = openingTime; hour <= closingTime; hour++) {
      slots.push(`${hour.toString().padStart(2, '0')}:00`);
    }
    return slots;
  }, [openingTime, closingTime]);
  
  const formatTimeRange = useCallback((startTime: string) => {
    const endHour = parseInt(startTime.split(':')[0]) + 1;
    const endTime = `${endHour.toString().padStart(2, '0')}:00`;
    return `${startTime}–${endTime}`;
  }, []);
  
  return {
    timeSlots,
    formatTimeRange
  };
};

// Optimized booking status calculation
export const useBookingStatusOptimization = () => {
  const getSlotKey = useCallback((courtId: number, timeSlot: string) => {
    return `${courtId}-${timeSlot.substring(0, 5)}`;
  }, []);
  
  const processBookings = useCallback((bookings: any[]) => {
    const processed = new Map<string, string>();
    
    bookings.forEach(booking => {
      if (booking.is_multi_slot_booking && booking.court_ids && booking.time_slots) {
        booking.court_ids.forEach((courtId: number, index: number) => {
          const timeSlot = booking.time_slots[index];
          if (timeSlot) {
            processed.set(getSlotKey(courtId, timeSlot), booking.status);
          }
        });
      } else if (booking.court_id && booking.time_slot) {
        processed.set(getSlotKey(booking.court_id, booking.time_slot), booking.status);
      }
    });
    
    return processed;
  }, [getSlotKey]);
  
  return {
    getSlotKey,
    processBookings
  };
};