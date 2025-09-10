import { useQueries } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { formatDateForDatabase } from '@/utils/dateUtils';
import { useOptimizedDataFetching } from './useOptimizedDataFetching';

// Enhanced parallel data fetching with edge function optimization
export const useParallelDataFetching = (selectedDate: Date) => {
  // Try optimized edge function first, with fallback to parallel queries
  const optimizedQuery = useOptimizedDataFetching(selectedDate);
  
  return {
    courts: optimizedQuery.data?.courts || [],
    availability: optimizedQuery.data?.availability || [],
    pricingRules: optimizedQuery.data?.pricingRules || [],
    isLoading: optimizedQuery.isLoading,
    isError: optimizedQuery.isError,
    errors: optimizedQuery.error ? [optimizedQuery.error] : [],
    meta: optimizedQuery.data?.meta,
  };
};

// Prefetch next day's data in background
export const usePrefetchNextDay = (currentDate: Date) => {
  const nextDay = new Date(currentDate);
  nextDay.setDate(nextDay.getDate() + 1);
  
  return useParallelDataFetching(nextDay);
};