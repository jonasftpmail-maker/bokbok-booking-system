import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Clock, Plus, Trash2, CheckCircle, Wrench } from 'lucide-react';
import { useAvailability, useQueryInvalidation } from '@/hooks/useOptimizedQueries';
import { formatDateForDatabase, getThailandToday } from '@/utils/dateUtils';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

interface AvailabilityGridProps {
  courts: any[];
}

interface SelectedSlot {
  courtId: number;
  timeSlot: string;
  courtName: string;
}

const AvailabilityGrid = ({ courts }: AvailabilityGridProps) => {
  const [selectedDate, setSelectedDate] = useState<Date>(getThailandToday());
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [selectedSlots, setSelectedSlots] = useState<SelectedSlot[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    type: 'book' | 'cancel' | 'batch' | 'maintenance' | 'batch-maintenance';
    courtId?: number;
    timeSlot?: string;
    bookingId?: string;
    courtName?: string;
    customerName?: string;
  }>({ open: false, type: 'book' });
  
  const { data: availabilityData, isLoading, isFetching } = useAvailability(selectedDate);
  const { invalidateBookings } = useQueryInvalidation();
  const { user } = useAuth();
  const { toast } = useToast();

  const generateTimeSlots = () => {
    const slots = [];
    for (let hour = 6; hour <= 22; hour++) {
      const time = `${hour.toString().padStart(2, '0')}:00`;
      slots.push({ time, displayTime: time });
    }
    return slots;
  };

  const getSlotStatus = (courtId: number, timeSlot: string) => {
    if (!availabilityData?.bookings || courts.length === 0) {
      return { status: 'unavailable' };
    }

    // Check if this slot is in the past for today
    const today = new Date();
    const isToday = selectedDate.toDateString() === today.toDateString();
    if (isToday) {
      const [hours] = timeSlot.split(':').map(Number);
      const currentHour = today.getHours();
      const currentMinute = today.getMinutes();
      
      if (hours < currentHour || (hours === currentHour && currentMinute > 0)) {
        return { status: 'past' };
      }
    }

    // Check for bookings
    const bookings = availabilityData.bookings;
    for (const booking of bookings) {
      if (booking.is_multi_slot_booking && booking.court_ids && booking.time_slots) {
        // Handle multi-slot bookings
        for (let i = 0; i < booking.court_ids.length; i++) {
          const bookingCourtId = booking.court_ids[i];
          const bookingTimeSlot = booking.time_slots[i];
          if (bookingCourtId === courtId && bookingTimeSlot?.substring(0, 5) === timeSlot) {
            const customerName = booking.profiles?.full_name || booking.profiles?.email || 'Unknown';
            const isMaintenance = booking.booking_type === 'maintenance';
            return { 
              status: isMaintenance ? 'maintenance' : (booking.status === 'confirmed' ? 'booked' : 'reserved'),
              customerName: isMaintenance ? 'Maintenance' : customerName,
              bookingRef: booking.booking_ref,
              bookingId: booking.id,
              userId: booking.user_id,
              isMaintenance
            };
          }
        }
      } else {
        // Handle single bookings
        if (booking.court_id === courtId && booking.time_slot?.substring(0, 5) === timeSlot) {
          const customerName = booking.profiles?.full_name || booking.profiles?.email || 'Unknown';
          const isMaintenance = booking.booking_type === 'maintenance';
          return { 
            status: isMaintenance ? 'maintenance' : (booking.status === 'confirmed' ? 'booked' : 'reserved'),
            customerName: isMaintenance ? 'Maintenance' : customerName,
            bookingRef: booking.booking_ref,
            bookingId: booking.id,
            userId: booking.user_id,
            isMaintenance
          };
        }
      }
    }

    // Check if court is available
    const court = courts.find(c => c.id === courtId);
    return { status: court?.available ? 'available' : 'unavailable' };
  };

  const isSlotSelected = (courtId: number, timeSlot: string) => {
    return selectedSlots.some(slot => slot.courtId === courtId && slot.timeSlot === timeSlot);
  };

  const handleSlotClick = (courtId: number, timeSlot: string, slotData: any) => {
    if (!user) return;

    const court = courts.find(c => c.id === courtId);
    
    if (slotData.status === 'available') {
      if (multiSelectMode) {
        // Handle multi-select mode
        const isSelected = isSlotSelected(courtId, timeSlot);
        if (isSelected) {
          // Remove from selection
          setSelectedSlots(prev => prev.filter(slot => 
            !(slot.courtId === courtId && slot.timeSlot === timeSlot)
          ));
        } else {
          // Add to selection
          setSelectedSlots(prev => [...prev, {
            courtId,
            timeSlot,
            courtName: court?.name || `Court ${courtId}`
          }]);
        }
      } else if (maintenanceMode) {
        // Single maintenance mode
        setConfirmDialog({
          open: true,
          type: 'maintenance',
          courtId,
          timeSlot,
          courtName: court?.name || `Court ${courtId}`
        });
      } else {
        // Single booking mode
        setConfirmDialog({
          open: true,
          type: 'book',
          courtId,
          timeSlot,
          courtName: court?.name || `Court ${courtId}`
        });
      }
    } else if ((slotData.status === 'booked' || slotData.status === 'reserved' || slotData.status === 'maintenance') && slotData.userId === user.id) {
      // Show cancel confirmation only if booking belongs to admin
      setConfirmDialog({
        open: true,
        type: 'cancel',
        courtId,
        timeSlot,
        bookingId: slotData.bookingId,
        courtName: court?.name || `Court ${courtId}`,
        customerName: slotData.customerName
      });
    }
  };

  const handleBatchBooking = () => {
    if (selectedSlots.length === 0) return;
    
    setConfirmDialog({
      open: true,
      type: maintenanceMode ? 'batch-maintenance' : 'batch'
    });
  };

  const clearSelection = () => {
    setSelectedSlots([]);
  };

  const toggleMultiSelectMode = () => {
    setMultiSelectMode(!multiSelectMode);
    setSelectedSlots([]);
  };

  const toggleMaintenanceMode = () => {
    setMaintenanceMode(!maintenanceMode);
    setSelectedSlots([]);
  };

  const handleBookSlot = async () => {
    if (!user || !confirmDialog.courtId || !confirmDialog.timeSlot) return;

    try {
      // Get the court price for this time slot
      const targetDay = selectedDate.getDay() === 0 ? 7 : selectedDate.getDay();
      const { data: priceData } = await supabase
        .rpc('get_court_price', {
          _court_id: confirmDialog.courtId,
          _time: confirmDialog.timeSlot,
          _day_of_week: targetDay
        });

      const totalAmount = priceData || 0;

      // Create booking for admin
      const { error } = await supabase
        .from('bookings')
        .insert({
          user_id: user.id,
          court_id: confirmDialog.courtId,
          booking_date: formatDateForDatabase(selectedDate),
          time_slot: confirmDialog.timeSlot,
          total_amount: totalAmount,
          original_amount: totalAmount,
          player_count: 2,
          status: 'confirmed', // Admin bookings are automatically confirmed
          is_multi_slot_booking: false,
          court_ids: [confirmDialog.courtId],
          time_slots: [confirmDialog.timeSlot]
        });

      if (error) throw error;

      toast({
        title: "Booking Created",
        description: `Successfully booked ${confirmDialog.courtName} at ${confirmDialog.timeSlot}`,
      });

      invalidateBookings();
      setConfirmDialog({ open: false, type: 'book' });
    } catch (error: any) {
      toast({
        title: "Booking Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleBatchBookSlots = async () => {
    if (!user || selectedSlots.length === 0) return;

    try {
      // Calculate total amount for all selected slots
      let totalAmount = 0;
      const courtIds = [];
      const timeSlots = [];
      const targetDay = selectedDate.getDay() === 0 ? 7 : selectedDate.getDay();

      for (const slot of selectedSlots) {
        const { data: priceData } = await supabase
          .rpc('get_court_price', {
            _court_id: slot.courtId,
            _time: slot.timeSlot,
            _day_of_week: targetDay
          });
        
        totalAmount += priceData || 0;
        courtIds.push(slot.courtId);
        timeSlots.push(slot.timeSlot);
      }

      // Create a single booking with multiple slots
      const { error } = await supabase
        .from('bookings')
        .insert({
          user_id: user.id,
          court_id: selectedSlots[0].courtId, // Use first court for backwards compatibility
          booking_date: formatDateForDatabase(selectedDate),
          time_slot: selectedSlots[0].timeSlot, // Use first time slot for backwards compatibility
          total_amount: totalAmount,
          original_amount: totalAmount,
          player_count: 2,
          status: 'confirmed', // Admin bookings are automatically confirmed
          is_multi_slot_booking: true,
          court_ids: courtIds,
          time_slots: timeSlots
        });

      if (error) throw error;

      toast({
        title: "Multi-Slot Booking Created",
        description: `Successfully booked ${selectedSlots.length} slots across ${new Set(courtIds).size} court(s)`,
      });

      invalidateBookings();
      setSelectedSlots([]);
      setMultiSelectMode(false);
      setConfirmDialog({ open: false, type: 'book' });
    } catch (error: any) {
      toast({
        title: "Booking Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleCancelBooking = async () => {
    const bookingId = confirmDialog.bookingId;
    if (!bookingId) return;

    try {
      const { data, error } = await supabase
        .from('bookings')
        .delete()
        .eq('id', bookingId)
        .select('id');

      if (error) throw error;

      // If no rows were deleted (e.g., RLS or no match), fall back to status update
      if (!data || data.length === 0) {
        const { data: updated, error: updateError } = await supabase
          .from('bookings')
          .update({ status: 'cancelled' })
          .eq('id', bookingId)
          .select('id');
        if (updateError) throw updateError;
        if (!updated || updated.length === 0) throw new Error('Cancellation failed: no matching booking found.');
      }

      toast({
        title: "Booking Cancelled",
        description: `Successfully cancelled booking for ${confirmDialog.courtName} at ${confirmDialog.timeSlot}`,
      });

      invalidateBookings();
      setConfirmDialog({ open: false, type: 'book' });
    } catch (error: any) {
      toast({
        title: "Cancellation Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleMaintenanceBlock = async () => {
    if (!user || !confirmDialog.courtId || !confirmDialog.timeSlot) return;

    try {
      // Create maintenance block (no price calculation needed)
      const { error } = await supabase
        .from('bookings')
        .insert({
          user_id: user.id,
          court_id: confirmDialog.courtId,
          booking_date: formatDateForDatabase(selectedDate),
          time_slot: confirmDialog.timeSlot,
          total_amount: 0, // No revenue for maintenance
          original_amount: 0,
          player_count: 0,
          status: 'confirmed',
          booking_type: 'maintenance',
          is_multi_slot_booking: false,
          court_ids: [confirmDialog.courtId],
          time_slots: [confirmDialog.timeSlot],
          special_notes: 'Maintenance block created by admin'
        });

      if (error) throw error;

      toast({
        title: "Maintenance Block Created",
        description: `Successfully blocked ${confirmDialog.courtName} at ${confirmDialog.timeSlot} for maintenance`,
      });

      invalidateBookings();
      setConfirmDialog({ open: false, type: 'book' });
    } catch (error: any) {
      toast({
        title: "Maintenance Block Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleBatchMaintenanceBlock = async () => {
    if (!user || selectedSlots.length === 0) return;

    try {
      const courtIds = [];
      const timeSlots = [];

      for (const slot of selectedSlots) {
        courtIds.push(slot.courtId);
        timeSlots.push(slot.timeSlot);
      }

      // Create a single maintenance block with multiple slots
      const { error } = await supabase
        .from('bookings')
        .insert({
          user_id: user.id,
          court_id: selectedSlots[0].courtId,
          booking_date: formatDateForDatabase(selectedDate),
          time_slot: selectedSlots[0].timeSlot,
          total_amount: 0, // No revenue for maintenance
          original_amount: 0,
          player_count: 0,
          status: 'confirmed',
          booking_type: 'maintenance',
          is_multi_slot_booking: true,
          court_ids: courtIds,
          time_slots: timeSlots,
          special_notes: 'Multi-slot maintenance block created by admin'
        });

      if (error) throw error;

      toast({
        title: "Maintenance Blocks Created",
        description: `Successfully blocked ${selectedSlots.length} slots across ${new Set(courtIds).size} court(s) for maintenance`,
      });

      invalidateBookings();
      setSelectedSlots([]);
      setMaintenanceMode(false);
      setConfirmDialog({ open: false, type: 'book' });
    } catch (error: any) {
      toast({
        title: "Maintenance Block Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  // Generate a unique color for each booking based on booking reference
  const getBookingColor = (bookingRef: string) => {
    const colors = [
      'bg-blue-500 text-white',
      'bg-purple-500 text-white', 
      'bg-pink-500 text-white',
      'bg-indigo-500 text-white',
      'bg-cyan-500 text-white',
      'bg-emerald-500 text-white',
      'bg-orange-500 text-white',
      'bg-red-500 text-white',
      'bg-teal-500 text-white',
      'bg-violet-500 text-white',
      'bg-rose-500 text-white',
      'bg-amber-500 text-white',
      'bg-lime-500 text-white',
      'bg-sky-500 text-white',
      'bg-fuchsia-500 text-white'
    ];
    
    // Create a simple hash from the booking reference
    let hash = 0;
    for (let i = 0; i < bookingRef.length; i++) {
      const char = bookingRef.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    
    // Use absolute value and modulo to get a consistent color index
    const colorIndex = Math.abs(hash) % colors.length;
    return colors[colorIndex];
  };

  const getBadgeProps = (status: string, customerName?: string, bookingRef?: string) => {
    switch (status) {
      case 'available':
        return { variant: 'default' as const, className: 'bg-green-500 text-white', text: 'Available' };
      case 'booked':
        return { 
          variant: 'secondary' as const, 
          className: bookingRef ? getBookingColor(bookingRef) : 'bg-red-500 text-white', 
          text: customerName || 'Booked',
          title: customerName ? `${customerName} (${bookingRef || 'N/A'})` : 'Booked'
        };
      case 'reserved':
        return { 
          variant: 'secondary' as const, 
          className: bookingRef ? `${getBookingColor(bookingRef)} opacity-75` : 'bg-yellow-500 text-white opacity-75', 
          text: customerName ? `${customerName} (Pending)` : 'Reserved',
          title: customerName ? `${customerName} - Payment Pending (${bookingRef || 'N/A'})` : 'Reserved'
        };
      case 'maintenance':
        return { 
          variant: 'secondary' as const, 
          className: 'bg-orange-500 text-white', 
          text: '🔧 Maintenance',
          title: 'Maintenance Block'
        };
      case 'past':
        return { variant: 'secondary' as const, className: 'bg-gray-400 text-white', text: 'Past' };
      default:
        return { variant: 'secondary' as const, className: 'bg-gray-400 text-white', text: 'Unavailable' };
    }
  };

  if (isLoading || isFetching) {
    return <div className="flex justify-center p-8">Loading availability...</div>;
  }

  const timeSlots = generateTimeSlots();
  const dateKey = formatDateForDatabase(selectedDate);

  return (
    <>
      <div className="flex flex-col xl:grid xl:grid-cols-4 gap-6" key={dateKey}>
        <Card className="xl:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Select Date
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && setSelectedDate(date)}
              className="rounded-md border-0 w-full"
              classNames={{
                months: "flex w-full flex-col space-y-4",
                month: "space-y-4 w-full",
                table: "w-full border-collapse",
                head_row: "flex w-full",
                head_cell: "text-muted-foreground rounded-md w-full font-normal text-xs sm:text-sm flex-1 text-center",
                row: "flex w-full mt-2",
                cell: "flex-1 text-center text-xs sm:text-sm p-0 relative",
                day: "h-8 w-full p-0 font-normal aria-selected:opacity-100 text-xs sm:text-sm",
                nav_button: "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100"
              }}
            />
          </CardContent>
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>
                Availability Grid - {selectedDate.toLocaleDateString()}
              </CardTitle>
              <div className="flex items-center gap-2">
                 {(multiSelectMode || maintenanceMode) && (
                   <>
                     <span className="text-sm text-gray-600">
                       {selectedSlots.length} selected
                     </span>
                     {selectedSlots.length > 0 && (
                       <>
                         <Button 
                           size="sm" 
                           onClick={handleBatchBooking}
                           className={maintenanceMode ? "bg-orange-600 hover:bg-orange-700" : "bg-green-600 hover:bg-green-700"}
                         >
                            {maintenanceMode ? (
                              <>
                                <Wrench className="w-4 h-4 mr-1" />
                                Reserve Slots
                              </>
                            ) : (
                              <>
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Book Selected
                              </>
                            )}
                         </Button>
                         <Button 
                           size="sm" 
                           variant="outline" 
                           onClick={clearSelection}
                         >
                           <Trash2 className="w-4 h-4 mr-1" />
                           Clear
                         </Button>
                       </>
                     )}
                   </>
                 )}
                 <Button 
                   size="sm" 
                   variant={maintenanceMode ? "default" : "outline"} 
                   onClick={toggleMaintenanceMode}
                 >
                   <Wrench className="w-4 h-4 mr-1" />
                   {maintenanceMode ? "Exit Reserve mode" : "Reserve mode"}
                 </Button>
                 <Button 
                   size="sm" 
                   variant={multiSelectMode ? "default" : "outline"} 
                   onClick={toggleMultiSelectMode}
                 >
                   <Plus className="w-4 h-4 mr-1" />
                   {multiSelectMode ? "Exit Multi-Select" : "Multi-Select"}
                 </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="text-left p-2 border-b">Time</th>
                    {courts.map(court => (
                      <th key={`${court.id}-${dateKey}`} className="text-center p-2 border-b min-w-[100px]">
                        {court.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {timeSlots.map(slot => (
                    <tr key={`${slot.time}-${dateKey}`}>
                      <td className="p-2 border-b font-medium">{slot.displayTime}</td>
                      {courts.map(court => {
                        const slotData = getSlotStatus(court.id, slot.time);
                        const badgeProps = getBadgeProps(slotData.status, slotData.customerName, slotData.bookingRef);
                        const isSelected = isSlotSelected(court.id, slot.time);
                        
                        // Override styling for selected slots
                        const selectedStyle = isSelected && slotData.status === 'available' 
                          ? 'bg-orange-600 hover:bg-orange-700 text-white' 
                          : badgeProps.className;
                        
                        return (
                          <td key={`${court.id}-${slot.time}-${dateKey}`} className="p-2 border-b text-center">
                            <Badge 
                              variant={badgeProps.variant}
                              className={`${selectedStyle} ${
                                isSelected ? 'ring-2 ring-blue-500 ring-offset-1' : ''
                              } ${
                                multiSelectMode && slotData.status === 'available' ? 'cursor-pointer hover:ring-2 hover:ring-blue-300' : 'cursor-pointer hover:opacity-80'
                              } text-xs px-2 py-1 max-w-[120px] truncate leading-tight rounded-none transition-all`}
                              title={badgeProps.title || badgeProps.text}
                              onClick={() => handleSlotClick(court.id, slot.time, slotData)}
                            >
                              {badgeProps.text}
                            </Badge>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Booking Confirmation Dialog */}
      <AlertDialog open={confirmDialog.open && confirmDialog.type === 'book'} onOpenChange={(open) => !open && setConfirmDialog({ open: false, type: 'book' })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Book this slot as {user?.email}?</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to book {confirmDialog.courtName} at {confirmDialog.timeSlot} on {selectedDate.toLocaleDateString()}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>NO</AlertDialogCancel>
            <AlertDialogAction onClick={handleBookSlot}>YES</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Batch Booking Confirmation Dialog */}
      <AlertDialog open={confirmDialog.open && confirmDialog.type === 'batch'} onOpenChange={(open) => !open && setConfirmDialog({ open: false, type: 'book' })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Book Multiple Slots?</AlertDialogTitle>
            <AlertDialogDescription>
              <div className="space-y-2">
                <p>You are about to book {selectedSlots.length} slots as a single booking:</p>
                <div className="max-h-32 overflow-y-auto bg-gray-50 p-2 rounded">
                  {selectedSlots.map((slot, index) => (
                    <div key={index} className="text-sm">
                      {slot.courtName} at {slot.timeSlot}
                    </div>
                  ))}
                </div>
                <p className="text-sm text-gray-600">
                  This will create one booking entry that covers all selected slots.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBatchBookSlots}>Confirm Booking</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={confirmDialog.open && confirmDialog.type === 'cancel'} onOpenChange={(open) => !open && setConfirmDialog({ open: false, type: 'book' })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to cancel the booking for {confirmDialog.courtName} at {confirmDialog.timeSlot} on {selectedDate.toLocaleDateString()}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>NO</AlertDialogCancel>
            <AlertDialogAction onClick={handleCancelBooking} className="bg-red-600 hover:bg-red-700">YES</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Maintenance Block Confirmation Dialog */}
      <AlertDialog open={confirmDialog.open && confirmDialog.type === 'maintenance'} onOpenChange={(open) => !open && setConfirmDialog({ open: false, type: 'book' })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>📅 Reserve Slots</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to reserve {confirmDialog.courtName} at {confirmDialog.timeSlot} on {selectedDate.toLocaleDateString()}.
              <br />
              <span className="text-sm text-gray-600 mt-2 block">This will reserve the slot for special use.</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleMaintenanceBlock} className="bg-orange-600 hover:bg-orange-700">
              Reserve Slots
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Batch Maintenance Block Confirmation Dialog */}
      <AlertDialog open={confirmDialog.open && confirmDialog.type === 'batch-maintenance'} onOpenChange={(open) => !open && setConfirmDialog({ open: false, type: 'book' })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>📅 Reserve Multiple Slots</AlertDialogTitle>
            <AlertDialogDescription>
              <div className="space-y-2">
                <p>You are about to reserve {selectedSlots.length} slots:</p>
                <div className="max-h-32 overflow-y-auto bg-gray-50 p-2 rounded">
                  {selectedSlots.map((slot, index) => (
                    <div key={index} className="text-sm">
                      {slot.courtName} at {slot.timeSlot}
                    </div>
                  ))}
                </div>
                <p className="text-sm text-gray-600">
                  These slots will be reserved for special use.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBatchMaintenanceBlock} className="bg-orange-600 hover:bg-orange-700">
              Reserve Slots
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default AvailabilityGrid;