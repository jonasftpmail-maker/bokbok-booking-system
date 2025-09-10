import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { formatDateForDatabase } from '@/utils/dateUtils';
import { useCallback, useMemo } from 'react';

// Enhanced admin data fetching with edge function optimization
export const useAdminAvailability = (selectedDate: Date) => {
  return useQuery({
    queryKey: ['admin-availability', formatDateForDatabase(selectedDate)],
    queryFn: async () => {
      const dateString = formatDateForDatabase(selectedDate);
      
      try {
        // Try optimized edge function first
        const { data: edgeData, error: edgeError } = await supabase.functions.invoke('get-court-data', {
          body: { date: dateString }
        });

        if (!edgeError && edgeData) {
          
          // Edge function now includes customer profile data
          return {
            courts: edgeData.courts || [],
            bookings: edgeData.availability || [],
            pricingRules: edgeData.pricingRules || [],
            meta: edgeData.meta
          };
        }
      } catch (error) {
        console.warn('Edge function failed, falling back to direct queries:', error);
      }

      // Fallback to direct database queries with enhanced admin data
      const [courtsResult, bookingsResult, pricingResult] = await Promise.allSettled([
        supabase.from('courts').select('*').eq('available', true),
        supabase
          .from('bookings')
          .select(`
            id,
            user_id,
            court_id, 
            time_slot, 
            time_slots, 
            court_ids, 
            is_multi_slot_booking, 
            status,
            booking_ref,
            booking_type,
            special_notes,
            profiles!fk_bookings_user_profiles(full_name, email)
          `)
          .eq('booking_date', dateString)
          .in('status', ['confirmed', 'pending', 'payment_submitted']),
        supabase
          .from('court_pricing_rules')
          .select('*')
          .eq('active', true)
      ]);

      return {
        courts: courtsResult.status === 'fulfilled' ? courtsResult.value.data || [] : [],
        bookings: bookingsResult.status === 'fulfilled' ? bookingsResult.value.data || [] : [],
        pricingRules: pricingResult.status === 'fulfilled' ? pricingResult.value.data || [] : [],
        meta: { source: 'fallback', fetchTime: Date.now() }
      };
    },
    staleTime: 2 * 60 * 1000, // 2 minutes - longer for admin data
    gcTime: 10 * 60 * 1000, // 10 minutes cache
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: 'always',
    // Background refetch every 3 minutes
    refetchInterval: 3 * 60 * 1000,
    refetchIntervalInBackground: true
  });
};

// Memoized slot status calculation hook
export const useSlotStatusCalculation = (bookings: any[], courts: any[]) => {
  return useCallback((courtId: number, timeSlot: string, selectedDate: Date) => {
    if (!bookings || courts.length === 0) {
      return { status: 'unavailable' };
    }

    // Check if this slot is in the past for today
    const today = new Date();
    const isToday = selectedDate.toDateString() === today.toDateString();
    if (isToday) {
      const [hours] = timeSlot.split(':').map(Number);
      const currentHour = today.getHours();
      const currentMinute = today.getMinutes();
      
      if (hours < currentHour || (hours === currentHour && currentMinute > 0)) {
        return { status: 'past' };
      }
    }

    // Check for bookings - optimized search
    for (const booking of bookings) {
      if (booking.is_multi_slot_booking && booking.court_ids && booking.time_slots) {
        // Handle multi-slot bookings
        for (let i = 0; i < booking.court_ids.length; i++) {
          const bookingCourtId = booking.court_ids[i];
          const bookingTimeSlot = booking.time_slots[i];
          if (bookingCourtId === courtId && bookingTimeSlot?.substring(0, 5) === timeSlot) {
            const customerName = booking.profiles?.full_name || booking.profiles?.email || 'Unknown';
            const isMaintenance = booking.booking_type === 'maintenance';
            
            
            return { 
              status: isMaintenance ? 'maintenance' : (booking.status === 'confirmed' ? 'booked' : 'reserved'),
              customerName: isMaintenance ? 'Maintenance' : customerName,
              bookingRef: booking.booking_ref,
              bookingId: booking.id,
              userId: booking.user_id,
              isMaintenance,
              notes: typeof booking.special_notes === 'string' ? booking.special_notes : null,
              bookingType: booking.booking_type,
              bookingStatus: booking.status
            };
          }
        }
      } else {
        // Handle single bookings
        if (booking.court_id === courtId && booking.time_slot?.substring(0, 5) === timeSlot) {
          const customerName = booking.profiles?.full_name || booking.profiles?.email || 'Unknown';
          const isMaintenance = booking.booking_type === 'maintenance';
          
          
          return { 
            status: isMaintenance ? 'maintenance' : (booking.status === 'confirmed' ? 'booked' : 'reserved'),
            customerName: isMaintenance ? 'Maintenance' : customerName,
            bookingRef: booking.booking_ref,
            bookingId: booking.id,
            userId: booking.user_id,
            isMaintenance,
            notes: typeof booking.special_notes === 'string' ? booking.special_notes : null,
            bookingType: booking.booking_type,
            bookingStatus: booking.status
          };
        }
      }
    }

    // Check if court is available
    const court = courts.find(c => c.id === courtId);
    return { status: court?.available ? 'available' : 'unavailable' };
  }, [bookings, courts]);
};

