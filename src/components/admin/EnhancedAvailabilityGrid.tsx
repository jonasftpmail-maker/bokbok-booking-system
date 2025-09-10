import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Clock, Plus, Trash2, CheckCircle, Wrench, Users, CreditCard, Calendar as CalendarIcon, Check } from 'lucide-react';
import { useAvailability, useQueryInvalidation } from '@/hooks/useOptimizedQueries';
import { useQueryClient } from '@tanstack/react-query';
import { useOpenPlaySettings, usePOSSettings } from '@/hooks/useSystemSettings';
import { formatDateForDatabase, getThailandToday } from '@/utils/dateUtils';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

interface EnhancedAvailabilityGridProps {
  courts: any[];
}

interface SelectedSlot {
  courtId: number;
  timeSlot: string;
  courtName: string;
}

type BookingMode = 'regular' | 'open_play' | 'pos_booking' | 'maintenance';

const EnhancedAvailabilityGrid = ({ courts }: EnhancedAvailabilityGridProps) => {
  const [selectedDate, setSelectedDate] = useState<Date>(getThailandToday());
  const [bookingMode, setBookingMode] = useState<BookingMode>('regular');
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedSlots, setSelectedSlots] = useState<SelectedSlot[]>([]);
  const [notesInput, setNotesInput] = useState('');
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [editPlayerCount, setEditPlayerCount] = useState<number>(2);
  const [isReclubBooking, setIsReclubBooking] = useState(false);
  
  // Get system settings
  const openPlaySettings = useOpenPlaySettings();
  const posSettings = usePOSSettings();
  const [playerCount, setPlayerCount] = useState<number>(openPlaySettings.defaultPlayers);
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    type: 'book' | 'cancel' | 'batch' | 'maintenance' | 'batch-maintenance' | 'open-play' | 'pos-booking' | 'notes';
    courtId?: number;
    timeSlot?: string;
    bookingId?: string;
    courtName?: string;
    customerName?: string;
    totalAmount?: number;
    currentNotes?: string;
    bookingRef?: string;
    bookingType?: string;
    currentPlayerCount?: number;
  }>({ open: false, type: 'book' });
  
  const { data: availabilityData, isLoading, isFetching } = useAvailability(selectedDate);
  const { invalidateBookings } = useQueryInvalidation();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { toast } = useToast();

  // Initialize notes and player count when the dialog opens with booking data
  useEffect(() => {
    if (confirmDialog.open && confirmDialog.type === 'notes') {
      if (confirmDialog.currentNotes !== undefined) {
        setNotesInput(confirmDialog.currentNotes);
      }
      if (confirmDialog.currentPlayerCount !== undefined) {
        setEditPlayerCount(confirmDialog.currentPlayerCount);
      }
    }
  }, [confirmDialog.open, confirmDialog.type, confirmDialog.currentNotes, confirmDialog.currentPlayerCount]);

  const generateTimeSlots = () => {
    const slots = [];
    for (let hour = 6; hour <= 22; hour++) {
      const time = `${hour.toString().padStart(2, '0')}:00`;
      slots.push({ time, displayTime: time });
    }
    return slots;
  };

  const timeSlots = generateTimeSlots();
  const bookings = availabilityData?.bookings || [];

  const getSlotStatus = (courtId: number, timeSlot: string) => {
    // Check if it's in the past first
    const slotDateTime = new Date(`${formatDateForDatabase(selectedDate)}T${timeSlot}`);
    const now = new Date();
    if (slotDateTime < now) return 'past';
    
    // Normalize time format for comparison (remove seconds if present)
    const normalizeTime = (time: string) => time.substring(0, 5); // Gets "HH:MM" format
    
    const booking = bookings.find(b => {
      const bookingTimeSlot = b.time_slot ? normalizeTime(b.time_slot) : null;
      const normalizedTimeSlot = normalizeTime(timeSlot);
      
      // Check single slot booking
      if (b.court_id === courtId && bookingTimeSlot === normalizedTimeSlot) {
        return true;
      }
      
      // Check multi-slot booking - ensure court and time are paired by index
      if (b.is_multi_slot_booking && b.court_ids && b.time_slots) {
        for (let i = 0; i < b.court_ids.length; i++) {
          if (b.court_ids[i] === courtId && 
              b.time_slots[i] && 
              normalizeTime(b.time_slots[i]) === normalizedTimeSlot) {
            return true;
          }
        }
      }
      
      return false;
    });

    if (!booking) return 'available';
    
    return booking.status || 'booked';
  };

  const getBookingInfo = (courtId: number, timeSlot: string) => {
    // Normalize time format for comparison (remove seconds if present)
    const normalizeTime = (time: string) => time.substring(0, 5); // Gets "HH:MM" format
    
    return bookings.find(b => {
      const bookingTimeSlot = b.time_slot ? normalizeTime(b.time_slot) : null;
      const normalizedTimeSlot = normalizeTime(timeSlot);
      
      // Check single slot booking
      if (b.court_id === courtId && bookingTimeSlot === normalizedTimeSlot) {
        return true;
      }
      
      // Check multi-slot booking - ensure court and time are paired by index
      if (b.is_multi_slot_booking && b.court_ids && b.time_slots) {
        for (let i = 0; i < b.court_ids.length; i++) {
          if (b.court_ids[i] === courtId && 
              b.time_slots[i] && 
              normalizeTime(b.time_slots[i]) === normalizedTimeSlot) {
            return true;
          }
        }
      }
      
      return false;
    });
  };

  const getBookingColor = (booking: any) => {
    if (!booking?.booking_ref) return '';
    
    const colors = [
      'bg-blue-100 text-blue-800',
      'bg-green-100 text-green-800', 
      'bg-purple-100 text-purple-800',
      'bg-yellow-100 text-yellow-800',
      'bg-pink-100 text-pink-800',
      'bg-indigo-100 text-indigo-800',
    ];
    
    const hash = booking.booking_ref.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[hash % colors.length];
  };

  const getBadgeProps = (status: string, booking?: any) => {
    switch (status) {
      case 'available':
        return { variant: 'outline' as const, className: 'bg-green-50 text-green-700 border-green-200' };
      case 'past':
        // Grey styling for both past slots with and without bookings
        if (booking) {
          return { variant: 'secondary' as const, className: 'bg-gray-200 text-gray-800 border-gray-300 font-medium' };
        } else {
          return { variant: 'outline' as const, className: 'bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200 cursor-pointer' };
        }
      case 'maintenance':
        return { variant: 'destructive' as const, className: 'bg-orange-100 text-orange-800 border-orange-200' };
      case 'pending':
        return { variant: 'outline' as const, className: 'bg-yellow-50 text-yellow-700 border-yellow-200' };
      case 'confirmed':
        const colorClass = getBookingColor(booking);
        return { variant: 'outline' as const, className: colorClass };
      default:
        return { variant: 'secondary' as const };
    }
  };

  const formatBookingDisplay = (booking: any) => {
    if (!booking) return '';
    
    // Get customer name from the booking data
    const customerName = booking.profiles?.full_name || 'Unknown Customer';
    
    switch (booking.booking_type) {
      case 'open_play':
        return booking.special_notes || `Open Play - ${booking.player_count_actual || booking.player_count || 'N/A'} players`;
      case 'pos_booking':
        return booking.special_notes ? `POS – ${booking.special_notes}` : 'POS';
      case 'admin':
        return booking.special_notes || 'Reserved';
      default:
        return customerName;
    }
  };

  // Helper function to determine if a booking should be considered "paid"
  // This matches the logic used in revenue calculation
  const isBookingPaid = (booking: any) => {
    if (!booking) return false;
    
    // Debug logging to see what data we're getting
    console.log('isBookingPaid - booking data:', {
      booking_ref: booking.booking_ref,
      payment_confirmed: booking.payment_confirmed,
      booking_type: booking.booking_type,
      status: booking.status,
      total_amount: booking.total_amount
    });
    
    // If payment_confirmed is true, it's paid regardless of booking type
    if (booking.payment_confirmed) {
      console.log('Booking paid via payment_confirmed:', booking.booking_ref);
      return true;
    }
    
    // For customer/open_play bookings: confirmed/completed status with amount > 0
    if (
      ['customer', 'open_play'].includes(booking.booking_type) &&
      ['confirmed', 'completed'].includes(booking.status) &&
      booking.total_amount > 0
    ) {
      console.log('Booking paid via customer/open_play logic:', booking.booking_ref);
      return true;
    }
    
    console.log('Booking NOT paid:', booking.booking_ref);
    return false;
  };

  const handleSlotClick = (courtId: number, timeSlot: string, courtName: string) => {
    const status = getSlotStatus(courtId, timeSlot);
    const booking = getBookingInfo(courtId, timeSlot);

    // Allow clicking on past bookings that have booking data for notes/payment
    if (status === 'past' && booking) {
      setConfirmDialog({
        open: true,
        type: 'notes',
        courtId,
        timeSlot,
        bookingId: booking?.id,
        courtName,
        customerName: booking?.profiles?.full_name || 'Unknown Customer',
        currentNotes: booking?.special_notes || '',
        bookingRef: booking?.booking_ref,
        bookingType: booking?.booking_type,
        currentPlayerCount: (booking as any)?.player_count_actual || (booking as any)?.player_count || 2
      });
      setPaymentConfirmed(booking?.payment_confirmed || false);
      setEditPlayerCount((booking as any)?.player_count_actual || (booking as any)?.player_count || 2);
      return;
    } else if (status === 'past' && !booking) {
      // Allow booking past unbooked slots for walk-in customers
      if (bookingMode === 'maintenance') {
        setConfirmDialog({
          open: true,
          type: 'maintenance',
          courtId,
          timeSlot,
          courtName
        });
      } else if (bookingMode === 'open_play') {
        const totalAmount = playerCount * openPlaySettings.pricePerPlayer;
        setConfirmDialog({
          open: true,
          type: 'open-play',
          courtId,
          timeSlot,
          courtName,
          totalAmount
        });
      } else if (bookingMode === 'pos_booking') {
        setConfirmDialog({
          open: true,
          type: 'pos-booking',
          courtId,
          timeSlot,
          courtName
        });
      } else {
        setConfirmDialog({
          open: true,
          type: 'book',
          courtId,
          timeSlot,
          courtName
        });
      }
      return;
    }

    if (multiSelectMode) {
      const slotKey = `${courtId}-${timeSlot}`;
      const isSelected = selectedSlots.some(slot => `${slot.courtId}-${slot.timeSlot}` === slotKey);
      
      if (isSelected) {
        setSelectedSlots(selectedSlots.filter(slot => `${slot.courtId}-${slot.timeSlot}` !== slotKey));
      } else {
        // Allow selecting both available slots and past unbooked slots
        if (status === 'available' || (status === 'past' && !booking)) {
          setSelectedSlots([...selectedSlots, { courtId, timeSlot, courtName }]);
        }
      }
      return;
    }

    if (status === 'available') {
      if (bookingMode === 'maintenance') {
        setConfirmDialog({
          open: true,
          type: 'maintenance',
          courtId,
          timeSlot,
          courtName
        });
      } else if (bookingMode === 'open_play') {
        const totalAmount = playerCount * openPlaySettings.pricePerPlayer;
        setConfirmDialog({
          open: true,
          type: 'open-play',
          courtId,
          timeSlot,
          courtName,
          totalAmount
        });
      } else if (bookingMode === 'pos_booking') {
        setConfirmDialog({
          open: true,
          type: 'pos-booking',
          courtId,
          timeSlot,
          courtName
        });
      } else {
        setConfirmDialog({
          open: true,
          type: 'book',
          courtId,
          timeSlot,
          courtName
        });
      }
    } else if (status === 'confirmed' || status === 'pending') {
      setConfirmDialog({
        open: true,
        type: 'notes',
        courtId,
        timeSlot,
        bookingId: booking?.id,
        courtName,
        customerName: booking?.profiles?.full_name || 'Unknown Customer',
        currentNotes: booking?.special_notes || '',
        bookingRef: booking?.booking_ref,
        bookingType: booking?.booking_type,
        currentPlayerCount: (booking as any)?.player_count_actual || (booking as any)?.player_count || 2
      });
      setPaymentConfirmed(booking?.payment_confirmed || false);
      setEditPlayerCount((booking as any)?.player_count_actual || (booking as any)?.player_count || 2);
    }
  };

  const handleBookSlot = async () => {
    try {
      const { error } = await supabase
        .from('bookings')
        .insert({
          user_id: user?.id,
          court_id: confirmDialog.courtId,
          booking_date: formatDateForDatabase(selectedDate),
          time_slot: confirmDialog.timeSlot,
          total_amount: 0,
          status: 'confirmed',
          booking_type: 'admin',
          special_notes: 'Admin booking',
          payment_method: 'admin_booking'
        });

      if (error) throw error;

      toast({
        title: "Booking created",
        description: `Successfully booked ${confirmDialog.courtName} at ${confirmDialog.timeSlot}`,
      });

      invalidateBookings();
      setConfirmDialog({ open: false, type: 'book' });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleOpenPlayBooking = async () => {
    try {
      const bookingData: any = {
        user_id: user?.id,
        court_id: confirmDialog.courtId,
        booking_date: formatDateForDatabase(selectedDate),
        time_slot: confirmDialog.timeSlot,
        total_amount: confirmDialog.totalAmount,
        status: 'confirmed',
        booking_type: 'open_play',
        player_count_actual: playerCount,
        payment_method: 'payment_after',
        special_notes: `Open Play session - ${playerCount} players - Payment after play`
      };

      // Add Reclub integration fields if checkbox is checked
      if (isReclubBooking) {
        bookingData.is_reclub_booking = true;
        bookingData.special_notes = `Open Play session - ${playerCount} players - Reclub booking`;
      } else {
        bookingData.is_reclub_booking = false;
      }

      const { error } = await supabase
        .from('bookings')
        .insert(bookingData);

      if (error) throw error;

      // Reset the checkbox for next booking
      setIsReclubBooking(false);

      toast({
        title: "Open Play session created",
        description: `Created Open Play for ${playerCount} players at ${confirmDialog.courtName}, ${confirmDialog.timeSlot}`,
      });

      invalidateBookings();
      setConfirmDialog({ open: false, type: 'open-play' });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handlePOSBooking = async () => {
    try {
      const { error } = await supabase
        .from('bookings')
        .insert({
          user_id: user?.id,
          court_id: confirmDialog.courtId,
          booking_date: formatDateForDatabase(selectedDate),
          time_slot: confirmDialog.timeSlot,
          total_amount: 0, // Will be set when payment is processed
          status: 'confirmed',
          booking_type: 'pos_booking',
          payment_method: 'payment_after',
          special_notes: 'POS Booking - Payment to be processed'
        });

      if (error) throw error;

      toast({
        title: "POS booking created",
        description: `Created POS booking for ${confirmDialog.courtName} at ${confirmDialog.timeSlot}`,
      });

      invalidateBookings();
      setConfirmDialog({ open: false, type: 'pos-booking' });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleMaintenanceBlock = async () => {
    try {
      const { error } = await supabase
        .from('bookings')
        .insert({
          user_id: user?.id,
          court_id: confirmDialog.courtId,
          booking_date: formatDateForDatabase(selectedDate),
          time_slot: confirmDialog.timeSlot,
          total_amount: 0,
          status: 'maintenance',
          booking_type: 'admin',
          special_notes: 'Blocked for maintenance',
          payment_method: 'no_payment'
        });

      if (error) throw error;

      toast({
        title: "Slot blocked",
        description: `Successfully blocked ${confirmDialog.courtName} at ${confirmDialog.timeSlot} for maintenance`,
      });

      invalidateBookings();
      setConfirmDialog({ open: false, type: 'maintenance' });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleCancelBooking = async () => {
    try {
      const bookingId = confirmDialog.bookingId;
      if (!bookingId) return;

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
        title: "Booking cancelled",
        description: `Successfully cancelled booking for ${confirmDialog.customerName}`,
      });

      invalidateBookings();
      setConfirmDialog({ open: false, type: 'cancel' });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleBatchBooking = () => {
    if (selectedSlots.length === 0) return;
    
    setConfirmDialog({
      open: true,
      type: 'batch',
    });
  };

  const handleBatchBookingConfirm = async () => {
    try {
      // Aggregate selected slots into arrays for multi-slot booking
      const courtIds = selectedSlots.map(slot => slot.courtId);
      const timeSlots = selectedSlots.map(slot => slot.timeSlot);
      const courtNames = selectedSlots.map(slot => slot.courtName).join(', ');
      
      // Calculate total amount based on booking mode
      let totalAmount = 0;
      if (bookingMode === 'open_play') {
        // Open Play is a flat rate per session regardless of number of slots
        // Convert to cents (multiply by 100) to match the system's currency storage format
        totalAmount = (playerCount * openPlaySettings.pricePerPlayer) * 100;
      }

      // Create a single multi-slot booking
      const bookingToCreate = {
        user_id: user?.id,
        court_id: selectedSlots.length === 1 ? selectedSlots[0].courtId : null, // Single court or null for multi-court
        time_slot: selectedSlots.length === 1 ? selectedSlots[0].timeSlot : null, // Single time or null for multi-time
        court_ids: courtIds,
        time_slots: timeSlots,
        is_multi_slot_booking: selectedSlots.length > 1, // Only true if multiple slots
        booking_date: formatDateForDatabase(selectedDate),
        total_amount: totalAmount,
        status: 'confirmed',
        booking_type: bookingMode === 'maintenance' ? 'admin' : 
                     bookingMode === 'open_play' ? 'open_play' :
                     bookingMode === 'pos_booking' ? 'pos_booking' : 'admin',
        payment_method: bookingMode === 'open_play' || bookingMode === 'pos_booking' ? 'payment_after' : 'admin_booking',
        special_notes: getBatchSpecialNotes(courtNames, selectedSlots.length),
        ...(bookingMode === 'open_play' && { player_count_actual: playerCount })
      };

      const { error } = await supabase
        .from('bookings')
        .insert([bookingToCreate]);

      if (error) throw error;

      toast({
        title: "Batch booking successful",
        description: `Successfully created ${bookingMode} booking with ${selectedSlots.length} slots`,
      });

      invalidateBookings();
      setSelectedSlots([]);
      setMultiSelectMode(false);
      setConfirmDialog({ open: false, type: 'batch' });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const getBatchSpecialNotes = (courtNames: string, slotCount: number) => {
    switch (bookingMode) {
      case 'maintenance':
        return `Multi-slot maintenance block created by admin - ${slotCount} slots (${courtNames})`;
      case 'open_play':
        return `Open Play session - ${slotCount} slots - ${playerCount} players per slot - Payment after play`;
      case 'pos_booking':
        return `POS Booking - ${slotCount} slots (${courtNames}) - Payment to be processed`;
      default:
        return `Admin booking - ${slotCount} slots (${courtNames})`;
    }
  };

  const handleUpdateNotes = async () => {
    try {
      console.log('Updating booking notes. Player count:', editPlayerCount);
      console.log('Booking type:', confirmDialog.bookingType);
      
      // Prepare update data
      const updateData: any = {
        special_notes: notesInput,
        payment_confirmed: paymentConfirmed
      };

      // Update player count for Open Play bookings
      if (confirmDialog.bookingType === 'open_play') {
        updateData.player_count_actual = editPlayerCount;
        // Recalculate total amount based on new player count
        updateData.total_amount = editPlayerCount * openPlaySettings.pricePerPlayer * 100; // Convert to cents
        console.log('Updating total amount for Open Play:', updateData.total_amount);
      }

      // If marking as paid, ensure we have a total_amount
      if (paymentConfirmed) {
        if (paymentAmount.trim()) {
          const amount = parseFloat(paymentAmount);
          if (!isNaN(amount) && amount >= 0) {
            updateData.total_amount = Math.round(amount * 100); // Convert to cents
          }
        } else {
          // If no amount specified but marking as paid, we should not update without amount
          // This ensures revenue is only counted when an explicit amount is provided
          toast({
            title: "Payment amount required",
            description: "Please enter a payment amount when marking a booking as paid.",
            variant: "destructive",
          });
          return;
        }
      }

      console.log('Final updateData being sent to database:', updateData);
      
      const { error } = await supabase
        .from('bookings')
        .update(updateData)
        .eq('id', confirmDialog.bookingId);

      if (error) {
        console.error('Database update error:', error);
        throw error;
      }

      console.log('Database update successful for booking:', confirmDialog.bookingId);

      toast({
        title: "Booking updated",
        description: confirmDialog.bookingType === 'open_play' 
          ? `Updated booking for ${confirmDialog.customerName} - Player count: ${editPlayerCount}`
          : `Successfully updated notes and payment status for ${confirmDialog.customerName}`,
      });

      // Invalidate relevant queries to refresh data
      invalidateBookings();
      queryClient.invalidateQueries({ queryKey: ['availability'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-availability'] });
      
      console.log('Queries invalidated, dialog should close and data should refresh');
      
      setConfirmDialog({ open: false, type: 'notes' });
      setNotesInput('');
      setPaymentConfirmed(false);
      setPaymentAmount('');
      setShowCancelConfirm(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const getBookingModeIcon = (mode: BookingMode) => {
    switch (mode) {
      case 'regular': return <CalendarIcon className="w-4 h-4" />;
      case 'open_play': return <Users className="w-4 h-4" />;
      case 'pos_booking': return <CreditCard className="w-4 h-4" />;
      case 'maintenance': return <Wrench className="w-4 h-4" />;
    }
  };

  const getBookingModeColor = (mode: BookingMode) => {
    switch (mode) {
      case 'regular': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'open_play': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'pos_booking': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'maintenance': return 'bg-red-100 text-red-800 border-red-200';
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex gap-4">
          <div className="w-80 h-96 bg-gray-100 animate-pulse rounded-lg"></div>
          <div className="flex-1 h-96 bg-gray-100 animate-pulse rounded-lg"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Booking Mode Selector */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5" />
            Booking Mode Selection
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label htmlFor="booking-mode">Select Booking Mode</Label>
              <Select value={bookingMode} onValueChange={(value) => setBookingMode(value as BookingMode)}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose booking mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="regular">
                    <div className="flex items-center gap-2">
                      <CalendarIcon className="w-4 h-4" />
                      Regular Customer Booking
                    </div>
                  </SelectItem>
                  <SelectItem value="open_play">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      Open Play Mode
                    </div>
                  </SelectItem>
                  <SelectItem value="pos_booking">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4" />
                      POS Booking Mode
                    </div>
                  </SelectItem>
                  <SelectItem value="maintenance">
                    <div className="flex items-center gap-2">
                      <Wrench className="w-4 h-4" />
                      Maintenance Block
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Current Mode Display */}
            <div className="space-y-2">
              <Label>Current Mode</Label>
              <Badge variant="outline" className={`${getBookingModeColor(bookingMode)} px-3 py-2 text-sm font-medium`}>
                <div className="flex items-center gap-2">
                  {getBookingModeIcon(bookingMode)}
                  {bookingMode === 'regular' && 'Regular Booking'}
                  {bookingMode === 'open_play' && 'Open Play Mode'}
                  {bookingMode === 'pos_booking' && 'POS Booking'}
                  {bookingMode === 'maintenance' && 'Maintenance Mode'}
                </div>
              </Badge>
            </div>

            {/* Player Count for Open Play */}
            {bookingMode === 'open_play' && (
              <div className="space-y-2">
                <Label htmlFor="player-count">Number of Players</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="player-count"
                    type="number"
                    min="1"
                    max={openPlaySettings.maxPlayers}
                    value={playerCount}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value === '') {
                        setPlayerCount(1);
                      } else {
                        const num = parseInt(value);
                        if (num >= 1 && num <= openPlaySettings.maxPlayers) {
                          setPlayerCount(num);
                        }
                      }
                    }}
                    className="w-20"
                  />
                  <span className="text-sm text-gray-600">players (max {openPlaySettings.maxPlayers})</span>
                </div>
              </div>
            )}

            {/* Price Display for Open Play */}
            {bookingMode === 'open_play' && (
              <div className="space-y-2">
                <Label>Total Price</Label>
                <div className="text-lg font-semibold text-green-600">
                  ₿{(playerCount * openPlaySettings.pricePerPlayer).toLocaleString()} THB
                </div>
                <div className="text-xs text-gray-500">
                  {openPlaySettings.pricePerPlayer} THB per player
                </div>
              </div>
            )}
          </div>

          {/* Mode Description */}
          <div className="p-3 bg-gray-50 rounded-lg text-sm">
            {bookingMode === 'regular' && (
              <p><strong>Regular Customer Booking:</strong> Create standard bookings for customers with payment tracking.</p>
            )}
            {bookingMode === 'open_play' && (
              <p><strong>Open Play Mode:</strong> Create sessions for multiple players with per-player pricing. Payment collected after play.</p>
            )}
            {bookingMode === 'pos_booking' && (
              <p><strong>POS Booking Mode:</strong> Quick booking capture for walk-in customers. Payment to be processed separately.</p>
            )}
            {bookingMode === 'maintenance' && (
              <p><strong>Maintenance Mode:</strong> Block time slots for court maintenance, cleaning, or other operational needs.</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Calendar and Grid Layout */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Calendar Section */}
        <Card className="w-full lg:w-80 lg:shrink-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="w-5 h-5" />
              Select Date
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Calendar
              key={`calendar-${selectedDate.toISOString()}`}
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && setSelectedDate(date)}
              className="w-full"
              classNames={{
                day_selected: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
                day_today: "bg-accent text-accent-foreground",
              }}
            />
            
            {/* Multi-select toggle */}
            <div className="mt-4 flex flex-col sm:flex-row gap-2">
              <Button
                size="sm"
                variant={multiSelectMode ? "default" : "outline"}
                onClick={() => {
                  setMultiSelectMode(!multiSelectMode);
                  setSelectedSlots([]);
                }}
                className="w-full sm:w-auto"
              >
                <Plus className="w-4 h-4 mr-1" />
                {multiSelectMode ? "Exit Multi-Select" : "Multi-Select"}
              </Button>

              {selectedSlots.length > 0 && (
                <Button
                  size="sm"
                  onClick={() => setSelectedSlots([])}
                  variant="outline"
                  className="w-full sm:w-auto"
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Clear ({selectedSlots.length})
                </Button>
              )}
            </div>

            {/* Selected slots summary */}
            {selectedSlots.length > 0 && (
              <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                <p className="text-sm font-medium text-blue-800 mb-2">
                  Selected Slots ({selectedSlots.length}):
                </p>
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {selectedSlots.map((slot, index) => (
                    <div key={index} className="text-xs text-blue-600">
                      {slot.courtName} at {slot.timeSlot}
                    </div>
                  ))}
                </div>
                <Button
                  size="sm"
                  className="mt-2 w-full"
                  onClick={() => handleBatchBooking()}
                >
                  Book All Selected ({selectedSlots.length})
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Availability Grid */}
        <Card className="flex-1">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Court Availability - {selectedDate.toLocaleDateString()}
              </div>
              <div className="text-sm text-gray-600">
                {isFetching && 'Refreshing...'}
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="border border-gray-200 p-2 bg-gray-50 text-left font-medium">Time</th>
                    {courts.map(court => (
                      <th key={court.id} className="border border-gray-200 p-2 bg-gray-50 text-center font-medium min-w-32">
                        {court.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {timeSlots.map(({ time }) => (
                    <tr key={time}>
                      <td className="border border-gray-200 p-2 bg-gray-50 font-medium text-sm">
                        {time}
                      </td>
                      {courts.map(court => {
                        const status = getSlotStatus(court.id, time);
                        const booking = getBookingInfo(court.id, time);
                        const badgeProps = getBadgeProps(status, booking);
                        const isSelected = selectedSlots.some(slot => 
                          slot.courtId === court.id && slot.timeSlot === time
                        );

                        return (
                          <td 
                            key={`${court.id}-${time}`} 
                            className={`border border-gray-200 p-1 text-center cursor-pointer hover:bg-gray-50 transition-colors
                              ${isSelected ? 'bg-blue-100 ring-2 ring-blue-300' : ''}
                              ${status === 'past' && booking ? 'cursor-not-allowed opacity-50' : ''}
                            `}
                            onClick={() => handleSlotClick(court.id, time, court.name)}
                          >
                            <Badge 
                              {...badgeProps}
                              className={`text-xs px-2 py-1 ${badgeProps.className} ${isSelected ? 'ring-2 ring-blue-300' : ''} flex items-center gap-1`}
                            >
                              {status === 'past' && <Clock className="w-3 h-3" />}
                              {isBookingPaid(booking) && <CheckCircle className="w-4 h-4 text-green-600 fill-green-100" />}
                              {status === 'available' ? 'Available' : 
                               status === 'past' ? (booking ? formatBookingDisplay(booking) : 'Past') : 
                               formatBookingDisplay(booking)}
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

      {/* Confirmation Dialogs */}
      
      {/* Regular Booking Dialog */}
      <AlertDialog open={confirmDialog.open && confirmDialog.type === 'book'} onOpenChange={(open) => !open && setConfirmDialog({ open: false, type: 'book' })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>📅 Create Regular Booking</AlertDialogTitle>
            <AlertDialogDescription>
              Create a regular customer booking for {confirmDialog.courtName} at {confirmDialog.timeSlot} on {selectedDate.toLocaleDateString()}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBookSlot} className="bg-blue-600 hover:bg-blue-700">
              Create Booking
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Open Play Dialog */}
      <AlertDialog open={confirmDialog.open && confirmDialog.type === 'open-play'} onOpenChange={(open) => !open && setConfirmDialog({ open: false, type: 'open-play' })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>🏓 Create Open Play Session</AlertDialogTitle>
            <AlertDialogDescription>
              <div className="space-y-4">
                <p>Create an Open Play session for {confirmDialog.courtName} at {confirmDialog.timeSlot} on {selectedDate.toLocaleDateString()}.</p>
                
                {/* Reclub Checkbox */}
                <div className="flex items-center space-x-2">
                  <input
                    id="reclub-checkbox"
                    type="checkbox"
                    checked={isReclubBooking}
                    onChange={(e) => setIsReclubBooking(e.target.checked)}
                    className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                  />
                  <Label htmlFor="reclub-checkbox" className="text-sm font-medium">
                    Reclub Open Play
                  </Label>
                </div>

                <div className="bg-purple-50 p-3 rounded border border-purple-200">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div><strong>Players:</strong> {playerCount}</div>
                    <div><strong>Price per player:</strong> {openPlaySettings.pricePerPlayer} THB</div>
                    <div><strong>Total amount:</strong> {confirmDialog.totalAmount} THB</div>
                    <div><strong>Payment:</strong> {isReclubBooking ? 'Reclub booking' : 'After play'}</div>
                  </div>
                  {isReclubBooking && (
                    <div className="mt-2 p-2 bg-blue-100 rounded text-xs">
                      <strong>Reclub Booking:</strong> This slot will display the Reclub logo on the main schedule.
                    </div>
                  )}
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsReclubBooking(false)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleOpenPlayBooking} className="bg-purple-600 hover:bg-purple-700">
              Create Open Play Session
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* POS Booking Dialog */}
      <AlertDialog open={confirmDialog.open && confirmDialog.type === 'pos-booking'} onOpenChange={(open) => !open && setConfirmDialog({ open: false, type: 'pos-booking' })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>💳 Create POS Booking</AlertDialogTitle>
            <AlertDialogDescription>
              <div className="space-y-2">
                <p>Create a POS booking for {confirmDialog.courtName} at {confirmDialog.timeSlot} on {selectedDate.toLocaleDateString()}.</p>
                <div className="bg-orange-50 p-3 rounded border border-orange-200">
                  <div className="text-sm">
                    <p><strong>Court:</strong> {confirmDialog.courtName}</p>
                    <p><strong>Time:</strong> {confirmDialog.timeSlot}</p>
                    <p><strong>Payment:</strong> To be processed at POS</p>
                    <p><strong>Status:</strong> Payment after booking</p>
                  </div>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handlePOSBooking} className="bg-orange-600 hover:bg-orange-700">
              Create POS Booking
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Maintenance Dialog */}
      <AlertDialog open={confirmDialog.open && confirmDialog.type === 'maintenance'} onOpenChange={(open) => !open && setConfirmDialog({ open: false, type: 'maintenance' })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>🔧 Block for Maintenance</AlertDialogTitle>
            <AlertDialogDescription>
              Block {confirmDialog.courtName} at {confirmDialog.timeSlot} on {selectedDate.toLocaleDateString()} for maintenance.
              <br />
              <span className="text-sm text-gray-600 mt-2 block">This will make the slot unavailable for customers.</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleMaintenanceBlock} className="bg-red-600 hover:bg-red-700">
              Block for Maintenance
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Cancel Booking Dialog */}
      <AlertDialog open={confirmDialog.open && confirmDialog.type === 'cancel'} onOpenChange={(open) => !open && setConfirmDialog({ open: false, type: 'cancel' })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>❌ Cancel Booking</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to cancel the booking for {confirmDialog.customerName} at {confirmDialog.courtName}, {confirmDialog.timeSlot}?
              <br />
              <span className="text-sm text-red-600 mt-2 block">This action cannot be undone.</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Booking</AlertDialogCancel>
            <AlertDialogAction onClick={handleCancelBooking} className="bg-red-600 hover:bg-red-700">
              Cancel Booking
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Batch Booking Dialog */}
      <AlertDialog open={confirmDialog.open && confirmDialog.type === 'batch'} onOpenChange={(open) => !open && setConfirmDialog({ open: false, type: 'batch' })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>📋 Batch Booking Confirmation</AlertDialogTitle>
            <AlertDialogDescription>
              <div className="space-y-2">
                <p>Create {selectedSlots.length} {bookingMode} booking(s) for {selectedDate.toLocaleDateString()}:</p>
                <div className="bg-gray-50 p-3 rounded border max-h-40 overflow-y-auto">
                  {selectedSlots.map((slot, index) => (
                    <div key={index} className="text-sm py-1">
                      • {slot.courtName} at {slot.timeSlot}
                    </div>
                  ))}
                </div>
                {bookingMode === 'open_play' && (
                  <div className="bg-purple-50 p-3 rounded border border-purple-200">
                    <div className="text-sm">
                      <p><strong>Players per session:</strong> {playerCount}</p>
                      <p><strong>Total amount:</strong> {(playerCount * openPlaySettings.pricePerPlayer).toLocaleString()} THB</p>
                      <p><strong>Payment:</strong> After play</p>
                      <p className="text-xs text-purple-600 mt-1">
                        * Flat rate per session regardless of courts/time slots
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBatchBookingConfirm} className={`${getBookingModeColor(bookingMode).includes('blue') ? 'bg-blue-600 hover:bg-blue-700' : 
              getBookingModeColor(bookingMode).includes('purple') ? 'bg-purple-600 hover:bg-purple-700' :
              getBookingModeColor(bookingMode).includes('orange') ? 'bg-orange-600 hover:bg-orange-700' :
              'bg-red-600 hover:bg-red-700'}`}>
              Create All Bookings
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Notes Dialog */}
      <AlertDialog 
        open={confirmDialog.open && confirmDialog.type === 'notes'} 
        onOpenChange={(open) => {
          if (!open) {
            setConfirmDialog({ open: false, type: 'notes' });
            setNotesInput('');
            setPaymentConfirmed(false);
            setPaymentAmount('');
            setShowCancelConfirm(false);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>📝 Edit Booking Notes</AlertDialogTitle>
            <AlertDialogDescription>
              <div className="space-y-3">
                <div>
                  <p><strong>Customer:</strong> {confirmDialog.customerName}</p>
                  {confirmDialog.bookingRef && (
                    <p><strong>Booking #:</strong> <span className="font-mono font-semibold">{confirmDialog.bookingRef}</span></p>
                  )}
                  <p><strong>Court:</strong> {confirmDialog.courtName}</p>
                  <p><strong>Time:</strong> {confirmDialog.timeSlot}</p>
                  <p><strong>Date:</strong> {selectedDate.toLocaleDateString()}</p>
                </div>
                 <div className="space-y-2">
                   <Label htmlFor="booking-notes">Special Notes</Label>
                   <textarea
                     id="booking-notes"
                     value={notesInput}
                     onChange={(e) => setNotesInput(e.target.value)}
                     placeholder="Add special notes for this booking..."
                     className="w-full min-h-[100px] p-3 border rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  
                  {/* Open Play Player Count Editor */}
                  {confirmDialog.bookingType === 'open_play' && (
                    <div className="space-y-2 p-3 bg-purple-50 rounded-lg border border-purple-200">
                      <Label htmlFor="edit-player-count" className="text-purple-800 font-medium">
                        🏓 Player Count for Open Play
                      </Label>
                      <div className="flex items-center gap-2">
                        <Input
                          id="edit-player-count"
                          type="number"
                          min="1"
                          max={openPlaySettings.maxPlayers}
                          value={editPlayerCount}
                          onChange={(e) => {
                            const value = e.target.value;
                            if (value === '') {
                              setEditPlayerCount(1);
                            } else {
                              const num = parseInt(value);
                              if (num >= 1 && num <= openPlaySettings.maxPlayers) {
                                setEditPlayerCount(num);
                              }
                            }
                          }}
                          className="w-20 bg-white"
                        />
                        <span className="text-sm text-purple-600">
                          players (max {openPlaySettings.maxPlayers})
                        </span>
                      </div>
                      <div className="text-xs text-purple-600">
                        Current: {confirmDialog.currentPlayerCount || 'Not set'} players
                      </div>
                    </div>
                  )}
                 <div className="flex items-center space-x-2 p-3 bg-green-50 rounded-lg border border-green-200">
                   <input
                     type="checkbox"
                     id="payment-confirmed"
                     checked={paymentConfirmed}
                     onChange={(e) => setPaymentConfirmed(e.target.checked)}
                     className="w-4 h-4 text-green-600 border-2 border-green-300 rounded focus:ring-green-500"
                   />
                   <Label htmlFor="payment-confirmed" className="text-green-800 font-medium cursor-pointer">
                     ✅ Payment Confirmed
                   </Label>
                  </div>
                  
                  {paymentConfirmed && (
                    <div className="space-y-2 p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <Label htmlFor="payment-amount" className="text-blue-800 font-medium">
                        Payment Amount (THB)
                      </Label>
                      <Input
                        id="payment-amount"
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Enter payment amount"
                        value={paymentAmount}
                        onChange={(e) => setPaymentAmount(e.target.value)}
                        className="bg-white"
                      />
                      <div className="text-xs text-blue-600">
                        Enter the actual amount received for this booking
                      </div>
                    </div>
                  )}
                </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <div className="flex gap-2 w-full sm:w-auto">
              <AlertDialogCancel>Close</AlertDialogCancel>
              <AlertDialogAction onClick={handleUpdateNotes} className="bg-green-600 hover:bg-green-700">
                Save Notes
              </AlertDialogAction>
            </div>
            <div className="w-full sm:w-auto">
              {!showCancelConfirm ? (
                <Button 
                  variant="destructive" 
                  onClick={() => setShowCancelConfirm(true)}
                  className="w-full sm:w-auto"
                >
                  Cancel Booking
                </Button>
              ) : (
                <div className="flex gap-2 w-full sm:w-auto">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setShowCancelConfirm(false)}
                  >
                    No
                  </Button>
                  <Button 
                    variant="destructive" 
                    size="sm" 
                    onClick={() => {
                      setConfirmDialog({ ...confirmDialog, type: 'cancel' });
                      setShowCancelConfirm(false);
                    }}
                  >
                    Yes, Cancel
                  </Button>
                </div>
              )}
            </div>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default EnhancedAvailabilityGrid;