import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { formatDateForDatabase } from '@/utils/dateUtils';

// Optimized hook for public data - doesn't require authentication
export const usePublicCourts = () => {
  return useQuery({
    queryKey: ['public-courts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('courts')
        .select('id, name, type, features, price_per_hour, available')
        .eq('available', true)
        .order('id');

      if (error) throw error;
      return data || [];
    },
    staleTime: 6 * 60 * 60 * 1000, // 6 hours - aggressive caching for courts
    gcTime: 12 * 60 * 60 * 1000, // 12 hours in cache
    // Critical: fetch immediately without auth checks
    retry: 3,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });
};

// Lightweight availability check for public users
export const usePublicAvailability = (selectedDate: Date, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ['public-availability', formatDateForDatabase(selectedDate)],
    enabled: options?.enabled !== false,
    queryFn: async () => {
      const dateString = formatDateForDatabase(selectedDate);
      
      // Quick count check first to avoid unnecessary data fetching
      const { count, error: countError } = await supabase
        .from('bookings')
        .select('*', { count: 'exact', head: true })
        .eq('booking_date', dateString)
        .in('status', ['confirmed', 'pending', 'payment_submitted', 'maintenance']);

      if (countError) throw countError;
      
      // If no bookings exist for this date, return empty array immediately
      if (count === 0) {
        return [];
      }
      
      // Only fetch full data if bookings exist
      const { data, error } = await supabase
        .from('bookings')
        .select('court_id, time_slot, time_slots, court_ids, is_multi_slot_booking, status')
        .eq('booking_date', dateString)
        .in('status', ['confirmed', 'pending', 'payment_submitted', 'maintenance']);

      if (error) throw error;
      
      return data || [];
    },
    staleTime: 5 * 60 * 1000, // 5 minutes for future dates (longer cache)
    gcTime: 10 * 60 * 1000, // 10 minutes in cache for future dates
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false, // Don't refetch on reconnect for future dates
    retry: 1,
  });
};

// Fast pricing rules for public display
export const usePublicPricingRules = () => {
  return useQuery({
    queryKey: ['public-pricing-rules'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('court_pricing_rules')
        .select('court_id, start_time, end_time, price_per_hour, days_of_week')
        .eq('active', true);

      if (error) throw error;
      return data || [];
    },
    staleTime: 2 * 60 * 60 * 1000, // 2 hours - longer cache for pricing rules
    gcTime: 4 * 60 * 60 * 1000, // 4 hours
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });
};