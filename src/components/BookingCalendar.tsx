
import { Calendar } from '@/components/ui/calendar';
import { getThailandToday, getMaxBookingDateSync } from '@/utils/dateUtils';
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface BookingCalendarProps {
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
}

const BookingCalendar = ({ selectedDate, onDateSelect }: BookingCalendarProps) => {
  const [maxBookingDate, setMaxBookingDate] = useState<Date>(getMaxBookingDateSync());

  useEffect(() => {
    // Fetch the configurable booking advance limit
    const fetchMaxDate = async () => {
      try {
        const { data, error } = await supabase
          .from('system_settings')
          .select('setting_value')
          .eq('setting_key', 'booking_advance_limit_days')
          .single();

        if (!error && data) {
          const advanceDays = parseInt(data.setting_value) || 28;
          setMaxBookingDate(getMaxBookingDateSync(advanceDays));
        }
      } catch (error) {
        console.warn('Failed to fetch booking advance limit, using default');
      }
    };

    fetchMaxDate();
  }, []);

  const handleDateSelect = (date: Date | undefined) => {
    if (date) {
      onDateSelect(date);
    }
  };

  return (
    <div className="w-full">
      <Calendar
        mode="single"
        selected={selectedDate}
        onSelect={handleDateSelect}
        disabled={(date) => date < getThailandToday() || date > maxBookingDate}
        className="rounded-md border-0"
        classNames={{
          months: "flex w-full flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0 flex-1",
          month: "space-y-4 w-full flex flex-col",
          table: "w-full h-full border-collapse space-y-1",
          head_row: "",
          row: "w-full mt-2",
        }}
      />
    </div>
  );
};

export default BookingCalendar;
