import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { formatDateForDatabase } from '@/utils/dateUtils';
import { supabase } from '@/integrations/supabase/client';

export const useBackgroundPrefetch = (currentDate: Date) => {
  const queryClient = useQueryClient();

  useEffect(() => {
    const prefetchAdjacentDays = async () => {
      try {
        // Calculate adjacent dates
        const nextDay = new Date(currentDate);
        nextDay.setDate(currentDate.getDate() + 1);
        
        const prevDay = new Date(currentDate);
        prevDay.setDate(currentDate.getDate() - 1);

        // Prefetch next day's availability
        queryClient.prefetchQuery({
          queryKey: ['availability', formatDateForDatabase(nextDay)],
          queryFn: async () => {
            const dateString = formatDateForDatabase(nextDay);
            
            const { data: bookingsData, error } = await supabase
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
                payment_confirmed,
                player_count,
                player_count_actual,
                profiles!fk_bookings_user_profiles(full_name, email)
              `)
              .eq('booking_date', dateString)
              .in('status', ['confirmed', 'pending', 'payment_submitted', 'completed', 'maintenance']);

            if (error) throw error;

            return {
              bookings: bookingsData || []
            };
          },
          staleTime: 5 * 60 * 1000, // 5 minutes for prefetched data
        });

        // Prefetch previous day's availability (lower priority)
        setTimeout(() => {
          queryClient.prefetchQuery({
            queryKey: ['availability', formatDateForDatabase(prevDay)],
            queryFn: async () => {
              const dateString = formatDateForDatabase(prevDay);
              
              const { data: bookingsData, error } = await supabase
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
                  payment_confirmed,
                  player_count,
                  player_count_actual,
                  profiles!fk_bookings_user_profiles(full_name, email)
                `)
                .eq('booking_date', dateString)
                .in('status', ['confirmed', 'pending', 'payment_submitted', 'completed', 'maintenance']);

              if (error) throw error;

              return {
                bookings: bookingsData || []
              };
            },
            staleTime: 5 * 60 * 1000,
          });
        }, 2000); // 2 second delay for lower priority

      } catch (error) {
        console.log('Background prefetch failed:', error);
        // Fail silently - prefetching is optional
      }
    };

    // Start prefetching after component is stable
    const timer = setTimeout(prefetchAdjacentDays, 1000);
    return () => clearTimeout(timer);
  }, [currentDate, queryClient]);
};