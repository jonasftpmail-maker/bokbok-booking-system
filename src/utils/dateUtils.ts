// Timezone-safe date utilities for Thailand (UTC+7)

/**
 * Gets the current date and time in Thailand timezone (UTC+7)
 */
export const getThailandNow = (): Date => {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Bangkok" }));
};

/**
 * Gets today's date in Thailand timezone
 */
export const getThailandToday = (): Date => {
  const now = getThailandNow();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

/**
 * Formats a date to YYYY-MM-DD string without timezone conversion
 * This prevents dates from shifting when converting to string format
 */
export const formatDateForDatabase = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Gets today's date in YYYY-MM-DD format in Thailand timezone
 */
export const getTodayString = (): string => {
  return formatDateForDatabase(getThailandToday());
};

/**
 * Creates a Date object from a YYYY-MM-DD string in local timezone
 */
export const parseDateString = (dateString: string): Date => {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
};

/**
 * Checks if a date is today in Thailand timezone
 */
export const isToday = (date: Date): boolean => {
  const today = getThailandToday();
  return date.toDateString() === today.toDateString();
};

/**
 * Gets the maximum booking date based on system settings
 */
export const getMaxBookingDate = async (): Promise<Date> => {
  try {
    // Try to get the setting from Supabase
    const { supabase } = await import('@/integrations/supabase/client');
    const { data, error } = await supabase
      .from('system_settings')
      .select('setting_value')
      .eq('setting_key', 'booking_advance_limit_days')
      .single();

    if (error) {
      console.warn('Failed to fetch booking advance limit, using default:', error);
      // Fall back to default 28 days if fetch fails
      const today = getThailandToday();
      const maxDate = new Date(today);
      maxDate.setDate(maxDate.getDate() + 28);
      return maxDate;
    }

    const advanceDays = parseInt(data.setting_value) || 28;
    const today = getThailandToday();
    const maxDate = new Date(today);
    maxDate.setDate(maxDate.getDate() + advanceDays);
    return maxDate;
  } catch (error) {
    console.warn('Error fetching booking advance limit, using default:', error);
    // Fall back to default 28 days if there's any error
    const today = getThailandToday();
    const maxDate = new Date(today);
    maxDate.setDate(maxDate.getDate() + 28);
    return maxDate;
  }
};

/**
 * Gets the maximum booking date synchronously (for immediate use with default)
 */
export const getMaxBookingDateSync = (advanceDays: number = 28): Date => {
  const today = getThailandToday();
  const maxDate = new Date(today);
  maxDate.setDate(maxDate.getDate() + advanceDays);
  return maxDate;
};

/**
 * Checks if a time slot is in the past for today in Thailand timezone
 */
export const isTimeSlotInPast = (timeSlot: string, selectedDate: Date): boolean => {
  const thailandNow = getThailandNow();
  const thailandToday = getThailandToday();
  
  // If selected date is before today, all slots are in the past
  if (selectedDate < thailandToday) return true;
  
  // If selected date is not today, no slots are in the past
  if (!isToday(selectedDate)) return false;
  
  // For today, check if the time slot has passed
  const [hours] = timeSlot.split(':').map(Number);
  const currentHour = thailandNow.getHours();
  const currentMinute = thailandNow.getMinutes();
  
  if (hours < currentHour) return true;
  if (hours === currentHour && currentMinute > 0) return true;
  
  return false;
};

/**
 * Date range helper functions for filtering
 */
export const getDateRanges = () => {
  const today = getThailandToday();
  
  return {
    today: {
      start: today,
      end: today
    },
    thisWeek: {
      start: (() => {
        const date = new Date(today);
        const day = date.getDay();
        const diff = date.getDate() - day + (day === 0 ? -6 : 1); // Monday
        return new Date(date.setDate(diff));
      })(),
      end: (() => {
        const date = new Date(today);
        const day = date.getDay();
        const diff = date.getDate() - day + 7; // Sunday
        return new Date(date.setDate(diff));
      })()
    },
    thisMonth: {
      start: new Date(today.getFullYear(), today.getMonth(), 1),
      end: new Date(today.getFullYear(), today.getMonth() + 1, 0)
    },
    last7Days: {
      start: (() => {
        const date = new Date(today);
        date.setDate(date.getDate() - 6);
        return date;
      })(),
      end: today
    },
    last30Days: {
      start: (() => {
        const date = new Date(today);
        date.setDate(date.getDate() - 29);
        return date;
      })(),
      end: today
    }
  };
};

/**
 * Checks if a date is within a date range
 */
export const isDateInRange = (date: Date, startDate: Date, endDate: Date): boolean => {
  const dateString = formatDateForDatabase(date);
  const startString = formatDateForDatabase(startDate);
  const endString = formatDateForDatabase(endDate);
  
  return dateString >= startString && dateString <= endString;
};