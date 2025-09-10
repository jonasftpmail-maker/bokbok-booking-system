import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { startOfWeek, endOfWeek, subDays, format, startOfMonth, endOfMonth } from 'date-fns';

export interface AnalyticsData {
  bookingSummary: {
    totalBookings: number;
    totalHours: number;
    uniqueCustomers: number;
    averageSessionDuration: number;
    courtUtilization: number;
  };
  revenueOverview: {
    totalRevenue: number;
    revenueByPeriod: { period: string; revenue: number }[];
    revenueByTimeSlot: { timeSlot: string; revenue: number; bookings: number }[];
    discountUsage: number;
  };
  bookingBreakdown: {
    bookingsByCourt: { courtName: string; count: number; revenue: number; utilization: number }[];
    bookingsByTimeSlot: { timeSlot: string; count: number }[];
    bookingsByDayOfWeek: { dayOfWeek: string; count: number }[];
    peakHours: { hour: number; count: number; revenue: number }[];
  };
  customerInsights: {
    totalUsers: number;
    returningCustomers: number;
    newCustomers: number;
    topFrequentPlayers: { email: string; bookingCount: number; totalSpent: number }[];
    averageBookingFrequency: number;
  };
  operationalData: {
    cancelledBookings: number;
    pendingPayments: number;
    averageLeadTime: number;
  };
  growthMetrics: {
    bookingGrowthRate: number;
    revenueGrowthRate: number;
    customerGrowthRate: number;
    currentPeriodBookings: number;
    previousPeriodBookings: number;
    currentPeriodRevenue: number;
    previousPeriodRevenue: number;
    currentPeriodCustomers: number;
    previousPeriodCustomers: number;
  };
  revenueByType?: {
    daily: any[];
    weekly: any[];
    monthly: any[];
  };
  revenueTypeSummary?: Record<string, { totalRevenue: number; bookingCount: number }>;
  detailedBookings?: any[]; // For Excel export compatibility
}

