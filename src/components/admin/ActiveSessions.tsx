import { memo, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, Clock, Timer } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { getThailandNow, formatDateForDatabase } from '@/utils/dateUtils';

interface ActiveSession {
  id: string;
  booking_ref: string;
  customer_name: string;
  customer_email: string;
  court_name: string;
  start_time: string;
  end_time: string;
  remaining_minutes: number;
  special_notes?: string;
}

const ActiveSessions = memo(() => {
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchActiveSessions = async () => {
    try {
      const thailandNow = getThailandNow();
      const currentTime = thailandNow.toTimeString().slice(0, 8); // HH:MM:SS format
      const currentDate = formatDateForDatabase(thailandNow); // YYYY-MM-DD format

      // First get courts data
      const { data: courts } = await supabase
        .from('courts')
        .select('id, name');

      const courtsMap = new Map(courts?.map(court => [court.id, court.name]) || []);

      // Get today's bookings with profile info
      const { data: bookings, error } = await supabase
        .from('bookings')
        .select(`
          id,
          booking_ref,
          time_slot,
          time_slots,
          duration_hours,
          special_notes,
          is_multi_slot_booking,
          court_id,
          court_ids,
          profiles!inner(full_name, email)
        `)
        .eq('booking_date', currentDate)
        .eq('status', 'confirmed');

      if (error) throw error;


      const currentSessions: ActiveSession[] = [];

      bookings?.forEach((booking) => {
        const customerName = booking.profiles?.full_name || 'Unknown Customer';
        const customerEmail = booking.profiles?.email || '';
        
        if (booking.is_multi_slot_booking && booking.time_slots && booking.court_ids) {
          // Handle multi-slot bookings - group consecutive slots by court
          const courtSlots = new Map<number, string[]>();
          
          booking.time_slots.forEach((timeSlot: string, index: number) => {
            const courtId = booking.court_ids[index];
            if (!courtSlots.has(courtId)) {
              courtSlots.set(courtId, []);
            }
            courtSlots.get(courtId)!.push(timeSlot);
          });
          
          // Process each court's slots as potentially continuous sessions
          courtSlots.forEach((slots, courtId) => {
            const sortedSlots = slots.sort();
            const firstSlot = sortedSlots[0];
            const lastSlot = sortedSlots[sortedSlots.length - 1];
            
            const startTime = firstSlot + ':00';
            // Calculate end time based on number of slots (each slot is 1 hour)
            const totalHours = sortedSlots.length;
            const endTime = addHours(startTime, totalHours);
            const courtName = courtsMap.get(courtId) || `Court ${courtId}`;
            
            
            
            if (isTimeInRange(currentTime, startTime, endTime)) {
              const remainingMinutes = calculateRemainingMinutes(currentTime, endTime);
              currentSessions.push({
                id: `${booking.id}-${courtId}`,
                booking_ref: booking.booking_ref || 'N/A',
                customer_name: customerName,
                customer_email: customerEmail,
                court_name: courtName,
                start_time: firstSlot,
                end_time: endTime.slice(0, 5), // Remove seconds
                remaining_minutes: remainingMinutes,
                special_notes: booking.special_notes
              });
            }
          });
        } else if (booking.time_slot && booking.court_id) {
          // Handle single slot bookings
          const startTime = booking.time_slot;
          const endTime = addHours(startTime, booking.duration_hours || 1);
          const courtName = courtsMap.get(booking.court_id) || `Court ${booking.court_id}`;
          
          
          
          if (isTimeInRange(currentTime, startTime, endTime)) {
            const remainingMinutes = calculateRemainingMinutes(currentTime, endTime);
            
            currentSessions.push({
              id: booking.id,
              booking_ref: booking.booking_ref || 'N/A',
              customer_name: customerName,
              customer_email: customerEmail,
              court_name: courtName,
              start_time: booking.time_slot.slice(0, 5),
              end_time: endTime.slice(0, 5),
              remaining_minutes: remainingMinutes,
              special_notes: booking.special_notes
            });
          }
        }
      });

      
      setActiveSessions(currentSessions);
    } catch (error) {
      console.error('Error fetching active sessions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Helper function to add hours to a time string
  const addHours = (timeStr: string, hours: number): string => {
    const [hour, minute] = timeStr.split(':').map(Number);
    const date = new Date();
    date.setHours(hour + hours, minute, 0);
    return date.toTimeString().slice(0, 8);
  };

  // Helper function to check if current time is within session range
  const isTimeInRange = (currentTime: string, startTime: string, endTime: string): boolean => {
    const current = timeToMinutes(currentTime);
    const start = timeToMinutes(startTime);
    const end = timeToMinutes(endTime);
    
    return current >= start && current < end;
  };

  // Helper function to convert time string to minutes
  const timeToMinutes = (timeStr: string): number => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
  };

  // Helper function to calculate remaining minutes
  const calculateRemainingMinutes = (currentTime: string, endTime: string): number => {
    const current = timeToMinutes(currentTime);
    const end = timeToMinutes(endTime);
    return Math.max(0, end - current);
  };

  // Format remaining time for display
  const formatRemainingTime = (minutes: number): string => {
    if (minutes < 60) {
      return `${minutes}m`;
    }
    const hours = Math.floor(minutes / 60);
    const remainingMins = minutes % 60;
    return remainingMins > 0 ? `${hours}h ${remainingMins}m` : `${hours}h`;
  };

  useEffect(() => {
    fetchActiveSessions();
    
    // Refresh every minute to update remaining time
    const interval = setInterval(fetchActiveSessions, 60000);
    
    return () => clearInterval(interval);
  }, []);

  if (isLoading) {
    return (
      <Card className="border-green-200 bg-green-50">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center text-green-800">
            <Users className="w-5 h-5 mr-2" />
            Active Sessions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-green-600">Loading active sessions...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-green-200 bg-green-50">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center text-green-800 text-base">
          <Users className="w-4 h-4 mr-2" />
          Active Sessions ({activeSessions.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {activeSessions.length === 0 ? (
          <div className="flex items-center text-green-600">
            <Clock className="w-4 h-4 mr-2" />
            <span className="text-sm">No active sessions</span>
          </div>
        ) : (
          <div className="space-y-2">
            {activeSessions.map((session, index) => (
              <div 
                key={session.id}
                className="flex items-center justify-between gap-3 rounded-md p-2.5 bg-white border border-green-200"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="font-semibold text-green-900 truncate">
                      {session.customer_name}
                    </div>
                    <Badge variant="outline" className="bg-green-100 text-green-800 border-green-300 text-xs shrink-0">
                      {session.court_name}
                    </Badge>
                  </div>
                  
                  <div className="text-xs text-green-700 space-y-0.5">
                    <div className="flex gap-4">
                      <span className="font-mono">{session.start_time} - {session.end_time}</span>
                      <span className="font-mono font-medium">{session.booking_ref}</span>
                    </div>
                    
                    {session.special_notes && (
                      <div className="text-green-600 italic truncate">
                        "{session.special_notes}"
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="text-right shrink-0">
                  <div className="flex items-center gap-1 text-green-700">
                    <Timer className="w-3.5 h-3.5" />
                    <span className="font-bold text-base">
                      {formatRemainingTime(session.remaining_minutes)}
                    </span>
                  </div>
                  <div className="text-xs text-green-600">
                    left
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
});

export default ActiveSessions;