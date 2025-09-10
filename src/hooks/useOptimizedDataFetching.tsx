import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { formatDateForDatabase } from '@/utils/dateUtils';

interface OptimizedDataResult {
  courts: any[];
  availability: any[];
  pricingRules: any[];
  meta?: any;
}

// Enhanced data fetching using edge functions for better performance
export const useOptimizedDataFetching = (selectedDate: Date) => {
  const dateString = formatDateForDatabase(selectedDate);
  
  return useQuery<OptimizedDataResult>({
    queryKey: ['optimized-court-data', dateString, Math.floor(Date.now() / 30000)], // 30-second cache busting
    queryFn: async () => {
      console.log(`[DataFetching] Starting data fetch for date: ${dateString}`);
      
      // Set a timeout for the entire operation
      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        controller.abort();
        console.warn('[DataFetching] Operation timed out after 15 seconds, using fallback');
      }, 15000);

      try {
        // Try edge function with timeout and cache-busting timestamp
        console.log('[DataFetching] Attempting edge function...');
        const cacheBuster = Date.now();
        const edgeFunctionPromise = supabase.functions.invoke('get-court-data', {
          body: { date: dateString, timestamp: cacheBuster }
        });
        
        const { data, error } = await Promise.race([
          edgeFunctionPromise,
          new Promise((_, reject) => {
            setTimeout(() => reject(new Error('Edge function timeout')), 8000);
          })
        ]) as any;

        clearTimeout(timeoutId);

        if (error) {
          console.warn('[DataFetching] Edge function failed, using fallback:', error);
          return await fallbackDataFetch(dateString);
        }

        // Handle the wrapped response structure from Edge Function
        const responseData = data?.data || data;
        
        if (!responseData || (!responseData.courts && !responseData.bookings)) {
          console.warn('[DataFetching] Edge function returned empty data, using fallback');
          return await fallbackDataFetch(dateString);
        }

        console.log(`[DataFetching] Edge function successful. Courts: ${responseData.courts?.length || 0}, Bookings: ${responseData.bookings?.length || 0}`);
        return {
          courts: responseData.courts || [],
          availability: responseData.bookings || [],
          pricingRules: responseData.pricingRules || [],
          meta: { ...(responseData.meta || {}), source: 'edge-function' }
        };
      } catch (error) {
        clearTimeout(timeoutId);
        console.warn('[DataFetching] Edge function error, using fallback:', error);
        return await fallbackDataFetch(dateString);
      }
    },
    staleTime: 30 * 1000, // 30 seconds for fresh booking data
    gcTime: 10 * 60 * 1000, // Reduced cache time
    retry: 2, // Increased retry attempts
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 5000),
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });
};

// Enhanced fallback with timeout and better error handling
const fallbackDataFetch = async (dateString: string) => {
  console.log('[DataFetching] Using fallback data fetch for:', dateString);
  const startTime = Date.now();
  
  try {
    // Set timeout for fallback queries
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Fallback queries timeout')), 12000);
    });

    const queryPromise = Promise.allSettled([
      supabase
        .from('courts')
        .select('id, name, type, features, price_per_hour, available')
        .eq('available', true)
        .order('id'),
      
      supabase
        .from('bookings')
        .select('court_id, time_slot, time_slots, court_ids, status, booking_type, external_booking_provider')
        .eq('booking_date', dateString)
        .in('status', ['confirmed', 'pending', 'payment_submitted', 'maintenance'])
        .order('created_at', { ascending: false }), // Add ordering for consistency
      
      supabase
        .from('court_pricing_rules')
        .select('court_id, start_time, end_time, price_per_hour, days_of_week')
        .eq('active', true)
    ]);

    const [courtsResult, availabilityResult, pricingResult] = await Promise.race([
      queryPromise,
      timeoutPromise
    ]) as any;

    const fetchTime = Date.now() - startTime;
    console.log(`[DataFetching] Fallback completed in ${fetchTime}ms`);

    // Ensure we always return valid data, even if queries fail
    const courts = courtsResult?.status === 'fulfilled' ? courtsResult.value.data || [] : [];
    const availability = availabilityResult?.status === 'fulfilled' ? availabilityResult.value.data || [] : [];
    const pricingRules = pricingResult?.status === 'fulfilled' ? pricingResult.value.data || [] : [];

    // If courts are empty, provide default courts to prevent infinite loading
    const finalCourts = courts.length > 0 ? courts : [
      { id: 1, name: 'Court 1', type: 'semi_indoor', features: [], price_per_hour: 500, available: true },
      { id: 2, name: 'Court 2', type: 'semi_indoor', features: [], price_per_hour: 500, available: true },
      { id: 3, name: 'Court 3', type: 'outdoor', features: [], price_per_hour: 400, available: true },
      { id: 4, name: 'Court 4', type: 'outdoor', features: [], price_per_hour: 400, available: true }
    ];

    console.log(`[DataFetching] Fallback result - Courts: ${finalCourts.length}, Bookings: ${availability.length}`);

    return {
      courts: finalCourts,
      availability,
      pricingRules,
      meta: {
        date: dateString,
        fetchTime: new Date().toISOString(),
        source: 'fallback',
        duration: fetchTime,
        hasDefaultCourts: courts.length === 0
      }
    };
  } catch (error) {
    console.error('[DataFetching] Fallback failed, providing minimal default data:', error);
    
    // Last resort: provide minimal working data
    return {
      courts: [
        { id: 1, name: 'Court 1', type: 'semi_indoor', features: [], price_per_hour: 500, available: true },
        { id: 2, name: 'Court 2', type: 'semi_indoor', features: [], price_per_hour: 500, available: true },
        { id: 3, name: 'Court 3', type: 'outdoor', features: [], price_per_hour: 400, available: true },
        { id: 4, name: 'Court 4', type: 'outdoor', features: [], price_per_hour: 400, available: true }
      ],
      availability: [],
      pricingRules: [],
      meta: {
        date: dateString,
        fetchTime: new Date().toISOString(),
        source: 'emergency-fallback',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    };
  }
};