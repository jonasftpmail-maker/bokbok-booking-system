import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { formatDateForDatabase, getTodayString } from '@/utils/dateUtils';

// Ultra-fast parallel data fetching for admin dashboard initial load
export const useAdminDashboardData = () => {
  return useQuery({
    queryKey: ['admin-dashboard-initial'],
    queryFn: async () => {
      // Fetch all critical data in parallel for fastest initial load
      const [
        statsData,
        upcomingData,
        courtsData,
        recentBookingsData
      ] = await Promise.all([
        // Stats data
        Promise.all([
          supabase.from('bookings').select('id', { count: 'exact', head: true }),
          supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('booking_date', getTodayString()),
          supabase.from('bookings').select('total_amount, refund_amount').or('payment_confirmed.eq.true,and(status.in.(confirmed,completed),booking_type.eq.customer,total_amount.gt.0),and(status.eq.completed,booking_type.eq.open_play,total_amount.gt.0)'),
          supabase.from('bookings').select('total_amount, refund_amount').eq('booking_date', getTodayString()).or('payment_confirmed.eq.true,and(status.in.(confirmed,completed),booking_type.eq.customer,total_amount.gt.0),and(status.eq.completed,booking_type.eq.open_play,total_amount.gt.0)')
        ]),
        
        // Upcoming bookings
        (async () => {
          const now = new Date();
          const todayDateString = formatDateForDatabase(now);
          const currentTime = now.toTimeString().split(' ')[0].substring(0, 5);
          
          const { data } = await supabase
            .from('bookings')
            .select(`
              id, booking_date, time_slot, time_slots, court_id, court_ids, 
              is_multi_slot_booking, booking_group_id, status, booking_ref, 
              special_notes, profiles!fk_bookings_user_profiles(full_name, email),
              courts(name)
            `)
            .eq('booking_date', todayDateString)
            .in('status', ['confirmed', 'pending'])
            .or(`time_slot.gte.${currentTime},time_slot.is.null`)
            .order('time_slot')
            .limit(20); // Get more to account for filtering
          
          // Filter out past multi-slot bookings and limit to 6
          const filteredData = (data || []).filter(booking => {
            if (booking.time_slot) {
              // Single slot booking - already filtered by query
              return booking.time_slot >= currentTime;
            } else if (booking.time_slots && booking.time_slots.length > 0) {
              // Multi-slot booking - check if any slot is still upcoming
              const sortedSlots = booking.time_slots.sort();
              const lastSlot = sortedSlots[sortedSlots.length - 1];
              const [hour, minute] = lastSlot.split(':').map(Number);
              const endTime = `${String(hour + 1).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
              return endTime > currentTime;
            }
            return false;
          }).slice(0, 6);
          
          return filteredData;
        })(),
        
        // Courts data
        supabase.from('courts').select('*').order('id'),
        
        // Recent bookings (first page)
        supabase
          .from('bookings')
          .select(`
            *,
            courts(name, type),
            profiles!fk_bookings_user_profiles(id, full_name, email)
          `)
          .order('created_at', { ascending: false })
          .range(0, 49)
      ]);

      // Process stats
      const [bookingsCount, todayBookings, revenueData, todayRevenueData] = statsData;
      const totalRevenue = revenueData.data?.reduce((sum, booking) => sum + (booking.total_amount || 0) - (booking.refund_amount || 0), 0) || 0;
      const todayRevenue = todayRevenueData.data?.reduce((sum, booking) => sum + (booking.total_amount || 0) - (booking.refund_amount || 0), 0) || 0;
      
      const stats = {
        totalBookings: bookingsCount.count || 0,
        todayBookings: todayBookings.count || 0,
        totalRevenue,
        todayRevenue,
        availableSlots: 24 * 4
      };

      // Process upcoming bookings
      const processedUpcoming = await processUpcomingBookings(upcomingData, courtsData.data || []);

      return {
        stats,
        upcomingBookings: processedUpcoming,
        courts: courtsData.data || [],
        recentBookings: recentBookingsData.data || []
      };
    },
    staleTime: 30 * 1000, // 30 seconds - fast updates for admin
    gcTime: 5 * 60 * 1000, // 5 minutes cache
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });
};

// Helper function to process upcoming bookings
const processUpcomingBookings = async (bookings: any[], courts: any[]) => {
  const courtNameMap = new Map();
  courts.forEach(court => {
    courtNameMap.set(court.id, court.name);
  });
  
  const groupedBookings = new Map();
  const bookingGroups = new Map();
  
  bookings.forEach(booking => {
    const groupKey = booking.is_multi_slot_booking ? booking.booking_group_id : booking.id;
    
    if (!bookingGroups.has(groupKey)) {
      bookingGroups.set(groupKey, []);
    }
    bookingGroups.get(groupKey).push(booking);
  });
  
  bookingGroups.forEach((bookings, groupKey) => {
    const firstBooking = bookings[0];
    let displayTime = firstBooking.time_slot;
    let courtInfo = firstBooking.courts?.name || `Court ${firstBooking.court_id}`;
    
    if (firstBooking.is_multi_slot_booking && firstBooking.time_slots?.length > 0) {
      const sortedTimeSlots = firstBooking.time_slots.sort();
      const startTime = sortedTimeSlots[0];
      const endTime = sortedTimeSlots[sortedTimeSlots.length - 1];
      const [endHour, endMinute] = endTime.split(':').map(Number);
      const finalEndTime = `${String(endHour + 1).padStart(2, '0')}:${String(endMinute).padStart(2, '0')}`;
      
      displayTime = `${startTime}–${finalEndTime}`;
      
      if (firstBooking.court_ids && firstBooking.court_ids.length > 0) {
        const uniqueCourtIds = [...new Set(firstBooking.court_ids)].sort((a: number, b: number) => a - b);
        const duration = sortedTimeSlots.length;
        
        if (uniqueCourtIds.length > 1) {
          const durationPerCourt = duration / uniqueCourtIds.length;
          const courtNames = uniqueCourtIds.map(id => courtNameMap.get(id) || `Court ${id}`).join(' & ');
          courtInfo = `${courtNames} (${durationPerCourt}h each)`;
        } else {
          const courtName = courtNameMap.get(uniqueCourtIds[0]) || `Court ${uniqueCourtIds[0]}`;
          courtInfo = `${courtName} (${duration}h)`;
        }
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
  
  const now = new Date();
  const filterTime = now.toTimeString().split(' ')[0].substring(0, 5);
  
  return Array.from(groupedBookings.values())
    .filter(booking => booking.earliest_time && booking.earliest_time >= filterTime)
    .sort((a, b) => a.earliest_time.localeCompare(b.earliest_time))
    .slice(0, 6);
};

// Cached and optimized individual queries for components that need specific data
export const useCachedBookings = (page = 1, limit = 50) => {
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
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes cache
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });
};

export const useCachedCourts = () => {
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
    staleTime: 10 * 60 * 1000, // 10 minutes - courts rarely change
    gcTime: 60 * 60 * 1000, // 1 hour cache
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });
};

// Background data prefetching for instant tab switching
export const usePrefetchAdminTabs = () => {
  const queryClient = useQueryClient();
  
  const prefetchTabData = () => {
    // Prefetch discount codes
    queryClient.prefetchQuery({
      queryKey: ['discount-codes'],
      queryFn: async () => {
        const { data } = await supabase
          .from('discount_codes')
          .select('*')
          .order('created_at', { ascending: false });
        return data || [];
      },
      staleTime: 5 * 60 * 1000,
    });

    // Prefetch notification emails
    queryClient.prefetchQuery({
      queryKey: ['notification-emails'],
      queryFn: async () => {
        const { data } = await supabase
          .from('notification_emails')
          .select('*')
          .order('created_at', { ascending: false });
        return data || [];
      },
      staleTime: 5 * 60 * 1000,
    });

    // Prefetch user roles
    queryClient.prefetchQuery({
      queryKey: ['user-roles'],
      queryFn: async () => {
        const { data } = await supabase
          .from('user_roles')
          .select(`
            *,
            profiles!fk_user_roles_profiles(full_name, email)
          `)
          .order('created_at', { ascending: false });
        return data || [];
      },
      staleTime: 5 * 60 * 1000,
    });
  };

  return { prefetchTabData };
};