import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { formatDateForDatabase, getTodayString } from '@/utils/dateUtils';

// Optimized query for bookings with pagination
export const useBookings = (page = 1, limit = 50) => {
  return useQuery({
    queryKey: ['bookings', page, limit],
    queryFn: async () => {
      const startIndex = (page - 1) * limit;
      
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          courts(name, type),
          profiles!fk_bookings_user_profiles(id, full_name, email)
        `)
        .order('created_at', { ascending: false })
        .range(startIndex, startIndex + limit - 1);

      if (error) throw error;
      return data || [];
    },
    staleTime: 2 * 60 * 1000, // 2 minutes instead of 0 for better performance
    gcTime: 10 * 60 * 1000, // 10 minutes cache
    refetchOnWindowFocus: false, // Reduce unnecessary refetches
    refetchOnMount: false, // Don't refetch on every mount
    refetchInterval: 10 * 60 * 1000, // 10 minutes instead of 5 for less server load
    refetchIntervalInBackground: true
  });
};

// Optimized courts query with caching
export const useCourts = () => {
  return useQuery({
    queryKey: ['courts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('courts')
        .select('*')
        .eq('available', true)
        .order('id');

      if (error) throw error;
      return data || [];
    },
    staleTime: 2 * 60 * 60 * 1000, // Courts rarely change - 2 hours
    gcTime: 8 * 60 * 60 * 1000, // Keep in cache for 8 hours
    // Use cached data immediately while revalidating in background
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
};

// Admin courts hook that shows all courts (both available and unavailable)
export const useAdminCourts = () => {
  return useQuery({
    queryKey: ['admin-courts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('courts')
        .select('*')
        .order('id');

      if (error) throw error;
      return data || [];
    },
    staleTime: 2 * 60 * 60 * 1000, // Courts rarely change - 2 hours
    gcTime: 8 * 60 * 60 * 1000, // Keep in cache for 8 hours
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
};

// Optimized stats query
export const useAdminStats = () => {
  return useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      // Use efficient count queries instead of fetching all data
      const [bookingsCount, todayBookings, revenueData] = await Promise.all([
        supabase.from('bookings').select('id', { count: 'exact', head: true }),
        supabase.from('bookings').select('id', { count: 'exact', head: true })
          .eq('booking_date', getTodayString()),
        // Revenue query - include all bookings with payment confirmed OR customer bookings with amount > 0 OR completed open_play bookings
        supabase.from('bookings').select('total_amount').or('payment_confirmed.eq.true,and(status.in.(confirmed,completed),booking_type.eq.customer,total_amount.gt.0),and(status.eq.completed,booking_type.eq.open_play,total_amount.gt.0)')
      ]);

      const totalRevenue = revenueData.data?.reduce((sum, booking) => sum + (booking.total_amount || 0), 0) || 0;

      return {
        totalBookings: bookingsCount.count || 0,
        todayBookings: todayBookings.count || 0,
        totalRevenue,
        availableSlots: 24 * 4 // Simplified calculation
      };
    },
    staleTime: 60 * 1000, // Stats can be cached for 1 minute
    gcTime: 5 * 60 * 1000,
  });
};

// Optimized pricing rules query
export const usePricingRules = () => {
  return useQuery({
    queryKey: ['pricing-rules'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('court_pricing_rules')
        .select('*')
        .eq('active', true);

      if (error) throw error;
      return data || [];
    },
    staleTime: 4 * 60 * 60 * 1000, // Pricing rules rarely change - 4 hours
    gcTime: 12 * 60 * 60 * 1000, // Keep in cache for 12 hours
  });
};

// Ultra-fast availability query - timezone-safe
export const useAvailability = (selectedDate: Date) => {
  return useQuery({
    queryKey: ['availability', formatDateForDatabase(selectedDate)],
    queryFn: async () => {
      const dateString = formatDateForDatabase(selectedDate);
      
      // Enhanced query to include customer information for admin availability grid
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
    staleTime: 2 * 60 * 1000, // 2 minutes instead of 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes cache instead of 2
    refetchOnWindowFocus: false,
    refetchOnMount: false, // Don't refetch on every mount
    // Enable background refetch for fresh data without loading states
    refetchOnReconnect: 'always',
    refetchInterval: 2 * 60 * 1000, // 2 minutes background refresh
  });
};

// Hook to get next 4 upcoming bookings for today
export const useUpcomingBookings = () => {
  return useQuery({
    queryKey: ['upcoming-booking'],
    queryFn: async () => {
      const now = new Date();
      const todayDateString = formatDateForDatabase(now);
      const currentTime = now.toTimeString().split(' ')[0].substring(0, 5); // HH:MM format
      
      console.log('Fetching upcoming bookings for:', todayDateString, 'after:', currentTime);
      
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          id,
          court_id,
          court_ids,
          time_slot,
          time_slots,
          is_multi_slot_booking,
          booking_date,
          booking_group_id,
          booking_ref,
          status,
          special_notes,
          courts(name),
          profiles!fk_bookings_user_profiles(full_name, email)
        `)
        .eq('booking_date', todayDateString)
        .in('status', ['confirmed', 'pending', 'payment_submitted', 'maintenance']);

      if (error) {
        throw error;
      }

      // Fetch all courts for name mapping
      const { data: courtsData, error: courtsError } = await supabase
        .from('courts')
        .select('id, name');

      if (courtsError) {
        throw courtsError;
      }

      // Create court ID to name mapping
      const courtNameMap = new Map();
      (courtsData || []).forEach(court => {
        courtNameMap.set(court.id, court.name);
      });
      
      // Group multi-slot bookings and limit to 6 unique bookings
      const groupedBookings = new Map();
      const processedData = data || [];
      
      // First, collect all bookings by group
      const bookingGroups = new Map();
      processedData.forEach(booking => {
        const groupKey = booking.is_multi_slot_booking ? booking.booking_group_id : booking.id;
        
        if (!bookingGroups.has(groupKey)) {
          bookingGroups.set(groupKey, []);
        }
        bookingGroups.get(groupKey).push(booking);
      });
      
      // Then process each group to create consolidated booking display
      bookingGroups.forEach((bookings, groupKey) => {
        const firstBooking = bookings[0];
        let displayTime = firstBooking.time_slot;
        let courtInfo = firstBooking.courts?.name || `Court ${firstBooking.court_id}`;
        
        if (firstBooking.is_multi_slot_booking && firstBooking.time_slots?.length > 0) {
          const sortedTimeSlots = firstBooking.time_slots.sort();
          const startTime = sortedTimeSlots[0];
          const endTime = sortedTimeSlots[sortedTimeSlots.length - 1];
          // Calculate end time by adding 1 hour to the last slot
          const [endHour, endMinute] = endTime.split(':').map(Number);
          const finalEndTime = `${String(endHour + 1).padStart(2, '0')}:${String(endMinute).padStart(2, '0')}`;
          
          displayTime = `${startTime}–${finalEndTime}`;
          
          const duration = sortedTimeSlots.length; // Each slot is 1 hour
          
          if (firstBooking.court_ids && firstBooking.court_ids.length > 0) {
            // Get unique court names and join with &
            const uniqueCourtIds = [...new Set(firstBooking.court_ids)].sort((a: number, b: number) => a - b);
            console.log('Booking group:', groupKey, 'Original court_ids:', firstBooking.court_ids, 'Sorted unique court_ids:', uniqueCourtIds);
            
            if (uniqueCourtIds.length > 1) {
              // For multi-court bookings, duration is per court, not total
              const durationPerCourt = duration / uniqueCourtIds.length;
              const courtNames = uniqueCourtIds.map(id => courtNameMap.get(id) || `Court ${id}`).join(' & ');
              courtInfo = `${courtNames} (${durationPerCourt}h each)`;
            } else {
              const courtName = courtNameMap.get(uniqueCourtIds[0]) || `Court ${uniqueCourtIds[0]}`;
              courtInfo = `${courtName} (${duration}h)`;
            }
          } else {
            courtInfo = `${courtInfo} (${duration}h)`;
          }
        }
        
        groupedBookings.set(groupKey, {
          ...firstBooking,
          display_time: displayTime,
          court_display: courtInfo,
          earliest_time: firstBooking.is_multi_slot_booking && firstBooking.time_slots?.length > 0 
            ? firstBooking.time_slots.sort()[0] 
            : displayTime
        });
      });
      
      // Convert to array and filter future bookings
      const filterTime = now.toTimeString().split(' ')[0].substring(0, 5);
      const futureBookings = Array.from(groupedBookings.values())
        .filter(booking => {
          // For future time filtering, check the earliest time
          return booking.earliest_time && booking.earliest_time >= filterTime;
        })
        .sort((a, b) => a.earliest_time.localeCompare(b.earliest_time))
        .slice(0, 6);
      
      console.log('Processed bookings:', futureBookings.length, 'found');
      return futureBookings;
    },
    staleTime: 45 * 1000, // Increased to 45 seconds  
    gcTime: 3 * 60 * 1000, // 3 minutes cache
    refetchInterval: 3 * 60 * 1000, // Reduced frequency to 3 minutes
  });
};