// Memoized color generation for booking badges
export const useBookingColors = () => {
  const colors = useMemo(() => [
    'bg-blue-500 text-white',
    'bg-purple-500 text-white', 
    'bg-pink-500 text-white',
    'bg-indigo-500 text-white',
    'bg-cyan-500 text-white',
    'bg-emerald-500 text-white',
    'bg-orange-500 text-white',
    'bg-red-500 text-white',
    'bg-teal-500 text-white',
    'bg-violet-500 text-white',
    'bg-rose-500 text-white',
    'bg-amber-500 text-white',
    'bg-lime-500 text-white',
    'bg-sky-500 text-white',
    'bg-fuchsia-500 text-white'
  ], []);

  return useCallback((bookingRef: string) => {
    // Create a simple hash from the booking reference
    let hash = 0;
    for (let i = 0; i < bookingRef.length; i++) {
      const char = bookingRef.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    
    // Use absolute value and modulo to get a consistent color index
    const colorIndex = Math.abs(hash) % colors.length;
    return colors[colorIndex];
  }, [colors]);
};

// Enhanced query invalidation for admin
export const useAdminQueryInvalidation = () => {
  const queryClient = useQueryClient();

  const invalidateAdminAvailability = useCallback((date?: Date) => {
    
    if (date) {
      const dateString = formatDateForDatabase(date);
      // Clear both the edge function cache and any fallback queries
      queryClient.removeQueries({ queryKey: ['admin-availability', dateString] });
      queryClient.removeQueries({ queryKey: ['availability', dateString] });
    } else {
      // Clear all availability-related queries
      queryClient.removeQueries({ queryKey: ['admin-availability'] });
      queryClient.removeQueries({ queryKey: ['availability'] });
    }
    
    // Force refetch by invalidating
    queryClient.invalidateQueries({ 
      queryKey: ['admin-availability'] 
    });
  }, [queryClient]);

  const invalidateAllAdminData = useCallback(() => {
    
    queryClient.removeQueries({ queryKey: ['admin-availability'] });
    queryClient.removeQueries({ queryKey: ['bookings'] });
    queryClient.removeQueries({ queryKey: ['courts'] });
    queryClient.removeQueries({ queryKey: ['availability'] });
    
    // Force refetch
    queryClient.invalidateQueries({ queryKey: ['admin-availability'] });
    queryClient.invalidateQueries({ queryKey: ['bookings'] });
    queryClient.invalidateQueries({ queryKey: ['courts'] });
  }, [queryClient]);

  return {
    invalidateAdminAvailability,
    invalidateAllAdminData
  };
};