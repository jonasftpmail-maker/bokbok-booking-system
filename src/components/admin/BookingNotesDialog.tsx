import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { StickyNote, RefreshCw } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface BookingNotesDialogProps {
  isOpen: boolean;
  onClose: () => void;
  bookingId: string;
  initialNotes: string;
  initialPaymentConfirmed?: boolean;
  customerName: string;
  bookingRef: string;
  onNotesUpdated: () => void;
  onCancelBooking?: (bookingId: string) => void;
  bookingType?: string;
  status?: string;
  totalAmount?: number;
  refundAmount?: number;
  refundStatus?: string;
  refundReason?: string;
}

export const BookingNotesDialog = ({
  isOpen,
  onClose,
  bookingId,
  initialNotes,
  initialPaymentConfirmed = false,
  customerName,
  bookingRef,
  onNotesUpdated,
  onCancelBooking,
  bookingType,
  status,
  totalAmount = 0,
  refundAmount = 0,
  refundStatus = 'none',
  refundReason = ''
}: BookingNotesDialogProps) => {
  const [notes, setNotes] = useState(initialNotes || '');
  const [paymentConfirmed, setPaymentConfirmed] = useState(initialPaymentConfirmed);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [isCompletingSession, setIsCompletingSession] = useState(false);
  const [refundAmountInput, setRefundAmountInput] = useState('');
  const [refundReasonInput, setRefundReasonInput] = useState('');
  const [isProcessingRefund, setIsProcessingRefund] = useState(false);
  const { toast } = useToast();

  const handleSave = async () => {
    setIsSaving(true);
    
    try {
      // Prepare update data
      const updateData: any = {
        special_notes: notes.trim() || null,
        payment_confirmed: paymentConfirmed
      };

      // If marking as paid and amount is provided, update total_amount
      if (paymentConfirmed && paymentAmount.trim()) {
        const amount = parseFloat(paymentAmount);
        if (!isNaN(amount) && amount >= 0) {
          updateData.total_amount = Math.round(amount * 100); // Convert to cents
        }
      }

      const { error } = await supabase
        .from('bookings')
        .update(updateData)
        .eq('id', bookingId);

      if (error) throw error;

      toast({
        title: "Notes updated",
        description: "Booking notes and payment status have been saved successfully.",
      });

      onNotesUpdated();
      onClose();
    } catch (error) {
      console.error('Error updating notes:', error);
      toast({
        title: "Error",
        description: "Failed to update booking notes. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    setNotes(initialNotes || '');
    setPaymentConfirmed(initialPaymentConfirmed);
    setShowCancelConfirm(false);
    onClose();
  };

  const handleCancelBooking = () => {
    if (onCancelBooking) {
      onCancelBooking(bookingId);
      handleClose();
    }
  };

  const handleCompleteSession = async () => {
    setIsCompletingSession(true);
    
    try {
      const { error } = await supabase
        .from('bookings')
        .update({ status: 'completed' })
        .eq('id', bookingId);

      if (error) throw error;

      toast({
        title: "Session completed",
        description: "Open Play session has been marked as completed and added to revenue.",
      });

      onNotesUpdated();
      onClose();
    } catch (error) {
      console.error('Error completing session:', error);
      toast({
        title: "Error",
        description: "Failed to complete session. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsCompletingSession(false);
    }
  };

  const handleProcessRefund = async () => {
    setIsProcessingRefund(true);
    
    try {
      const refundAmountCents = Math.round(parseFloat(refundAmountInput) * 100);
      const maxRefundable = totalAmount - refundAmount;
      
      if (refundAmountCents > maxRefundable) {
        toast({
          title: "Invalid refund amount",
          description: "Refund amount cannot exceed the remaining balance.",
          variant: "destructive",
        });
        return;
      }

      const newRefundAmount = refundAmount + refundAmountCents;
      const refundStatus = newRefundAmount >= totalAmount ? 'full' : 'partial';
      
      const { error } = await supabase
        .from('bookings')
        .update({
          refund_amount: newRefundAmount,
          refund_reason: refundReasonInput.trim() || null,
          refund_date: new Date().toISOString(),
          refund_status: refundStatus,
          special_notes: notes.trim() || null
        })
        .eq('id', bookingId);

      if (error) throw error;

      toast({
        title: "Refund processed",
        description: `${refundStatus === 'full' ? 'Full' : 'Partial'} refund of ฿${parseFloat(refundAmountInput).toFixed(2)} has been processed.`,
      });

      setRefundAmountInput('');
      setRefundReasonInput('');
      onNotesUpdated();
      onClose();
    } catch (error) {
      console.error('Error processing refund:', error);
      toast({
        title: "Error",
        description: "Failed to process refund. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessingRefund(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <StickyNote className="h-4 w-4" />
            Booking Notes
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="bg-muted p-3 rounded-lg">
            <div className="text-sm text-muted-foreground">Customer</div>
            <div className="font-medium">{customerName}</div>
            <div className="text-sm text-muted-foreground mt-1">Ref: {bookingRef}</div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Add notes about this booking (player count, special requests, parking, etc.)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              maxLength={500}
              className="resize-none"
            />
            <div className="text-xs text-muted-foreground text-right">
              {notes.length}/500 characters
            </div>
          </div>
          
          <div className="flex items-center space-x-2 p-3 bg-green-50 rounded-lg border border-green-200">
            <Checkbox
              id="payment-confirmed"
              checked={paymentConfirmed}
              onCheckedChange={(checked) => setPaymentConfirmed(checked === true)}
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

          {/* Refund Section - Only show for confirmed bookings with payment */}
          {(status === 'confirmed' || status === 'completed') && totalAmount > 0 && (
            <div className="space-y-3 p-3 bg-orange-50 rounded-lg border border-orange-200">
              <div className="flex items-center gap-2">
                <RefreshCw className="h-4 w-4 text-orange-600" />
                <Label className="text-orange-800 font-medium">Refund Management</Label>
              </div>
              
              {/* Current refund status */}
              <div className="text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="text-orange-700">Total Amount:</span>
                  <span className="font-medium">฿{(totalAmount / 100).toFixed(2)}</span>
                </div>
                {refundAmount > 0 && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-orange-700">Refunded:</span>
                      <span className="font-medium text-red-600">-฿{(refundAmount / 100).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between border-t pt-1">
                      <span className="text-orange-700 font-medium">Remaining:</span>
                      <span className="font-medium">฿{((totalAmount - refundAmount) / 100).toFixed(2)}</span>
                    </div>
                    {refundReason && (
                      <div className="text-xs text-orange-600 mt-2">
                        Previous refund reason: {refundReason}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Only show refund form if there's remaining balance */}
              {totalAmount > refundAmount && (
                <div className="space-y-2 border-t pt-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label htmlFor="refund-amount" className="text-sm text-orange-700">
                        Refund Amount (THB)
                      </Label>
                      <Input
                        id="refund-amount"
                        type="number"
                        step="0.01"
                        min="0"
                        max={(totalAmount - refundAmount) / 100}
                        placeholder="0.00"
                        value={refundAmountInput}
                        onChange={(e) => setRefundAmountInput(e.target.value)}
                        className="bg-white text-sm"
                      />
                    </div>
                    <div>
                      <Label htmlFor="refund-reason" className="text-sm text-orange-700">
                        Reason
                      </Label>
                      <Select value={refundReasonInput} onValueChange={setRefundReasonInput}>
                        <SelectTrigger className="bg-white text-sm">
                          <SelectValue placeholder="Select reason" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="customer_request">Customer Request</SelectItem>
                          <SelectItem value="weather">Weather</SelectItem>
                          <SelectItem value="facility_issue">Facility Issue</SelectItem>
                          <SelectItem value="booking_error">Booking Error</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <Button 
                    onClick={handleProcessRefund}
                    disabled={!refundAmountInput || !refundReasonInput || isProcessingRefund || parseFloat(refundAmountInput) <= 0}
                    size="sm"
                    className="w-full bg-orange-600 hover:bg-orange-700"
                  >
                    {isProcessingRefund ? 'Processing...' : 'Process Refund'}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <div className="flex gap-2 w-full sm:w-auto">
            <Button variant="outline" onClick={handleClose} disabled={isSaving || isCompletingSession || isProcessingRefund}>
              Close
            </Button>
            <Button onClick={handleSave} disabled={isSaving || isCompletingSession || isProcessingRefund}>
              {isSaving ? 'Saving...' : 'Save Notes'}
            </Button>
          </div>
          
          {/* Session Complete button for Open Play bookings */}
          {bookingType === 'open_play' && status === 'confirmed' && (
            <div className="w-full sm:w-auto">
              <Button 
                onClick={handleCompleteSession}
                disabled={isSaving || isCompletingSession || isProcessingRefund}
                className="w-full sm:w-auto bg-green-600 hover:bg-green-700"
              >
                {isCompletingSession ? 'Completing...' : '✅ Session Complete'}
              </Button>
            </div>
          )}
          
          {onCancelBooking && (
            <div className="w-full sm:w-auto">
              {!showCancelConfirm ? (
                <Button 
                  variant="destructive" 
                  onClick={() => setShowCancelConfirm(true)}
                  disabled={isSaving || isCompletingSession || isProcessingRefund}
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
                    disabled={isSaving || isCompletingSession || isProcessingRefund}
                  >
                    No
                  </Button>
                  <Button 
                    variant="destructive" 
                    size="sm" 
                    onClick={handleCancelBooking}
                    disabled={isSaving || isCompletingSession || isProcessingRefund}
                  >
                    Yes, Cancel
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};