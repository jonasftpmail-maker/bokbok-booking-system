import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { CheckCircle, XCircle, Eye, Receipt, RefreshCw, Clock, Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { SegmentedPagination } from '@/components/ui/segmented-pagination';

interface PaymentSlip {
  id: string;
  booking_ref: string;
  total_amount: number;
  payment_slip_url: string;
  booking_date: string;
  time_slot?: string;
  time_slots: string[];
  status: string;
  created_at: string;
  updated_at?: string;
  user_email: string;
  user_name: string;
  court_name: string;
  court_type: string;
  is_multi_slot_booking: boolean;
  special_notes?: string;
}

const PaymentSlipTable = () => {
  const [paymentSlips, setPaymentSlips] = useState<PaymentSlip[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSlip, setSelectedSlip] = useState<PaymentSlip | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5);
  const { toast } = useToast();

  useEffect(() => {
    fetchPaymentSlips();
  }, []);

  const fetchPaymentSlips = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          id,
          booking_ref,
          total_amount,
          payment_slip_url,
          booking_date,
          time_slot,
          time_slots,
          status,
          created_at,
          updated_at,
          court_id,
          court_ids,
          is_multi_slot_booking,
          special_notes,
          profiles!fk_bookings_user_profiles(email, full_name),
          courts(name, type)
        `)
        .not('payment_slip_url', 'is', null)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedData = data.map(item => {
        // Handle court display for both single and multi-slot bookings
        let courtName = '';
        if (item.is_multi_slot_booking && item.court_ids) {
          const uniqueCourtIds = [...new Set(item.court_ids)];
          const courtNames = uniqueCourtIds.map(courtId => {
            const courtNameMap = {
              1: 'Court 1',
              2: 'Court 2', 
              3: 'Court 3',
              5: 'Court 4'  // ID 5 maps to Court 4
            };
            return courtNameMap[courtId as keyof typeof courtNameMap] || `Court ${courtId}`;
          });
          
          courtName = courtNames.length > 1 ? courtNames.join(' & ') : courtNames[0];
        } else {
          courtName = item.courts?.name || `Court ${item.court_id}`;
        }

        return {
          id: item.id,
          booking_ref: item.booking_ref,
          total_amount: item.total_amount,
          payment_slip_url: item.payment_slip_url,
          booking_date: item.booking_date,
          time_slot: item.time_slot,
          time_slots: item.time_slots || [],
          status: item.status || 'pending',
          created_at: item.created_at,
          updated_at: item.updated_at,
          user_email: item.profiles?.email || '',
          user_name: item.profiles?.full_name || '',
          court_name: courtName,
          court_type: item.courts?.type || 'Standard',
          is_multi_slot_booking: item.is_multi_slot_booking || false,
          special_notes: item.special_notes
        };
      });

      setPaymentSlips(formattedData);
    } catch (error) {
      console.error('Error fetching payment slips:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch payment slips',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const updateBookingStatus = async (id: string, status: string) => {
    try {
      // Get the booking data first to check for discount code
      const { data: booking, error: fetchError } = await supabase
        .from('bookings')
        .select('discount_code')
        .eq('id', id)
        .single();

      if (fetchError) throw fetchError;

      const { error } = await supabase
        .from('bookings')
        .update({ status })
        .eq('id', id);

      if (error) throw error;

      // Update discount code usage if booking is being confirmed and has a discount code
      if (status === 'confirmed' && booking?.discount_code) {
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

      // Send notification for booking confirmation/rejection
      if (status === 'confirmed' || status === 'cancelled') {
        try {
          await supabase.functions.invoke('send-booking-notification', {
            body: { bookingId: id }
          });
        } catch (notificationError) {
          console.error('❌ Failed to send booking notification:', notificationError);
          toast({
            title: 'Notification Warning',
            description: `Booking ${status} but notification failed. Customer may not be notified.`,
            variant: 'destructive'
          });
        }
      }

      toast({
        title: 'Status Updated',
        description: `Booking status updated to ${status}`,
        variant: 'default'
      });

      fetchPaymentSlips(true);
    } catch (error) {
      console.error('Error updating status:', error);
      toast({
        title: 'Error',
        description: 'Failed to update booking status',
        variant: 'destructive'
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <Badge className="bg-green-100 text-green-800"><CheckCircle className="w-3 h-3 mr-1" />Confirmed</Badge>;
      case 'completed':
        return <Badge className="bg-blue-100 text-blue-800"><CheckCircle className="w-3 h-3 mr-1" />Completed</Badge>;
      case 'cancelled':
        return <Badge className="bg-red-100 text-red-800"><XCircle className="w-3 h-3 mr-1" />Cancelled</Badge>;
      case 'payment_submitted':
        return <Badge className="bg-yellow-100 text-yellow-800"><Receipt className="w-3 h-3 mr-1" />Needs Review</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800">Pending</Badge>;
    }
  };

  const formatAmount = (amount: number) => {
    return `฿${(amount / 100).toFixed(2)}`;
  };

  // Calculate pagination
  const totalPages = Math.ceil(paymentSlips.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentPaymentSlips = paymentSlips.slice(startIndex, endIndex);

  const goToPage = (page: number) => {
    setCurrentPage(page);
  };

  const goToPrevious = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const goToNext = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  // Reset to page 1 when data changes
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(1);
    }
  }, [paymentSlips.length, totalPages, currentPage]);

  if (loading) {
    return <div className="flex justify-center p-8">Loading payment slips...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Receipt className="w-5 h-5" />
            Payment Slips Dashboard
          </CardTitle>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => fetchPaymentSlips(true)}
            disabled={refreshing}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          All uploaded payment slips and their associated bookings ({paymentSlips.length} total)
          {paymentSlips.length > 0 && (
            <span className="ml-2">
              • Showing {startIndex + 1}-{Math.min(endIndex, paymentSlips.length)} of {paymentSlips.length}
            </span>
          )}
        </p>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Booking Ref</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Court & Date</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Submitted At</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {currentPaymentSlips.map((slip) => (
              <TableRow key={slip.id}>
                <TableCell className="font-medium">{slip.booking_ref}</TableCell>
                <TableCell>
                  <div>
                    <div className="font-medium">{slip.user_name}</div>
                    <div className="text-sm text-gray-500">{slip.user_email}</div>
                  </div>
                </TableCell>
                <TableCell>
                  <div>
                    <div className="font-medium">{slip.court_name}</div>
                    <div className="text-sm text-gray-500 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(slip.booking_date).toLocaleDateString()}
                    </div>
                    <div className="text-xs text-gray-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {slip.is_multi_slot_booking && slip.time_slots?.length > 0 
                        ? (() => {
                            const sortedSlots = [...slip.time_slots].sort();
                            const startTime = sortedSlots[0].substring(0, 5);
                            const lastTimeSlot = sortedSlots[sortedSlots.length - 1];
                            const [lastHour, lastMinute] = lastTimeSlot.split(':').map(Number);
                            const endHour = lastHour + 1;
                            const endTime = `${endHour.toString().padStart(2, '0')}:${lastMinute.toString().padStart(2, '0')}`;
                            return `${startTime} - ${endTime} (${slip.time_slots.length}h)`;
                          })()
                        : slip.time_slot ? `${slip.time_slot.substring(0, 5)} - ${(parseInt(slip.time_slot.split(':')[0]) + 1).toString().padStart(2, '0')}:${slip.time_slot.split(':')[1]}` : 'N/A'
                      }
                    </div>
                  </div>
                </TableCell>
                <TableCell>{formatAmount(slip.total_amount)}</TableCell>
                <TableCell>
                  {getStatusBadge(slip.status)}
                </TableCell>
                <TableCell>
                  {new Date(slip.created_at).toLocaleString()}
                </TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setSelectedSlip(slip)}
                        >
                          <Eye className="w-3 h-3 mr-1" />
                          Review
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                        <DialogHeader>
                          <DialogTitle>Payment Slip Review - {slip.booking_ref}</DialogTitle>
                        </DialogHeader>
                        
                        {selectedSlip && (
                          <div className="space-y-6">
                            {/* Booking Details */}
                            <div className="bg-gray-50 p-4 rounded-lg">
                              <h3 className="font-medium mb-2">Booking Details</h3>
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                <div><span className="font-medium">Customer:</span> {selectedSlip.user_name}</div>
                                <div><span className="font-medium">Email:</span> {selectedSlip.user_email}</div>
                                <div><span className="font-medium">Court:</span> {selectedSlip.court_name} - {selectedSlip.court_type}</div>
                                <div><span className="font-medium">Date:</span> {new Date(selectedSlip.booking_date).toLocaleDateString()}</div>
                                <div><span className="font-medium">Time:</span> 
                                  {selectedSlip.is_multi_slot_booking && selectedSlip.time_slots?.length > 0 
                                    ? (() => {
                                        const sortedSlots = [...selectedSlip.time_slots].sort();
                                        const startTime = sortedSlots[0].substring(0, 5);
                                        const lastTimeSlot = sortedSlots[sortedSlots.length - 1];
                                        const [lastHour, lastMinute] = lastTimeSlot.split(':').map(Number);
                                        const endHour = lastHour + 1;
                                        const endTime = `${endHour.toString().padStart(2, '0')}:${lastMinute.toString().padStart(2, '0')}`;
                                        return `${startTime} - ${endTime} (${selectedSlip.time_slots.length} hours)`;
                                      })()
                                    : selectedSlip.time_slot ? `${selectedSlip.time_slot.substring(0, 5)} - ${(parseInt(selectedSlip.time_slot.split(':')[0]) + 1).toString().padStart(2, '0')}:${selectedSlip.time_slot.split(':')[1]}` : 'N/A'
                                  }
                                </div>
                                <div><span className="font-medium">Amount Due:</span> {formatAmount(selectedSlip.total_amount)}</div>
                                <div><span className="font-medium">Submitted:</span> {new Date(selectedSlip.created_at).toLocaleString()}</div>
                              </div>
                              {selectedSlip.special_notes && (
                                <div className="mt-3">
                                  <span className="font-medium">Special Notes:</span> 
                                  <p className="text-sm text-gray-600 mt-1">{selectedSlip.special_notes}</p>
                                </div>
                              )}
                            </div>

                            {/* Payment Slip Image */}
                            <div>
                              <h3 className="font-medium mb-2">Payment Slip</h3>
                              <img 
                                src={selectedSlip.payment_slip_url} 
                                alt="Payment slip" 
                                className="max-w-full h-auto border rounded-lg"
                              />
                            </div>

                            {/* Manual Actions */}
                            <div className="flex gap-2 pt-4 border-t">
                              <Button 
                                onClick={() => updateBookingStatus(selectedSlip.id, 'confirmed')}
                                className="bg-green-600 hover:bg-green-700"
                                disabled={selectedSlip.status === 'confirmed'}
                              >
                                <CheckCircle className="w-4 h-4 mr-2" />
                                Approve & Confirm Booking
                              </Button>
                              <Button 
                                onClick={() => updateBookingStatus(selectedSlip.id, 'cancelled')}
                                variant="destructive"
                                disabled={selectedSlip.status === 'cancelled'}
                              >
                                <XCircle className="w-4 h-4 mr-2" />
                                Reject Payment
                              </Button>
                            </div>
                          </div>
                        )}
                      </DialogContent>
                    </Dialog>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        
        {/* Pagination Controls */}
        {totalPages > 1 && (
          <SegmentedPagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={goToPage}
            className="py-4 border-t"
          />
        )}
        
        {paymentSlips.length === 0 && !loading && (
          <div className="text-center py-12 text-gray-500">
            <Receipt className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-medium mb-2">No Payment Slips Found</h3>
            <p>Payment slips will appear here when customers upload them with their bookings.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default PaymentSlipTable;