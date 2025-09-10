import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { formatDateForDatabase } from '@/utils/dateUtils';

// Prefetch data for next and previous days
export const usePerformancePrefetch = (currentDate: Date) => {
  const queryClient = useQueryClient();

  useEffect(() => {
    const prefetchAdjacentDays = async () => {
      const nextDay = new Date(currentDate);
      nextDay.setDate(nextDay.getDate() + 1);
      
      const prevDay = new Date(currentDate);
      prevDay.setDate(prevDay.getDate() - 1);

      const dates = [nextDay, prevDay];

      // Prefetch availability data for adjacent days
      dates.forEach(date => {
        const dateString = formatDateForDatabase(date);
        
        queryClient.prefetchQuery({
          queryKey: ['availability', dateString],
          queryFn: async () => {
            const { data, error } = await supabase
              .from('bookings')
              .select(`
                *,
                profiles(full_name, email, phone)
              `)
              .eq('booking_date', dateString)
              .order('created_at', { ascending: false });

            if (error) throw error;
            return data || [];
          },
          staleTime: 5 * 60 * 1000, // 5 minutes
        });
      });
    };

    // Debounce prefetching to avoid excessive requests
    const timer = setTimeout(prefetchAdjacentDays, 1000);
    return () => clearTimeout(timer);
  }, [currentDate, queryClient]);
};

// Prefetch court and pricing data on app initialization
export const useCoreDataPrefetch = () => {
  const queryClient = useQueryClient();

  useEffect(() => {
    const prefetchCoreData = async () => {
      // Prefetch courts data
      queryClient.prefetchQuery({
        queryKey: ['courts'],
        queryFn: async () => {
          const { data, error } = await supabase
            .from('courts')
            .select('*')
            .eq('available', true)
            .order('name');

          if (error) throw error;
          return data || [];
        },
        staleTime: 30 * 60 * 1000, // 30 minutes
      });

      // Prefetch pricing rules
      queryClient.prefetchQuery({
        queryKey: ['pricing-rules'],
        queryFn: async () => {
          const { data, error } = await supabase
            .from('court_pricing_rules')
            .select('*')
            .eq('active', true)
            .order('created_at', { ascending: false });

          if (error) throw error;
          return data || [];
        },
        staleTime: 30 * 60 * 1000, // 30 minutes
      });
    };

    prefetchCoreData();
  }, [queryClient]);
};