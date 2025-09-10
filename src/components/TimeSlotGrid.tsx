
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';

interface TimeSlotGridProps {
  courtId: number;
  date: Date;
  selectedTimeSlots: string[];
  onTimeSlotsSelect: (timeSlots: string[]) => void;
}

const generateTimeSlots = () => {
  const slots = [];
  for (let hour = 6; hour <= 22; hour++) {
    const time = `${hour.toString().padStart(2, '0')}:00`;
    const displayTime = hour <= 12 ? 
      `${hour}:00 AM` : 
      `${hour - 12}:00 PM`;
    
    slots.push({
      time,
      displayTime,
      available: true
    });
  }
  return slots;
};

const TimeSlotGrid = ({ courtId, date, selectedTimeSlots, onTimeSlotsSelect }: TimeSlotGridProps) => {
  const [timeSlots, setTimeSlots] = useState(generateTimeSlots());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBookedSlots = async () => {
      try {
        const { data: bookings, error } = await supabase
          .from('bookings')
          .select('time_slot')
          .eq('court_id', courtId)
          .eq('booking_date', date.toISOString().split('T')[0])
          .in('status', ['confirmed', 'pending', 'maintenance']);

        if (error) throw error;

        const bookedTimes = bookings?.map(b => b.time_slot.substring(0, 5)) || [];
        
        setTimeSlots(generateTimeSlots().map(slot => ({
          ...slot,
          available: !bookedTimes.includes(slot.time)
        })));
      } catch (error) {
        console.error('Error fetching bookings:', error);
        setTimeSlots(generateTimeSlots());
      } finally {
        setLoading(false);
      }
    };

    fetchBookedSlots();
  }, [courtId, date]);

  const handleSlotToggle = (time: string) => {
    if (selectedTimeSlots.includes(time)) {
      // Remove slot if already selected
      onTimeSlotsSelect(selectedTimeSlots.filter(slot => slot !== time));
    } else {
      // Add slot to selection
      onTimeSlotsSelect([...selectedTimeSlots, time].sort());
    }
  };

  if (loading) {
    return <div className="text-center">Loading availability...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-medium">Morning</h4>
        <Badge variant="outline" className="text-xs">
          {timeSlots.filter(slot => slot.available && parseInt(slot.time) < 12).length} slots available
        </Badge>
      </div>
      
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {timeSlots.filter(slot => parseInt(slot.time) < 12).map((slot) => (
          <Button
            key={slot.time}
            variant={selectedTimeSlots.includes(slot.time) ? "default" : "outline"}
            size="sm"
            disabled={!slot.available}
            onClick={() => slot.available && handleSlotToggle(slot.time)}
            className={`h-12 ${
              selectedTimeSlots.includes(slot.time)
                ? 'bg-green-600 hover:bg-green-700' 
                : slot.available 
                  ? 'hover:bg-green-50 hover:border-green-300' 
                  : ''
            }`}
          >
            <div className="text-center">
              <div className="font-medium">{slot.displayTime}</div>
              {!slot.available && (
                <div className="text-xs text-red-500">Booked</div>
              )}
            </div>
          </Button>
        ))}
      </div>

      <div className="flex items-center justify-between pt-4">
        <h4 className="font-medium">Afternoon</h4>
        <Badge variant="outline" className="text-xs">
          {timeSlots.filter(slot => slot.available && parseInt(slot.time) >= 12).length} slots available
        </Badge>
      </div>
      
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {timeSlots.filter(slot => parseInt(slot.time) >= 12).map((slot) => (
          <Button
            key={slot.time}
            variant={selectedTimeSlots.includes(slot.time) ? "default" : "outline"}
            size="sm"
            disabled={!slot.available}
            onClick={() => slot.available && handleSlotToggle(slot.time)}
            className={`h-12 ${
              selectedTimeSlots.includes(slot.time)
                ? 'bg-green-600 hover:bg-green-700' 
                : slot.available 
                  ? 'hover:bg-green-50 hover:border-green-300' 
                  : ''
            }`}
          >
            <div className="text-center">
              <div className="font-medium">{slot.displayTime}</div>
              {!slot.available && (
                <div className="text-xs text-red-500">Booked</div>
              )}
            </div>
          </Button>
        ))}
      </div>

      {selectedTimeSlots.length > 0 && (
        <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
          <p className="text-sm font-medium text-green-800">
            Selected: {selectedTimeSlots.length} slot{selectedTimeSlots.length > 1 ? 's' : ''}
          </p>
          <p className="text-xs text-green-600 mt-1">
            {selectedTimeSlots.map(time => {
              const hour = parseInt(time);
              return hour <= 12 ? `${hour}:00 AM` : `${hour - 12}:00 PM`;
            }).join(', ')}
          </p>
        </div>
      )}
    </div>
  );
};

export default TimeSlotGrid;
