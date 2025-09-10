
import { useState, useMemo, useCallback, memo, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { Calendar, Search, X, CheckCircle, QrCode, Clock, Trash2, Loader2, Download, StickyNote, Edit } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { debounce } from '@/utils/performance';
import { exportBookingsToExcel } from '@/utils/exportService';
import { BookingNotesDialog } from './BookingNotesDialog';
import { BookingEditDialog } from './BookingEditDialog';
import { useAllBookings } from '@/hooks/useOptimizedQueries';
import { formatDateForDatabase, getDateRanges, isDateInRange } from '@/utils/dateUtils';
import { SegmentedPagination } from '@/components/ui/segmented-pagination';

interface BookingsTableProps {
  bookings: any[];
  onUpdate: () => void;
}

const BookingsTable = memo(({ bookings, onUpdate }: BookingsTableProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [bookingTypeFilter, setBookingTypeFilter] = useState<string[]>([]);
  const [dateFilter, setDateFilter] = useState('all');
  const [customDateRange, setCustomDateRange] = useState<{ from?: Date; to?: Date }>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [loadingBookings, setLoadingBookings] = useState<Set<string>>(new Set());
  const [isExporting, setIsExporting] = useState(false);
  const [notesDialogOpen, setNotesDialogOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState<any>(null);
  const [optimisticUpdates, setOptimisticUpdates] = useState<Map<string, string>>(new Map());
  const [successAnimations, setSuccessAnimations] = useState<Set<string>>(new Set());
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Add real-time subscription for booking updates
  useEffect(() => {
    const channel = supabase
      .channel('booking-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'bookings'
        },
        (payload) => {
          
          // Force immediate refetch with stale override for real-time updates
          Promise.all([
            queryClient.refetchQueries({ queryKey: ['bookings'], type: 'active' }),
            queryClient.refetchQueries({ queryKey: ['admin-dashboard-data'], type: 'active' })
          ]).then(() => {
            // Clear any optimistic updates for the updated booking
            if (payload.new?.id) {
              setOptimisticUpdates(prev => {
                const newMap = new Map(prev);
                newMap.delete(payload.new.id);
                return newMap;
              });
            }
          });
          onUpdate();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient, onUpdate]);
  
  // Hook to fetch all bookings for export
  const { data: allBookingsData, refetch: refetchAllBookings } = useAllBookings();
  
  const ITEMS_PER_PAGE = 10; // Limit to 10 bookings per page

  // Debounced search to reduce filtering overhead
  const debouncedSearch = useMemo(() => debounce((term: string) => {
    setSearchTerm(term);
    setCurrentPage(1);
  }, 300), []);

  // Helper function to get the effective status (with optimistic updates)
  const getEffectiveStatus = useCallback((booking: any) => {
    const effectiveStatus = optimisticUpdates.get(booking.id) || booking.status;
    
    return effectiveStatus;
  }, [optimisticUpdates]);

  // Memoize filtered bookings to prevent unnecessary recalculations
  const filteredBookings = useMemo(() => {
    return bookings.filter(booking => {
      // Check if booking was optimistically deleted
      const effectiveStatus = getEffectiveStatus(booking);
      if (effectiveStatus === 'deleted') {
        return false; // Hide deleted bookings immediately
      }
      const matchesSearch = 
        booking.profiles?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        booking.profiles?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        booking.courts?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        booking.booking_ref?.toLowerCase().includes(searchTerm.toLowerCase()) || // Search by booking reference
        booking.id?.toLowerCase().includes(searchTerm.toLowerCase()); // Search by booking ID too
      
      const matchesStatus = statusFilter === 'all' || effectiveStatus === statusFilter;
      
      const matchesBookingType = bookingTypeFilter.length === 0 || 
        bookingTypeFilter.includes(booking.booking_type || 'customer');
      
      // Date filtering
      let matchesDate = true;
      if (dateFilter !== 'all') {
        const bookingDate = new Date(booking.booking_date);
        const ranges = getDateRanges();
        
        switch (dateFilter) {
          case 'today':
            matchesDate = isDateInRange(bookingDate, ranges.today.start, ranges.today.end);
            break;
          case 'thisWeek':
            matchesDate = isDateInRange(bookingDate, ranges.thisWeek.start, ranges.thisWeek.end);
            break;
          case 'thisMonth':
            matchesDate = isDateInRange(bookingDate, ranges.thisMonth.start, ranges.thisMonth.end);
            break;
          case 'last7Days':
            matchesDate = isDateInRange(bookingDate, ranges.last7Days.start, ranges.last7Days.end);
            break;
          case 'last30Days':
            matchesDate = isDateInRange(bookingDate, ranges.last30Days.start, ranges.last30Days.end);
            break;
          case 'custom':
            if (customDateRange.from && customDateRange.to) {
              matchesDate = isDateInRange(bookingDate, customDateRange.from, customDateRange.to);
            } else if (customDateRange.from) {
              matchesDate = formatDateForDatabase(bookingDate) >= formatDateForDatabase(customDateRange.from);
            }
            break;
        }
      }
      
      return matchesSearch && matchesStatus && matchesBookingType && matchesDate;
    });
  }, [bookings, searchTerm, statusFilter, bookingTypeFilter, dateFilter, customDateRange, optimisticUpdates, getEffectiveStatus]);

  // Memoize paginated bookings
  const paginatedBookings = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredBookings.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredBookings, currentPage]);

  const totalPages = Math.ceil(filteredBookings.length / ITEMS_PER_PAGE);

  // Reset page when filters change
  const handleSearchChange = useCallback((value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  }, []);

  const handleStatusChange = useCallback((value: string) => {
    setStatusFilter(value);
    setCurrentPage(1);
  }, []);

  const handleDateFilterChange = useCallback((value: string) => {
    setDateFilter(value);
    setCurrentPage(1);
    if (value !== 'custom') {
      setCustomDateRange({});
    }
  }, []);

  const handleCustomDateChange = useCallback((range: { from?: Date; to?: Date }) => {
    setCustomDateRange(range);
    setCurrentPage(1);
  }, []);

  const getDateFilterLabel = () => {
    switch (dateFilter) {
      case 'today': return 'Today';
      case 'thisWeek': return 'This Week';
      case 'thisMonth': return 'This Month';
      case 'last7Days': return 'Last 7 Days';
      case 'last30Days': return 'Last 30 Days';
      case 'custom': 
        if (customDateRange.from && customDateRange.to) {
          return `${format(customDateRange.from, 'MMM dd')} - ${format(customDateRange.to, 'MMM dd')}`;
        } else if (customDateRange.from) {
          return `From ${format(customDateRange.from, 'MMM dd')}`;
        }
        return 'Custom Range';
      default: return 'All Dates';
    }
  };

  const updateBookingStatus = useCallback(async (bookingId: string, newStatus: string) => {
    // Prevent multiple simultaneous requests for the same booking
    if (loadingBookings.has(bookingId)) return;
    
    // Show confirmation dialog for cancellation
    if (newStatus === 'cancelled') {
      const confirmed = confirm('Are you sure you want to cancel this booking? This action cannot be undone.');
      if (!confirmed) return;
    }
    
    try {
      
      
      // Immediate optimistic update
      setOptimisticUpdates(prev => {
        const newMap = new Map(prev);
        newMap.set(bookingId, newStatus);
        
        return newMap;
      });
      setLoadingBookings(prev => new Set(prev).add(bookingId));
      
      // Get the booking data first to check for discount code
      const { data: booking, error: fetchError } = await supabase
        .from('bookings')
        .select('discount_code')
        .eq('id', bookingId)
        .single();

      if (fetchError) throw fetchError;

      const { error } = await supabase
        .from('bookings')
        .update({ status: newStatus })
        .eq('id', bookingId);

      if (error) throw error;

      

      // Update discount code usage if booking is being confirmed and has a discount code
      if (newStatus === 'confirmed' && booking?.discount_code) {
        // First get the current usage count
        const { data: discountCode, error: fetchDiscountError } = await supabase
          .from('discount_codes')
          .select('current_uses')
          .eq('code', booking.discount_code)
          .single();

        if (!fetchDiscountError && discountCode) {
          const { error: discountError } = await supabase
            .from('discount_codes')
            .update({ 
              current_uses: (discountCode.current_uses || 0) + 1
            })
            .eq('code', booking.discount_code);

          if (discountError) {
            console.error('Failed to update discount code usage:', discountError);
          }
        }
      }

      // Send confirmation email if booking is being confirmed
      if (newStatus === 'confirmed') {
        try {
          const emailResult = await supabase.functions.invoke('send-confirmation-email', {
            body: { bookingId }
          });
          if (emailResult.error) {
            console.error('Email function returned error from admin confirmation:', emailResult.error);
            // Don't fail the main process if email fails, but notify admin
            toast({
              title: "Booking Confirmed",
              description: "Booking confirmed successfully, but confirmation email failed to send. Please contact customer directly.",
              variant: "default",
            });
            onUpdate();
            return;
          } else {
            // Confirmation email sent successfully
          }
        } catch (emailError) {
          console.error('Failed to send confirmation email from admin confirmation - caught error:', emailError);
          // Don't fail the main process if email fails, but notify admin
          toast({
            title: "Booking Confirmed",
            description: "Booking confirmed successfully, but confirmation email failed to send. Please contact customer directly.",
            variant: "default",
          });
          onUpdate();
          return;
        }
      }

      // Don't clear optimistic update immediately - let real-time updates handle it
      // Just show success animation
      setSuccessAnimations(prev => new Set(prev).add(bookingId));
      
      // Clear success animation after a longer duration
      setTimeout(() => {
        setSuccessAnimations(prev => {
          const newSet = new Set(prev);
          newSet.delete(bookingId);
          return newSet;
        });
      }, 3000);

      // Show prominent success notification
      toast({
        title: "✅ Booking Updated Successfully!",
        description: `Status changed to ${newStatus}${newStatus === 'confirmed' ? ' • Confirmation email sent!' : ''}`,
        duration: 5000,
      });

      // Force immediate refetch with stale override and wait for completion
      Promise.all([
        queryClient.refetchQueries({ queryKey: ['bookings'], type: 'active' }),
        queryClient.refetchQueries({ queryKey: ['admin-dashboard-data'], type: 'active' })
      ]).then(() => {
        
        // Only clear optimistic update after refetch is actually complete
        setTimeout(() => {
          setOptimisticUpdates(prev => {
            const newMap = new Map(prev);
            newMap.delete(bookingId);
            
            return newMap;
          });
        }, 200); // Small delay to ensure UI has updated
      }).catch((error) => {
        console.error('Refetch failed:', error);
        // Keep optimistic update if refetch fails
      });

      onUpdate();
    } catch (error) {
      console.error('Error updating booking:', error);
      // Revert optimistic update on error
      setOptimisticUpdates(prev => {
        const newMap = new Map(prev);
        newMap.delete(bookingId);
        
        return newMap;
      });
      
      toast({
        title: "❌ Update Failed",
        description: "Failed to update booking status. Please try again.",
        variant: "destructive",
        duration: 5000,
      });
    } finally {
      setLoadingBookings(prev => {
        const newSet = new Set(prev);
        newSet.delete(bookingId);
        return newSet;
      });
    }
  }, [loadingBookings, optimisticUpdates, onUpdate, toast]);


  const deleteBooking = useCallback(async (bookingId: string, status: string) => {
    const confirmMessage = status === 'cancelled' 
      ? 'Are you sure you want to permanently delete this cancelled booking? This action cannot be undone.'
      : 'Are you sure you want to permanently delete this completed booking? This action cannot be undone.';
    
    if (!confirm(confirmMessage)) {
      return;
    }

    try {
      
      
      // Immediate optimistic update - mark as deleted
      setOptimisticUpdates(prev => {
        const newMap = new Map(prev);
        newMap.set(bookingId, 'deleted');
        
        return newMap;
      });

      const { error } = await supabase
        .from('bookings')
        .delete()
        .eq('id', bookingId);

      if (error) {
        console.error('Supabase deletion error:', error);
        // Revert optimistic update on error
        setOptimisticUpdates(prev => {
          const newMap = new Map(prev);
          newMap.delete(bookingId);
          
          return newMap;
        });
        throw error;
      }

      
      
      // Force immediate refetch with stale override and wait for completion
      Promise.all([
        queryClient.refetchQueries({ queryKey: ['bookings'], type: 'active' }),
        queryClient.refetchQueries({ queryKey: ['admin-dashboard-data'], type: 'active' })
      ]).then(() => {
        
        // Only clear optimistic update after refetch is actually complete
        setTimeout(() => {
          setOptimisticUpdates(prev => {
            const newMap = new Map(prev);
            newMap.delete(bookingId);
            
            return newMap;
          });
        }, 200);
      }).catch((error) => {
        console.error('Refetch failed after deletion:', error);
      });

      toast({
        title: "✅ Booking Deleted Successfully!",
        description: "Booking has been permanently removed from the system.",
        duration: 5000,
      });

      onUpdate();
    } catch (error) {
      console.error('Error deleting booking:', error);
      toast({
        title: "Error",
        description: `Failed to delete booking: ${error.message || 'Unknown error'}`,
        variant: "destructive",
      });
    }
  }, [loadingBookings, onUpdate, toast]);

  const markVenuePaymentCollected = useCallback(async (bookingId: string) => {
    if (!bookingId || loadingBookings.has(bookingId)) return;
    
    try {
      setLoadingBookings(prev => new Set(prev).add(bookingId));
      
      const { error } = await supabase
        .from('bookings')
        .update({ 
          venue_payment_collected: true,
          venue_payment_timestamp: new Date().toISOString()
        })
        .eq('id', bookingId);

      if (error) throw error;

      toast({
        title: "Payment Marked as Collected",
        description: "Venue payment has been successfully recorded.",
      });

      onUpdate();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoadingBookings(prev => {
        const newSet = new Set(prev);
        newSet.delete(bookingId);
        return newSet;
      });
    }
  }, [loadingBookings, onUpdate, toast]);

  const handleExportToExcel = useCallback(async () => {
    setIsExporting(true);
    try {
      // Fetch all bookings for export
      const { data: allBookings } = await refetchAllBookings();
      
      if (!allBookings || allBookings.length === 0) {
        toast({
          title: "No Data",
          description: "No bookings found to export",
          variant: "default",
        });
        return;
      }
      
      // Apply date filtering to export
      let dateFilterOptions = {};
      if (dateFilter !== 'all') {
        const ranges = getDateRanges();
        
        switch (dateFilter) {
          case 'today':
            dateFilterOptions = { startDate: ranges.today.start, endDate: ranges.today.end };
            break;
          case 'thisWeek':
            dateFilterOptions = { startDate: ranges.thisWeek.start, endDate: ranges.thisWeek.end };
            break;
          case 'thisMonth':
            dateFilterOptions = { startDate: ranges.thisMonth.start, endDate: ranges.thisMonth.end };
            break;
          case 'last7Days':
            dateFilterOptions = { startDate: ranges.last7Days.start, endDate: ranges.last7Days.end };
            break;
          case 'last30Days':
            dateFilterOptions = { startDate: ranges.last30Days.start, endDate: ranges.last30Days.end };
            break;
          case 'custom':
            if (customDateRange.from && customDateRange.to) {
              dateFilterOptions = { startDate: customDateRange.from, endDate: customDateRange.to };
            } else if (customDateRange.from) {
              dateFilterOptions = { startDate: customDateRange.from };
            }
            break;
        }
      }
      
      const result = exportBookingsToExcel(allBookings, {
        status: statusFilter,
        bookingTypes: bookingTypeFilter.length > 0 ? bookingTypeFilter : undefined,
        ...dateFilterOptions,
      });
      
      const dateRangeText = dateFilter !== 'all' ? ` (${getDateFilterLabel()})` : '';
      toast({
        title: "Export Successful",
        description: `Exported ${result.totalBookings} bookings${dateRangeText} (Total: ฿${result.totalRevenue.toFixed(2)}) to ${result.filename}`,
      });
    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: "Export Failed",
        description: "Failed to export bookings to Excel",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
    }, [refetchAllBookings, statusFilter, bookingTypeFilter, dateFilter, customDateRange, toast]);

  const handleNotesClick = useCallback((booking: any) => {
    setSelectedBooking(booking);
    setNotesDialogOpen(true);
  }, []);

  const handleNotesUpdate = useCallback(() => {
    setNotesDialogOpen(false);
    setSelectedBooking(null);
    onUpdate();
  }, [onUpdate]);

  const handleEditClick = useCallback((booking: any) => {
    setEditingBooking(booking);
    setEditDialogOpen(true);
  }, []);

  const handleEditUpdate = useCallback(() => {
    onUpdate();
  }, [onUpdate]);

  const formatTime = (timeSlot: string | null) => {
    if (!timeSlot) return 'N/A';
    // Remove seconds if present and format as time range
    const cleanTime = timeSlot.substring(0, 5);
    const [hour, minute] = cleanTime.split(':').map(Number);
    const endTime = `${String(hour + 1).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    return `${cleanTime} – ${endTime}`;
  };

  const formatTimeRange = (timeSlots: string[]) => {
    if (!timeSlots || timeSlots.length === 0) return 'N/A';
    
    // Remove duplicates and sort time slots to ensure proper order
    const uniqueSlots = [...new Set(timeSlots)].sort();
    
    if (uniqueSlots.length === 1) {
      // For single slot, show as time range (start - start+1 hour)
      const startTime = uniqueSlots[0];
      const [startHour, startMinute] = startTime.split(':').map(Number);
      const endTime = `${String(startHour + 1).padStart(2, '0')}:${String(startMinute).padStart(2, '0')}`;
      return `${startTime} – ${endTime}`;
    }
    
    // Check if slots are consecutive (each slot is exactly 1 hour after the previous)
    const areConsecutive = uniqueSlots.every((slot, index) => {
      if (index === 0) return true;
      
      const prevHour = parseInt(uniqueSlots[index - 1].split(':')[0]);
      const currentHour = parseInt(slot.split(':')[0]);
      const prevMinute = parseInt(uniqueSlots[index - 1].split(':')[1]);
      const currentMinute = parseInt(slot.split(':')[1]);
      
      // Check if current slot is exactly 1 hour after previous slot
      return currentHour === prevHour + 1 && prevMinute === currentMinute;
    });
    
    if (areConsecutive) {
      // For consecutive slots, show as range (start - end+1 hour)
      const startTime = uniqueSlots[0];
      const endSlot = uniqueSlots[uniqueSlots.length - 1];
      
      // Calculate end time (add 1 hour to the last slot)
      const [endHour, endMinute] = endSlot.split(':').map(Number);
      const endTime = `${String(endHour + 1).padStart(2, '0')}:${String(endMinute).padStart(2, '0')}`;
      
      return `${startTime} – ${endTime}`;
    } else {
      // For non-consecutive slots, show individual slots as ranges separated by commas
      return uniqueSlots.map(slot => {
        const [hour, minute] = slot.split(':').map(Number);
        const endTime = `${String(hour + 1).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
        return `${slot} – ${endTime}`;
      }).join(', ');
    }
  };

  const formatBookingDisplay = (booking: any) => {
    const timeDisplay = booking.is_multi_slot_booking && booking.time_slots 
      ? formatTimeRange(booking.time_slots) 
      : formatTime(booking.time_slot);
    
    // Add booking type indicator
    const typePrefix = getBookingTypePrefix(booking);
    return typePrefix ? `${typePrefix} | ${timeDisplay}` : timeDisplay;
  };

  const getBookingTypePrefix = (booking: any) => {
    switch (booking.booking_type) {
      case 'open_play':
        return `🏓 Open Play (${booking.player_count_actual || booking.player_count || 'N/A'} players)`;
      case 'pos_booking':
        return '💳 POS Booking';
      case 'admin':
        return booking.status === 'maintenance' ? '🔧 Maintenance' : '📅 Admin';
      case 'customer':
        return '👤 Customer';
      default:
        return null;
    }
  };

  const formatCourtDisplay = (booking: any) => {
    if (booking.is_multi_slot_booking && booking.court_ids) {
      const uniqueCourtIds = [...new Set(booking.court_ids)];
      
      // Map court IDs to names consistently
      const courtNames = uniqueCourtIds.map(courtId => {
        const courtNameMap = {
          1: 'Court 1',
          2: 'Court 2', 
          3: 'Court 3',
          5: 'Court 4'  // ID 5 maps to Court 4
        };
        return courtNameMap[courtId as keyof typeof courtNameMap] || `Court ${courtId}`;
      });
      
      // Format as "Court 1 & Court 2" for multiple courts
      if (courtNames.length > 1) {
        return courtNames.join(' & ');
      } else {
        return courtNames[0];
      }
    }
    return booking.courts?.name || `Court ${booking.court_id}`;
  };

  const getStatusBadge = (booking: any, originalStatus?: string) => {
    const bookingId = booking.id;
    const optimisticStatus = optimisticUpdates.get(bookingId);
    const currentStatus = optimisticStatus || originalStatus || booking.status;
    const isLoading = loadingBookings.has(bookingId);
    const hasSuccessAnimation = successAnimations.has(bookingId);
    
    // Check for pay-at-venue bookings first
    if (booking.payment_method === 'pay_at_venue') {
      if (booking.venue_payment_collected) {
        return (
          <Badge className="bg-green-100 text-green-800 flex items-center">
            <CheckCircle className="w-3 h-3 mr-1" />
            PAID ✓
          </Badge>
        );
      } else {
        return (
          <Badge className="bg-red-100 text-red-800 flex items-center animate-pulse">
            💰 PAY AT CAFE
          </Badge>
        );
      }
    }
    
    const variants: Record<string, "default" | "destructive" | "secondary" | "outline"> = {
      pending: 'secondary',
      payment_submitted: 'secondary',
      confirmed: 'default',
      cancelled: 'destructive',
      completed: 'outline'
    };
    
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      payment_submitted: 'bg-orange-100 text-orange-800',
      confirmed: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
      completed: 'bg-blue-100 text-blue-800'
    };
    
    const icons: Record<string, React.ReactNode> = {
      pending: <Clock className="w-3 h-3 mr-1" />,
      payment_submitted: <QrCode className="w-3 h-3 mr-1" />,
      confirmed: <CheckCircle className="w-3 h-3 mr-1" />,
      cancelled: <X className="w-3 h-3 mr-1" />,
      completed: <CheckCircle className="w-3 h-3 mr-1" />
    };
    
    const badgeClasses = `${colors[currentStatus]} flex items-center transition-all duration-300 ${
      hasSuccessAnimation ? 'ring-2 ring-green-400 ring-opacity-75 animate-pulse' : ''
    } ${isLoading ? 'opacity-75' : ''}`;
    
    return (
      <Badge className={badgeClasses}>
        {isLoading && <Loader2 className="w-3 h-3 mr-1 animate-spin" />}
        {!isLoading && icons[currentStatus]}
        {currentStatus.charAt(0).toUpperCase() + currentStatus.slice(1)}
        {optimisticStatus && <span className="ml-1 text-xs">(updating...)</span>}
      </Badge>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          Bookings Management
        </CardTitle>
        
        <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center">
          <div className="relative flex-1 sm:flex-none">
            <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
            <Input
              placeholder="Search bookings..."
              onChange={(e) => debouncedSearch(e.target.value)}
              className="pl-10 w-full sm:w-64"
            />
          </div>
          
          <Select value={statusFilter} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="payment_submitted">Payment Submitted</SelectItem>
              <SelectItem value="confirmed">Confirmed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          
          <Select 
            value={bookingTypeFilter.length === 0 ? "all" : bookingTypeFilter.join(',')} 
            onValueChange={(value) => setBookingTypeFilter(value === "all" ? [] : value.split(','))}
          >
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filter by booking type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="pos">POS</SelectItem>
              <SelectItem value="customer">WEB</SelectItem>
              <SelectItem value="open_play">OPEN PLAY</SelectItem>
              <SelectItem value="admin">ADMIN</SelectItem>
            </SelectContent>
          </Select>
          
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-[200px] justify-start text-left font-normal",
                  dateFilter === 'all' && "text-muted-foreground"
                )}
              >
                <Calendar className="mr-2 h-4 w-4" />
                {getDateFilterLabel()}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <div className="p-3 space-y-2">
                <Select value={dateFilter} onValueChange={handleDateFilterChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select date range" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Dates</SelectItem>
                    <SelectItem value="today">Today</SelectItem>
                    <SelectItem value="thisWeek">This Week</SelectItem>
                    <SelectItem value="thisMonth">This Month</SelectItem>
                    <SelectItem value="last7Days">Last 7 Days</SelectItem>
                    <SelectItem value="last30Days">Last 30 Days</SelectItem>
                    <SelectItem value="custom">Custom Range</SelectItem>
                  </SelectContent>
                </Select>
                
                {dateFilter === 'custom' && (
                  <div className="mt-3">
                    <CalendarComponent
                      mode="range"
                      selected={{
                        from: customDateRange.from,
                        to: customDateRange.to,
                      }}
                      onSelect={(range) => handleCustomDateChange(range || {})}
                      initialFocus
                      className={cn("p-3 pointer-events-auto")}
                    />
                  </div>
                )}
              </div>
            </PopoverContent>
          </Popover>
          
          <Button
            onClick={handleExportToExcel}
            disabled={isExporting}
            className="flex items-center gap-2"
            variant="outline"
          >
            {isExporting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            {isExporting ? 'Exporting...' : 'Export All Bookings'}
          </Button>
        </div>
      </CardHeader>
      
      <CardContent>
        {/* Pagination Info */}
        <div className="flex justify-between items-center mb-4">
          <div className="text-sm text-gray-600">
            Showing {Math.min((currentPage - 1) * ITEMS_PER_PAGE + 1, filteredBookings.length)} to {' '}
            {Math.min(currentPage * ITEMS_PER_PAGE, filteredBookings.length)} of {filteredBookings.length} bookings
          </div>
        </div>

        {/* Desktop Table View */}
        <div className="hidden lg:block overflow-x-auto">
          <Table className="min-w-full">
            <TableHeader>
              <TableRow>
                <TableHead className="w-[180px] min-w-[180px]">Customer</TableHead>
                <TableHead className="w-[60px] min-w-[60px]">Type</TableHead>
                <TableHead className="w-[100px] min-w-[100px]">Booking #</TableHead>
                <TableHead className="w-[80px] min-w-[80px]">Court</TableHead>
                <TableHead className="w-[60px] min-w-[60px] text-center">Notes</TableHead>
                <TableHead className="w-[140px] min-w-[140px]">Date & Time</TableHead>
                <TableHead className="w-[80px] min-w-[80px] text-right">Amount</TableHead>
                <TableHead className="w-[140px] min-w-[140px]">Payment Status</TableHead>
                <TableHead className="w-[180px] min-w-[180px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedBookings.map((booking) => (
                <TableRow key={booking.id}>
                  <TableCell className="max-w-[180px]">
                    <div className="truncate">
                      <div className="font-medium truncate" title={booking.profiles?.full_name || 'N/A'}>
                        {booking.profiles?.full_name || 'N/A'}
                      </div>
                      <div className="text-sm text-gray-500 truncate" title={booking.profiles?.email}>
                        {booking.profiles?.email}
                      </div>
                    </div>
                  </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {(booking.booking_type === 'pos' || booking.booking_type === 'pos_booking') ? 'POS' :
                           booking.booking_type === 'customer' ? 'Web' :
                           booking.booking_type === 'open_play' ? 'Open Play' :
                           booking.booking_type === 'admin' ? 'Admin' :
                           booking.booking_type === 'maintenance' ? 'Maint.' :
                           booking.booking_type || 'Customer'}
                        </Badge>
                      </TableCell>
                  <TableCell>
                    <div className="font-mono font-semibold text-sm">
                      {booking.booking_ref || 'N/A'}
                    </div>
                  </TableCell>
                   <TableCell>
                     <div>
                       <div className="font-medium">{formatCourtDisplay(booking)}</div>
                     </div>
                   </TableCell>
                    <TableCell className="text-center">
                      <button
                        onClick={() => handleNotesClick(booking)}
                        className={cn(
                          "p-2 rounded-md transition-colors",
                          booking.special_notes 
                            ? "text-blue-600 hover:text-blue-800 hover:bg-blue-50" 
                            : "text-gray-400 hover:text-gray-600 hover:bg-gray-50"
                        )}
                        title={booking.special_notes ? "View/Edit notes" : "Add notes"}
                      >
                        <StickyNote className="w-4 h-4" />
                      </button>
                    </TableCell>
                   <TableCell>
                     <div>
                       <div className="font-medium">{new Date(booking.booking_date).toLocaleDateString()}</div>
                       <div className="text-sm text-gray-500">{formatBookingDisplay(booking)}</div>
                     </div>
                   </TableCell>
                  <TableCell>฿{(booking.total_amount / 100).toFixed(2)}</TableCell>
                   <TableCell>
                     <div className="space-y-1">
                        {getStatusBadge(booking)}
                         {(() => {
                           const effectiveStatus = getEffectiveStatus(booking);
                           return effectiveStatus === 'pending';
                         })() && (
                        <div className="text-xs text-amber-600 flex items-center">
                          <QrCode className="w-3 h-3 mr-1" />
                          Awaiting QR Payment
                        </div>
                      )}
                       {(() => {
                         const effectiveStatus = getEffectiveStatus(booking);
                         return effectiveStatus === 'payment_submitted' && booking.payment_slip_url;
                       })() && (
                        <div className="text-xs space-y-1">
                          <a 
                            href={booking.payment_slip_url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 underline block"
                          >
                            View Payment Slip
                          </a>
                        </div>
                      )}
                    </div>
                  </TableCell>
                    <TableCell>
                       <div className="flex gap-1 flex-wrap">
                           {booking.payment_method === 'pay_at_venue' && !booking.venue_payment_collected && (
                             <Button 
                               size="sm" 
                               onClick={() => markVenuePaymentCollected(booking.id)}
                               className="bg-red-600 hover:bg-red-700 text-xs px-2"
                               title="Mark venue payment as collected"
                               disabled={loadingBookings.has(booking.id)}
                             >
                               {loadingBookings.has(booking.id) ? (
                                 <Loader2 className="w-3 h-3 animate-spin" />
                               ) : (
                                 <>💰 Mark Paid</>
                               )}
                             </Button>
                           )}
                           <Button
                             size="sm"
                             variant="outline"
                             onClick={() => handleEditClick(booking)}
                             title="Edit Booking"
                             className="px-2"
                           >
                             <Edit className="w-3 h-3" />
                           </Button>
                           {(() => {
                             const effectiveStatus = getEffectiveStatus(booking);
                             return (effectiveStatus === 'pending' || effectiveStatus === 'payment_submitted');
                           })() && (
                           <Button
                             size="sm"
                             onClick={() => updateBookingStatus(booking.id, 'confirmed')}
                             className="bg-green-600 hover:bg-green-700 text-xs px-2"
                             title="Verify Payment & Confirm"
                             disabled={loadingBookings.has(booking.id)}
                           >
                             {loadingBookings.has(booking.id) ? (
                               <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                             ) : (
                               <CheckCircle className="w-3 h-3 mr-1" />
                             )}
                             {loadingBookings.has(booking.id) 
                               ? 'Processing' 
                               : getEffectiveStatus(booking) === 'payment_submitted' ? 'Confirm' : 'Verify'
                             }
                           </Button>
                         )}
                         {(() => {
                           const effectiveStatus = getEffectiveStatus(booking);
                           return effectiveStatus !== 'cancelled' && effectiveStatus !== 'completed';
                         })() && (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => updateBookingStatus(booking.id, 'cancelled')}
                            title="Cancel Booking"
                            className="px-2"
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        )}
                         {booking.status === 'cancelled' && (
                           <Button
                             size="sm"
                             variant="destructive"
                             onClick={() => deleteBooking(booking.id, booking.status)}
                             title="Delete Cancelled Booking"
                             className="px-2"
                           >
                             <Trash2 className="w-3 h-3" />
                           </Button>
                         )}
                         {booking.status === 'completed' && (
                           <Button
                             size="sm"
                             variant="destructive"
                             onClick={() => deleteBooking(booking.id, booking.status)}
                             title="Delete Completed Booking"
                             className="px-2"
                           >
                             <Trash2 className="w-3 h-3" />
                           </Button>
                         )}
                      </div>
                    </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Mobile Card View */}
        <div className="space-y-4 lg:hidden">
          {paginatedBookings.map((booking) => (
            <Card key={booking.id} className="border-l-4 border-l-primary">
              <CardContent className="p-4 space-y-3">
                 <div className="flex justify-between items-start">
                   <div>
                     <div className="font-medium text-base">{booking.profiles?.full_name || 'N/A'}</div>
                     <div className="text-sm text-muted-foreground">{booking.profiles?.email}</div>
                     <div className="text-xs text-muted-foreground font-mono mt-1">
                       Booking #{booking.booking_ref || 'N/A'}
                     </div>
                   </div>
                   <div className="flex items-center gap-2">
                     {booking.special_notes && (
                       <button
                         onClick={() => handleNotesClick(booking)}
                         className="text-blue-600 hover:text-blue-800 p-1"
                         title={booking.special_notes}
                       >
                         <StickyNote className="w-4 h-4" />
                       </button>
                     )}
                     {getStatusBadge(booking)}
                   </div>
                 </div>

                 <div className="grid grid-cols-2 gap-4 text-sm">
                   <div>
                     <div className="font-medium text-foreground">{formatCourtDisplay(booking)}</div>
                   </div>
                  <div className="text-right">
                    <div className="font-medium">฿{(booking.total_amount / 100).toFixed(2)}</div>
                  </div>
                </div>

                  <div className="flex justify-between items-center text-sm">
                    <div>
                      <div className="font-medium">{new Date(booking.booking_date).toLocaleDateString()}</div>
                      <div className="text-muted-foreground">{formatBookingDisplay(booking)}</div>
                    </div>
                  </div>

                 {booking.special_notes && (
                   <div className="text-xs text-blue-600 bg-blue-50 p-2 rounded">
                     <div className="flex items-center gap-1 mb-1">
                       <StickyNote className="w-3 h-3" />
                       <span className="font-medium">Note:</span>
                     </div>
                     <div className="line-clamp-2">
                       {booking.special_notes.length > 60 
                         ? `${booking.special_notes.substring(0, 60)}...` 
                         : booking.special_notes
                       }
                     </div>
                   </div>
                 )}

                 {(() => {
                   const effectiveStatus = getEffectiveStatus(booking);
                   return effectiveStatus === 'pending';
                 })() && (
                  <div className="text-xs text-amber-600 flex items-center">
                    <QrCode className="w-3 h-3 mr-1" />
                    Awaiting QR Payment
                  </div>
                )}

                 {(() => {
                   const effectiveStatus = getEffectiveStatus(booking);
                   return effectiveStatus === 'payment_submitted' && booking.payment_slip_url;
                 })() && (
                  <div className="text-xs space-y-1">
                    <a 
                      href={booking.payment_slip_url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800 underline block"
                    >
                      View Payment Slip
                    </a>
                  </div>
                )}

                 <div className="flex flex-wrap gap-2">
                   {booking.payment_method === 'pay_at_venue' && !booking.venue_payment_collected && (
                     <Button 
                       size="sm" 
                       onClick={() => markVenuePaymentCollected(booking.id)}
                       className="bg-red-600 hover:bg-red-700 flex-1 min-w-0"
                       disabled={loadingBookings.has(booking.id)}
                     >
                       {loadingBookings.has(booking.id) ? (
                         <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                       ) : (
                         <>💰 Mark Paid</>
                       )}
                     </Button>
                   )}
                   <Button
                     size="sm"
                     variant="outline"
                     onClick={() => handleEditClick(booking)}
                     className="flex-shrink-0"
                     title="Edit Booking"
                   >
                     <Edit className="w-4 h-4" />
                   </Button>
                   <Button
                     size="sm"
                     variant="outline"
                     onClick={() => handleNotesClick(booking)}
                     className="flex-shrink-0"
                   >
                     <StickyNote className="w-4 h-4" />
                   </Button>
                     {(() => {
                       const effectiveStatus = getEffectiveStatus(booking);
                       return (effectiveStatus === 'pending' || effectiveStatus === 'payment_submitted');
                     })() && (
                     <Button
                       size="sm"
                       onClick={() => updateBookingStatus(booking.id, 'confirmed')}
                       className="bg-green-600 hover:bg-green-700 flex-1 min-w-0"
                       disabled={loadingBookings.has(booking.id)}
                     >
                       {loadingBookings.has(booking.id) ? (
                         <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                       ) : (
                         <CheckCircle className="w-4 h-4 mr-1" />
                       )}
                       <span className="truncate">
                         {loadingBookings.has(booking.id)
                           ? 'Processing...'
                           : getEffectiveStatus(booking) === 'payment_submitted' ? 'Confirm' : 'Verify'
                         }
                       </span>
                     </Button>
                   )}
                   {(() => {
                     const effectiveStatus = getEffectiveStatus(booking);
                     return effectiveStatus !== 'cancelled' && effectiveStatus !== 'completed';
                   })() && (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => updateBookingStatus(booking.id, 'cancelled')}
                      className="flex-shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                   {booking.status === 'cancelled' && (
                     <Button
                       size="sm"
                       variant="destructive"
                       onClick={() => deleteBooking(booking.id, booking.status)}
                       className="flex-1"
                     >
                       <Trash2 className="w-4 h-4 mr-1" />
                       Delete
                     </Button>
                   )}
                   {booking.status === 'completed' && (
                     <Button
                       size="sm"
                       variant="destructive"
                       onClick={() => deleteBooking(booking.id, booking.status)}
                       className="flex-1"
                     >
                       <Trash2 className="w-4 h-4 mr-1" />
                       Delete
                     </Button>
                   )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        
        {paginatedBookings.length === 0 && filteredBookings.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No bookings found matching your criteria
          </div>
        )}

        {paginatedBookings.length === 0 && filteredBookings.length > 0 && (
          <div className="text-center py-8 text-gray-500">
            No bookings on this page. Try going to page 1.
          </div>
        )}

        {/* Numbered Pagination */}
        {totalPages > 1 && (
          <div className="mt-6">
            <SegmentedPagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </CardContent>
      
      {/* Notes Dialog */}
      {selectedBooking && (
        <BookingNotesDialog
          isOpen={notesDialogOpen}
          onClose={() => {
            setNotesDialogOpen(false);
            setSelectedBooking(null);
          }}
          bookingId={selectedBooking.id}
          initialNotes={selectedBooking.special_notes || ''}
          customerName={selectedBooking.profiles?.full_name || selectedBooking.profiles?.email || 'Unknown'}
          bookingRef={selectedBooking.booking_ref || 'N/A'}
          onNotesUpdated={handleNotesUpdate}
          bookingType={selectedBooking.booking_type}
          status={selectedBooking.status}
          totalAmount={selectedBooking.total_amount || 0}
          refundAmount={selectedBooking.refund_amount || 0}
          refundStatus={selectedBooking.refund_status || 'none'}
          refundReason={selectedBooking.refund_reason || ''}
        />
      )}

      {/* Edit Dialog */}
      {editingBooking && (
        <BookingEditDialog
          booking={editingBooking}
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          onUpdate={handleEditUpdate}
        />
      )}
    </Card>
  );
});

export default BookingsTable;