// Hook to fetch ALL bookings for export purposes (no pagination)
export const useAllBookings = () => {
  return useQuery({
    queryKey: ['all-bookings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          courts(name, type),
          profiles!fk_bookings_user_profiles(id, full_name, email)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    },
    staleTime: 5 * 60 * 1000, // 5 minutes fresh data for exports
    gcTime: 10 * 60 * 1000, // 10 minutes cache
    enabled: false, // Only fetch when explicitly triggered
  });
};

// Hook to invalidate queries for real-time updates
export const useQueryInvalidation = () => {
  const queryClient = useQueryClient();

  const invalidateBookings = () => {
    queryClient.invalidateQueries({ queryKey: ['bookings'] });
    queryClient.invalidateQueries({ queryKey: ['all-bookings'] });
    queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    queryClient.invalidateQueries({ queryKey: ['availability'] });
    queryClient.invalidateQueries({ queryKey: ['upcoming-booking'] });
  };

  const invalidateCourts = () => {
    queryClient.invalidateQueries({ queryKey: ['courts'] });
    queryClient.invalidateQueries({ queryKey: ['admin-courts'] });
    queryClient.invalidateQueries({ queryKey: ['public-courts'] });
    queryClient.invalidateQueries({ queryKey: ['availability'] });
    queryClient.invalidateQueries({ queryKey: ['public-availability'] });
  };

  return {
    invalidateBookings,
    invalidateCourts,
  };
};