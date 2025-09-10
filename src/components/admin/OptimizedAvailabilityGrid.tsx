import { useState, memo, useCallback, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Clock, Plus, Trash2, CheckCircle, Wrench, StickyNote } from 'lucide-react';
import { useAdminAvailability, useSlotStatusCalculation, useBookingColors, useAdminQueryInvalidation } from '@/hooks/useAdminOptimizedQueries';
import { formatDateForDatabase, getThailandToday } from '@/utils/dateUtils';
import { useAuth } from '@/hooks/useAuth';
import { useUserRole } from '@/hooks/useUserRole';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { BookingNotesDialog } from './BookingNotesDialog';

interface AvailabilityGridProps {
  courts: any[];
}

interface SelectedSlot {
  courtId: number;
  timeSlot: string;
  courtName: string;
}

// Memoized time slot cell component
const TimeSlotCell = memo(({ 
  courtId, 
  timeSlot, 
  slotData, 
  isSelected,
  onClick,
  onNotesClick,
  getBookingColor 
}: {
  courtId: number;
  timeSlot: string;
  slotData: any;
  isSelected: boolean;
  onClick: () => void;
  onNotesClick?: () => void;
  getBookingColor: (ref: string) => string;
}) => {
  const badgeProps = useMemo(() => {
    switch (slotData.status) {
      case 'available':
        return { variant: 'default' as const, className: 'bg-green-500 text-white', text: 'Available' };
      case 'booked':
        return { 
          variant: 'secondary' as const, 
          className: slotData.bookingRef ? getBookingColor(slotData.bookingRef) : 'bg-red-500 text-white', 
          text: slotData.customerName || 'Booked',
          title: slotData.customerName ? `${slotData.customerName} (${slotData.bookingRef || 'N/A'})` : 'Booked'
        };
      case 'reserved':
        return { 
          variant: 'secondary' as const, 
          className: slotData.bookingRef ? `${getBookingColor(slotData.bookingRef)} opacity-75` : 'bg-yellow-500 text-white opacity-75', 
          text: slotData.customerName ? `${slotData.customerName} (Pending)` : 'Reserved',
          title: slotData.customerName ? `${slotData.customerName} - Payment Pending (${slotData.bookingRef || 'N/A'})` : 'Reserved'
        };
      case 'maintenance':
        return { 
          variant: 'secondary' as const, 
          className: 'bg-orange-500 text-white', 
          text: 'Reserved',
          title: 'Reserved Block'
        };
      case 'past':
        return { variant: 'secondary' as const, className: 'bg-gray-400 text-white', text: 'Past' };
      default:
        return { variant: 'secondary' as const, className: 'bg-gray-400 text-white', text: 'Unavailable' };
    }
  }, [slotData, getBookingColor]);

  const hasNotes = slotData.notes && typeof slotData.notes === 'string' && slotData.notes.trim().length > 0;
  const notesTooltip = hasNotes ? (slotData.notes.length > 50 ? `${slotData.notes.substring(0, 47)}...` : slotData.notes) : null;
  

  return (
    <td 
      key={`${courtId}-${timeSlot}`} 
      className={`p-2 border-b cursor-pointer min-w-[100px] ${isSelected ? 'bg-blue-100' : ''}`}
      onClick={onClick}
    >
      <div className="relative">
        <Badge 
          variant={badgeProps.variant}
          className={`w-full justify-center text-xs ${badgeProps.className}`}
          title={badgeProps.title}
        >
          <span className="flex items-center justify-center gap-1">
            {badgeProps.text}
            {hasNotes && (slotData.status === 'booked' || slotData.status === 'reserved' || slotData.status === 'maintenance') && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <StickyNote 
                      className="h-3 w-3 ml-1 opacity-75" 
                      onClick={(e) => {
                        e.stopPropagation();
                        onNotesClick?.();
                      }}
                    />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="max-w-xs">{notesTooltip}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </span>
        </Badge>
      </div>
    </td>
  );
});

TimeSlotCell.displayName = 'TimeSlotCell';

const OptimizedAvailabilityGrid = memo(({ courts }: AvailabilityGridProps) => {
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
  
  const [notesDialog, setNotesDialog] = useState<{
    open: boolean;
    bookingId: string;
    notes: string;
    customerName: string;
    bookingRef: string;
    bookingType?: string;
    status?: string;
    totalAmount?: number;
    refundAmount?: number;
    refundStatus?: string;
    refundReason?: string;
  } | null>(null);
  
  const { data: availabilityData, isLoading, isFetching, error } = useAdminAvailability(selectedDate);
  const { invalidateAdminAvailability, invalidateAllAdminData } = useAdminQueryInvalidation();
  const { user } = useAuth();
  const { isAdmin } = useUserRole();
  const { toast } = useToast();

  // Memoized calculations
  const getSlotStatus = useSlotStatusCalculation(
    availabilityData?.bookings || [], 
    availabilityData?.courts || courts
  );
  const getBookingColor = useBookingColors();

  const timeSlots = useMemo(() => {
    const slots = [];
    for (let hour = 6; hour <= 22; hour++) {
      const time = `${hour.toString().padStart(2, '0')}:00`;
      slots.push({ time, displayTime: time });
    }
    return slots;
  }, []);

  const isSlotSelected = useCallback((courtId: number, timeSlot: string) => {
    return selectedSlots.some(slot => slot.courtId === courtId && slot.timeSlot === timeSlot);
  }, [selectedSlots]);

  const handleSlotClick = useCallback((courtId: number, timeSlot: string, slotData: any) => {
    if (!user) return;

    const court = courts.find(c => c.id === courtId);
    
    if (slotData.status === 'available') {
      if (multiSelectMode) {
        const isSelected = isSlotSelected(courtId, timeSlot);
        if (isSelected) {
          setSelectedSlots(prev => prev.filter(slot => 
            !(slot.courtId === courtId && slot.timeSlot === timeSlot)
          ));
        } else {
          setSelectedSlots(prev => [...prev, {
            courtId,
            timeSlot,
            courtName: court?.name || `Court ${courtId}`
          }]);
        }
      } else if (maintenanceMode) {
        setConfirmDialog({
          open: true,
          type: 'maintenance',
          courtId,
          timeSlot,
          courtName: court?.name || `Court ${courtId}`
        });
      } else {
        setConfirmDialog({
          open: true,
          type: 'book',
          courtId,
          timeSlot,
          courtName: court?.name || `Court ${courtId}`
        });
      }
    } else if ((slotData.status === 'booked' || slotData.status === 'reserved' || slotData.status === 'maintenance') && (slotData.userId === user.id || isAdmin)) {
      // Open notes dialog for booked slots instead of immediate cancel
      if (slotData.bookingId) {
        setNotesDialog({
          open: true,
          bookingId: slotData.bookingId,
          notes: slotData.notes || '',
          customerName: slotData.customerName || 'Unknown',
          bookingRef: slotData.bookingRef || 'N/A',
          bookingType: slotData.bookingType,
          status: slotData.bookingStatus,
          totalAmount: slotData.totalAmount || 0,
          refundAmount: slotData.refundAmount || 0,
          refundStatus: slotData.refundStatus || 'none',
          refundReason: slotData.refundReason || ''
        });
      }
    }
  }, [user, courts, multiSelectMode, maintenanceMode, isSlotSelected]);

  const handleBookSlot = async () => {
    if (!user || !confirmDialog.courtId || !confirmDialog.timeSlot) return;

    try {
      const targetDay = selectedDate.getDay() === 0 ? 7 : selectedDate.getDay();
      const { data: priceData } = await supabase
        .rpc('get_court_price', {
          _court_id: confirmDialog.courtId,
          _time: confirmDialog.timeSlot,
          _day_of_week: targetDay
        });

      const totalAmount = priceData || 0;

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
          status: 'confirmed',
          is_multi_slot_booking: false,
          court_ids: [confirmDialog.courtId],
          time_slots: [confirmDialog.timeSlot]
        });

      if (error) throw error;

      toast({
        title: "Booking Created",
        description: `Successfully booked ${confirmDialog.courtName} at ${confirmDialog.timeSlot}`,
      });

      invalidateAdminAvailability(selectedDate);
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

      const { error } = await supabase
        .from('bookings')
        .insert({
          user_id: user.id,
          court_id: selectedSlots[0].courtId,
          booking_date: formatDateForDatabase(selectedDate),
          time_slot: selectedSlots[0].timeSlot,
          total_amount: totalAmount,
          original_amount: totalAmount,
          player_count: 2,
          status: 'confirmed',
          is_multi_slot_booking: true,
          court_ids: courtIds,
          time_slots: timeSlots
        });

      if (error) throw error;

      toast({
        title: "Multi-Slot Booking Created",
        description: `Successfully booked ${selectedSlots.length} slots across ${new Set(courtIds).size} court(s)`,
      });

      invalidateAdminAvailability(selectedDate);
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
    if (!confirmDialog.bookingId) return;

    try {
      const bookingId = confirmDialog.bookingId;
      const { data, error } = await supabase
        .from('bookings')
        .delete()
        .eq('id', bookingId)
        .select('id');

      if (error) throw error;

      // If no rows were deleted, fall back to status update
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

      invalidateAdminAvailability(selectedDate);
      setConfirmDialog({ open: false, type: 'book' });
    } catch (error: any) {
      toast({
        title: "Cancellation Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleCancelBookingFromNotes = async (bookingId: string) => {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .delete()
        .eq('id', bookingId)
        .select('id');

      if (error) throw error;

      // If no rows were deleted, fall back to status update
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
        description: "Booking has been successfully cancelled",
      });

      invalidateAdminAvailability(selectedDate);
      setNotesDialog(null);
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
      const { error } = await supabase
        .from('bookings')
        .insert({
          user_id: user.id,
          court_id: confirmDialog.courtId,
          booking_date: formatDateForDatabase(selectedDate),
          time_slot: confirmDialog.timeSlot,
          total_amount: 0,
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

      invalidateAdminAvailability(selectedDate);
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

      const { error } = await supabase
        .from('bookings')
        .insert({
          user_id: user.id,
          court_id: selectedSlots[0].courtId,
          booking_date: formatDateForDatabase(selectedDate),
          time_slot: selectedSlots[0].timeSlot,
          total_amount: 0,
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

      invalidateAdminAvailability(selectedDate);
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

  // Utility functions
  const handleBatchBooking = () => {
    if (selectedSlots.length === 0) return;
    setConfirmDialog({
      open: true,
      type: maintenanceMode ? 'batch-maintenance' : 'batch'
    });
  };

  const clearSelection = () => setSelectedSlots([]);
  const toggleMultiSelectMode = () => {
    setMultiSelectMode(!multiSelectMode);
    setSelectedSlots([]);
  };
  const toggleMaintenanceMode = () => {
    setMaintenanceMode(!maintenanceMode);
    setSelectedSlots([]);
  };

  // Force cache refresh function for debugging
  const forceRefresh = () => {
    console.log('🔄 Forcing complete cache refresh...');
    invalidateAllAdminData();
  };

  const handleNotesClick = useCallback((bookingId: string, notes: string, customerName: string, bookingRef: string) => {
    setNotesDialog({
      open: true,
      bookingId,
      notes: notes || '',
      customerName: customerName || 'Unknown',
      bookingRef: bookingRef || 'N/A',
      totalAmount: 0,
      refundAmount: 0,
      refundStatus: 'none',
      refundReason: ''
    });
  }, []);

  const handleNotesUpdated = useCallback(() => {
    invalidateAdminAvailability(selectedDate);
  }, [invalidateAdminAvailability, selectedDate]);

  // Loading state with better skeleton
  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <Skeleton className="h-8 w-64" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-8 w-32" />
          </div>
        </div>
        <div className="grid grid-cols-4 gap-6">
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-32" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
          <Card className="col-span-3">
            <CardHeader>
              <Skeleton className="h-6 w-48" />
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {Array(8).fill(0).map((_, i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="text-center text-red-600">
            Error loading availability data. Please try refreshing the page.
          </div>
        </CardContent>
      </Card>
    );
  }

  const dateKey = formatDateForDatabase(selectedDate);
  const currentCourts = availabilityData?.courts || courts;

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
                {isFetching && <span className="ml-2 text-xs text-gray-500">(updating...)</span>}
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
                              Block for Maintenance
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
                <Button 
                  onClick={forceRefresh} 
                  variant="outline" 
                  size="sm"
                >
                  🔄 Force Refresh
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
                    {currentCourts.map(court => (
                      <th key={`${court.id}-${dateKey}`} className="text-center p-2 border-b min-w-[100px]">
                        {court.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {timeSlots.map(({ time }) => (
                    <tr key={`${time}-${dateKey}`}>
                      <td className="p-2 border-b font-medium text-gray-700 bg-gray-50">
                        {time}
                      </td>
                      {currentCourts.map(court => {
                        const slotData = getSlotStatus(court.id, time, selectedDate);
                        const isSelected = isSlotSelected(court.id, time);
                        
                        return (
                          <TimeSlotCell
                            key={`${court.id}-${time}-${dateKey}`}
                            courtId={court.id}
                            timeSlot={time}
                            slotData={slotData}
                            isSelected={isSelected}
                            onClick={() => handleSlotClick(court.id, time, slotData)}
                            onNotesClick={slotData.bookingId ? () => handleNotesClick(slotData.bookingId, slotData.notes, slotData.customerName, slotData.bookingRef) : undefined}
                            getBookingColor={getBookingColor}
                          />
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

      {/* Confirmation Dialogs */}
      <AlertDialog open={confirmDialog.open} onOpenChange={(open) => setConfirmDialog({ ...confirmDialog, open })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmDialog.type === 'book' ? 'Confirm Booking' :
               confirmDialog.type === 'cancel' ? 'Cancel Booking' :
               confirmDialog.type === 'batch' ? 'Confirm Batch Booking' :
               confirmDialog.type === 'maintenance' ? (maintenanceMode ? '🔧 Block for Maintenance' : '📅 Reserve Slots') :
               (maintenanceMode ? '🔧 Block Multiple Slots for Maintenance' : '📅 Reserve Multiple Slots')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDialog.type === 'book' 
                ? `Create a booking for ${confirmDialog.courtName} at ${confirmDialog.timeSlot}?`
                : confirmDialog.type === 'cancel'
                ? `Cancel the booking for ${confirmDialog.customerName} at ${confirmDialog.courtName} (${confirmDialog.timeSlot})?`
                : confirmDialog.type === 'batch'
                ? `Create bookings for ${selectedSlots.length} selected time slots?`
                : confirmDialog.type === 'maintenance'
                ? maintenanceMode 
                  ? `Block ${confirmDialog.courtName} at ${confirmDialog.timeSlot} for maintenance?`
                  : `Reserve ${confirmDialog.courtName} at ${confirmDialog.timeSlot}?`
                : maintenanceMode
                ? `Block ${selectedSlots.length} selected time slots for maintenance?`
                : `Reserve ${selectedSlots.length} selected time slots?`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={
                confirmDialog.type === 'book' ? handleBookSlot :
                confirmDialog.type === 'cancel' ? handleCancelBooking :
                confirmDialog.type === 'batch' ? handleBatchBookSlots :
                confirmDialog.type === 'maintenance' ? handleMaintenanceBlock :
                handleBatchMaintenanceBlock
              }
            >
              {confirmDialog.type === 'maintenance' 
                ? (maintenanceMode ? 'Block for Maintenance' : 'Reserve Slots')
                : confirmDialog.type === 'batch-maintenance'
                ? (maintenanceMode ? 'Block for Maintenance' : 'Reserve Slots')
                : 'Confirm'
              }
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Booking Notes Dialog */}
      {notesDialog && (
        <BookingNotesDialog
          isOpen={notesDialog.open}
          onClose={() => setNotesDialog(null)}
          bookingId={notesDialog.bookingId}
          initialNotes={notesDialog.notes}
          customerName={notesDialog.customerName}
          bookingRef={notesDialog.bookingRef}
          onNotesUpdated={handleNotesUpdated}
          onCancelBooking={handleCancelBookingFromNotes}
          bookingType={notesDialog.bookingType}
          status={notesDialog.status}
          totalAmount={notesDialog.totalAmount || 0}
          refundAmount={notesDialog.refundAmount || 0}
          refundStatus={notesDialog.refundStatus || 'none'}
          refundReason={notesDialog.refundReason || ''}
        />
      )}
    </>
  );
});

OptimizedAvailabilityGrid.displayName = 'OptimizedAvailabilityGrid';

export default OptimizedAvailabilityGrid;