// Optimized single query hook that fetches all analytics data efficiently
const useAnalyticsData = (dateRange: { start: Date; end: Date }) => {
  return useQuery({
    queryKey: ['analytics-data', dateRange],
    queryFn: async (): Promise<AnalyticsData> => {
      // Fetch all data in parallel to reduce loading time
      const [
        bookingsResult,
        profilesResult,
        courtsResult,
        currentWeekResult,
        lastWeekResult,
        allHistoricalBookingsResult
      ] = await Promise.all([
        // Main bookings query with all needed data for selected date range
        supabase
          .from('bookings')
          .select(`
            duration_hours,
            user_id,
            created_at,
            booking_date,
            time_slot,
            time_slots,
            total_amount,
            discount_amount,
            status,
            court_id,
            court_ids,
            is_multi_slot_booking,
            booking_type,
            courts(name),
            profiles(email)
          `)
          .gte('booking_date', format(dateRange.start, 'yyyy-MM-dd'))
          .lte('booking_date', format(dateRange.end, 'yyyy-MM-dd')),

        // Profiles for user count
        supabase
          .from('profiles')
          .select('id, email, created_at'),

        // Courts for utilization calculation  
        supabase
          .from('courts')
          .select('id, name'),

        // Current week bookings for growth metrics
        supabase
          .from('bookings')
          .select('total_amount, user_id, booking_type')
          .gte('booking_date', format(startOfWeek(new Date()), 'yyyy-MM-dd'))
          .lte('booking_date', format(endOfWeek(new Date()), 'yyyy-MM-dd'))
          .in('status', ['confirmed', 'completed']),

        // Last week bookings for growth metrics
        supabase
          .from('bookings')
          .select('total_amount, user_id, booking_type')
          .gte('booking_date', format(startOfWeek(subDays(new Date(), 7)), 'yyyy-MM-dd'))
          .lte('booking_date', format(endOfWeek(subDays(new Date(), 7)), 'yyyy-MM-dd'))
          .in('status', ['confirmed', 'completed']),

        // Get ALL historical bookings for comprehensive revenue by type analysis
        supabase
          .from('bookings')
          .select(`
            booking_date,
            total_amount,
            booking_type,
            status,
            created_at
          `)
          .in('status', ['confirmed', 'completed'])
          .order('booking_date', { ascending: true })
      ]);

      if (bookingsResult.error) throw bookingsResult.error;
      if (profilesResult.error) throw profilesResult.error;
      if (courtsResult.error) throw courtsResult.error;
      if (allHistoricalBookingsResult.error) throw allHistoricalBookingsResult.error;

      const allBookings = bookingsResult.data || [];
      const confirmedBookings = allBookings.filter(b => b.status === 'confirmed' || b.status === 'completed');
      const cancelledBookings = allBookings.filter(b => b.status === 'cancelled');
      const pendingBookings = allBookings.filter(b => b.status === 'pending');
      const profiles = profilesResult.data || [];
      const courts = courtsResult.data || [];
      const currentWeekBookings = currentWeekResult.data || [];
      const lastWeekBookings = lastWeekResult.data || [];
      const allHistoricalBookings = allHistoricalBookingsResult.data || [];


      // Normalize booking types for consistency across old and new data
      const normalizeBookingType = (type: string | null): string => {
        if (!type) return 'customer';
        switch (type.toLowerCase()) {
          case 'pos_booking':
            return 'pos';
          case 'website':
          case 'web':
            return 'customer';
          case 'open_play':
            return 'open_play';
          case 'admin':
            return 'admin';
          case 'maintenance':
            return 'maintenance';
          default:
            return type.toLowerCase();
        }
      };

      // Calculate booking summary - account for multi-court/multi-slot bookings
      const totalBookings = confirmedBookings.length;
      
      // Calculate total hours properly for multi-slot bookings
      const totalHours = confirmedBookings.reduce((sum, booking) => {
        if (booking.is_multi_slot_booking && booking.time_slots) {
          // For multi-slot bookings, count each time slot
          return sum + (booking.time_slots.length * (booking.duration_hours || 1));
        }
        return sum + (booking.duration_hours || 1);
      }, 0);
      
      const uniqueCustomers = new Set(confirmedBookings.map(b => b.user_id).filter(Boolean)).size;
      const averageSessionDuration = totalBookings > 0 ? totalHours / totalBookings : 0;
      
      const daysInRange = Math.ceil((dateRange.end.getTime() - dateRange.start.getTime()) / (1000 * 60 * 60 * 24));
      const totalAvailableSlots = courts.length * daysInRange * 8; // 8 hours per day
      const courtUtilization = totalAvailableSlots > 0 ? (totalHours / totalAvailableSlots) * 100 : 0;

      // Calculate revenue overview
      const totalRevenue = confirmedBookings.reduce((sum, booking) => sum + booking.total_amount, 0);
      const discountUsage = confirmedBookings.reduce((sum, booking) => sum + (booking.discount_amount || 0), 0);


      // Revenue by last 7 days
      const revenueByPeriod = [];
      for (let i = 6; i >= 0; i--) {
        const date = subDays(new Date(), i);
        const dayRevenue = confirmedBookings.filter(b => 
          new Date(b.booking_date).toDateString() === date.toDateString()
        ).reduce((sum, booking) => sum + booking.total_amount, 0);
        
        revenueByPeriod.push({
          period: format(date, 'MMM dd'),
          revenue: dayRevenue / 100
        });
      }

      // Revenue by time slot - account for multi-slot bookings
      const timeSlotRevenue = confirmedBookings.reduce((acc, booking) => {
        if (booking.is_multi_slot_booking && booking.time_slots) {
          // For multi-slot bookings, distribute revenue across time slots
          const revenuePerSlot = booking.total_amount / booking.time_slots.length;
          booking.time_slots.forEach(slot => {
            acc[slot] = (acc[slot] || 0) + revenuePerSlot;
          });
        } else {
          const slot = booking.time_slot || 'Unknown';
          acc[slot] = (acc[slot] || 0) + booking.total_amount;
        }
        return acc;
      }, {} as Record<string, number>);

      // Calculate time slot bookings first
      const timeSlotBookings = confirmedBookings.reduce((acc, booking) => {
        if (booking.is_multi_slot_booking && booking.time_slots) {
          // For multi-slot bookings, count each time slot
          booking.time_slots.forEach(slot => {
            acc[slot] = (acc[slot] || 0) + 1;
          });
        } else {
          const slot = booking.time_slot || 'Unknown';
          acc[slot] = (acc[slot] || 0) + 1;
        }
        return acc;
      }, {} as Record<string, number>);

      const revenueByTimeSlot = Object.entries(timeSlotRevenue).map(([timeSlot, revenue]) => {
        const bookingCount = timeSlotBookings[timeSlot] || 0;
        return {
          timeSlot,
          revenue: revenue / 100,
          bookings: bookingCount
        };
      });

      // Calculate booking breakdown - account for multi-court bookings
      const courtBookings = confirmedBookings.reduce((acc, booking) => {
        if (booking.is_multi_slot_booking && booking.court_ids) {
          // For multi-court bookings, count each court usage
          booking.court_ids.forEach(courtId => {
            // Find court name by ID
            const court = courts.find(c => c.id === courtId);
            const courtName = court?.name || `Court ${courtId}`;
            acc[courtName] = (acc[courtName] || 0) + 1;
          });
        } else {
          const courtName = booking.courts?.name || 'Unknown';
          acc[courtName] = (acc[courtName] || 0) + 1;
        }
        return acc;
      }, {} as Record<string, number>);

      const bookingsByCourt = Object.entries(courtBookings).map(([courtName, count]) => {
        const courtRevenue = confirmedBookings
          .filter(b => (b.is_multi_slot_booking && b.court_ids?.some(id => courts.find(c => c.id === id)?.name === courtName)) || b.courts?.name === courtName)
          .reduce((sum, b) => sum + b.total_amount, 0) / 100;
        const utilization = (count / Math.max(...Object.values(courtBookings))) * 100;
        return {
          courtName,
          count,
          revenue: courtRevenue,
          utilization
        };
      });

      // Remove the duplicate timeSlotBookings calculation since we moved it above

      const bookingsByTimeSlot = Object.entries(timeSlotBookings).map(([timeSlot, count]) => ({
        timeSlot,
        count
      }));

      const dayOfWeekBookings = confirmedBookings.reduce((acc, booking) => {
        const date = new Date(booking.booking_date);
        const dayName = format(date, 'EEEE');
        acc[dayName] = (acc[dayName] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const bookingsByDayOfWeek = Object.entries(dayOfWeekBookings).map(([dayOfWeek, count]) => ({
        dayOfWeek,
        count
      }));

      const hourBookings = confirmedBookings.reduce((acc, booking) => {
        if (booking.is_multi_slot_booking && booking.time_slots) {
          // For multi-slot bookings, count each hour
          booking.time_slots.forEach(slot => {
            const hour = parseInt(slot.split(':')[0]);
            acc[hour] = (acc[hour] || 0) + 1;
          });
        } else if (booking.time_slot) {
          const hour = parseInt(booking.time_slot.split(':')[0]);
          acc[hour] = (acc[hour] || 0) + 1;
        }
        return acc;
      }, {} as Record<number, number>);

      const peakHours = Object.entries(hourBookings).map(([hour, count]) => {
        const hourlyRevenue = confirmedBookings
          .filter(b => {
            if (b.is_multi_slot_booking && b.time_slots) {
              return b.time_slots.some(slot => parseInt(slot.split(':')[0]) === parseInt(hour));
            }
            return b.time_slot && parseInt(b.time_slot.split(':')[0]) === parseInt(hour);
          })
          .reduce((sum, b) => sum + b.total_amount, 0) / 100;
        return {
          hour: parseInt(hour),
          count,
          revenue: hourlyRevenue
        };
      }).sort((a, b) => b.count - a.count);

      // Calculate customer insights
      const userBookingCounts = confirmedBookings.reduce((acc, booking) => {
        const userId = booking.user_id;
        if (userId) {
          acc[userId] = (acc[userId] || 0) + 1;
        }
        return acc;
      }, {} as Record<string, number>);

      const returningCustomers = Object.values(userBookingCounts).filter(count => count > 1).length;
      const newCustomers = Object.values(userBookingCounts).filter(count => count === 1).length;

      const userBookingsWithEmail = confirmedBookings.reduce((acc, booking) => {
        const userId = booking.user_id;
        const email = booking.profiles?.email;
        if (userId && email) {
          if (!acc[userId]) {
            acc[userId] = { email, count: 0 };
          }
          acc[userId].count++;
        }
        return acc;
      }, {} as Record<string, { email: string; count: number }>);

      const topFrequentPlayers = Object.values(userBookingsWithEmail)
        .sort((a, b) => b.count - a.count)
        .slice(0, 10)
        .map(({ email, count }) => {
          const totalSpent = confirmedBookings
            .filter(b => b.profiles?.email === email)
            .reduce((sum, b) => sum + b.total_amount, 0) / 100;
          return { email, bookingCount: count, totalSpent };
        });

      const averageBookingFrequency = Object.keys(userBookingCounts).length > 0
        ? Object.values(userBookingCounts).reduce((sum, count) => sum + count, 0) / Object.keys(userBookingCounts).length
        : 0;

      // Calculate operational data
      let totalLeadTime = 0;
      let validBookings = 0;

      confirmedBookings.forEach(booking => {
        const createdAt = new Date(booking.created_at);
        const bookingDate = new Date(booking.booking_date);
        const leadTime = (bookingDate.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
        if (leadTime >= 0) {
          totalLeadTime += leadTime;
          validBookings++;
        }
      });

      const averageLeadTime = validBookings > 0 ? totalLeadTime / validBookings : 0;

      // Calculate growth metrics
      const currentBookingCount = currentWeekBookings.length;
      const lastBookingCount = lastWeekBookings.length;
      const bookingGrowthRate = lastBookingCount > 0 
        ? ((currentBookingCount - lastBookingCount) / lastBookingCount) * 100 
        : 0;

      const currentRevenue = currentWeekBookings.reduce((sum, b) => sum + b.total_amount, 0);
      const lastRevenue = lastWeekBookings.reduce((sum, b) => sum + b.total_amount, 0);
      const revenueGrowthRate = lastRevenue > 0 
        ? ((currentRevenue - lastRevenue) / lastRevenue) * 100 
        : 0;

      const currentCustomers = new Set(currentWeekBookings.map(b => b.user_id)).size;
      const lastCustomers = new Set(lastWeekBookings.map(b => b.user_id)).size;
      const customerGrowthRate = lastCustomers > 0 
        ? ((currentCustomers - lastCustomers) / lastCustomers) * 100 
        : 0;

      // Calculate revenue by booking type breakdown using FILTERED bookings for selected date range
      const filteredConfirmedBookings = allBookings.filter(b => b.status === 'confirmed' || b.status === 'completed');
      
      const revenueTypeSummary = filteredConfirmedBookings.reduce((acc, booking) => {
        const normalizedType = normalizeBookingType(booking.booking_type);
        if (!acc[normalizedType]) {
          acc[normalizedType] = { totalRevenue: 0, bookingCount: 0 };
        }
        acc[normalizedType].totalRevenue += booking.total_amount / 100;
        acc[normalizedType].bookingCount += 1;
        return acc;
      }, {} as Record<string, { totalRevenue: number; bookingCount: number }>);


      // Calculate daily revenue by type for the last 90 days (more historical data)
      const dailyRevenueByType = [];
      for (let i = 89; i >= 0; i--) {
        const date = subDays(new Date(), i);
        const dayBookings = allHistoricalBookings.filter(b => 
          new Date(b.booking_date).toDateString() === date.toDateString() && (b.status === 'confirmed' || b.status === 'completed')
        );
        
        const dayData: any = {
          period: format(date, 'MMM dd'),
          pos: 0,
          customer: 0,
          open_play: 0,
          admin: 0,
          maintenance: 0
        };

        dayBookings.forEach(booking => {
          const normalizedType = normalizeBookingType(booking.booking_type);
          if (dayData.hasOwnProperty(normalizedType)) {
            dayData[normalizedType] += booking.total_amount / 100;
          } else {
            // Handle any unknown types by adding them dynamically
            dayData[normalizedType] = (dayData[normalizedType] || 0) + booking.total_amount / 100;
          }
        });

        dailyRevenueByType.push(dayData);
      }

      // Calculate weekly revenue by type for the last 24 weeks (more historical data)
      const weeklyRevenueByType = [];
      for (let i = 23; i >= 0; i--) {
        const weekStart = startOfWeek(subDays(new Date(), i * 7));
        const weekEnd = endOfWeek(weekStart);
        const weekBookings = allHistoricalBookings.filter(b => {
          const bookingDate = new Date(b.booking_date);
          return bookingDate >= weekStart && bookingDate <= weekEnd && (b.status === 'confirmed' || b.status === 'completed');
        });
        
        const weekData: any = {
          period: format(weekStart, 'MMM dd'),
          pos: 0,
          customer: 0,
          open_play: 0,
          admin: 0,
          maintenance: 0
        };

        weekBookings.forEach(booking => {
          const normalizedType = normalizeBookingType(booking.booking_type);
          if (weekData.hasOwnProperty(normalizedType)) {
            weekData[normalizedType] += booking.total_amount / 100;
          } else {
            weekData[normalizedType] = (weekData[normalizedType] || 0) + booking.total_amount / 100;
          }
        });

        weeklyRevenueByType.push(weekData);
      }

      // Calculate monthly revenue by type for the last 18 months (more historical data)
      const monthlyRevenueByType = [];
      for (let i = 17; i >= 0; i--) {
        const monthStart = startOfMonth(subDays(new Date(), i * 30));
        const monthEnd = endOfMonth(monthStart);
        const monthBookings = allHistoricalBookings.filter(b => {
          const bookingDate = new Date(b.booking_date);
          return bookingDate >= monthStart && bookingDate <= monthEnd && (b.status === 'confirmed' || b.status === 'completed');
        });
        
        const monthData: any = {
          period: format(monthStart, 'MMM yyyy'),
          pos: 0,
          customer: 0,
          open_play: 0,
          admin: 0,
          maintenance: 0
        };

        monthBookings.forEach(booking => {
          const normalizedType = normalizeBookingType(booking.booking_type);
          if (monthData.hasOwnProperty(normalizedType)) {
            monthData[normalizedType] += booking.total_amount / 100;
          } else {
            monthData[normalizedType] = (monthData[normalizedType] || 0) + booking.total_amount / 100;
          }
        });

        monthlyRevenueByType.push(monthData);
      }

      return {
        bookingSummary: {
          totalBookings,
          totalHours,
          uniqueCustomers,
          averageSessionDuration,
          courtUtilization
        },
        revenueOverview: {
          totalRevenue: totalRevenue / 100,
          revenueByPeriod,
          revenueByTimeSlot,
          discountUsage: discountUsage / 100
        },
        bookingBreakdown: {
          bookingsByCourt,
          bookingsByTimeSlot,
          bookingsByDayOfWeek,
          peakHours
        },
        customerInsights: {
          totalUsers: profiles.length,
          returningCustomers,
          newCustomers,
          topFrequentPlayers,
          averageBookingFrequency
        },
        operationalData: {
          cancelledBookings: cancelledBookings.length,
          pendingPayments: pendingBookings.length,
          averageLeadTime
        },
        growthMetrics: {
          bookingGrowthRate,
          revenueGrowthRate,
          customerGrowthRate,
          currentPeriodBookings: currentBookingCount,
          previousPeriodBookings: lastBookingCount,
          currentPeriodRevenue: currentRevenue / 100,
          previousPeriodRevenue: lastRevenue / 100,
          currentPeriodCustomers: currentCustomers,
          previousPeriodCustomers: lastCustomers
        },
        revenueByType: {
          daily: dailyRevenueByType,
          weekly: weeklyRevenueByType,
          monthly: monthlyRevenueByType
        },
        revenueTypeSummary,
        detailedBookings: allBookings // Include raw booking data for export
      };
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
  });
};

export { useAnalyticsData };