import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, ExternalLink, Globe } from 'lucide-react';

interface BookingEditDialogProps {
  booking: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: () => void;
}

export const BookingEditDialog = ({ booking, open, onOpenChange, onUpdate }: BookingEditDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    special_notes: booking?.special_notes || '',
    reclub_url: booking?.reclub_url || '',
    status: booking?.status || 'pending'
  });
  const { toast } = useToast();

  const handleSave = async () => {
    if (!booking?.id) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('bookings')
        .update({
          special_notes: formData.special_notes.trim() || null,
          reclub_url: formData.reclub_url.trim() || null,
          status: formData.status,
          updated_at: new Date().toISOString()
        })
        .eq('id', booking.id);

      if (error) throw error;

      toast({
        title: "Booking Updated",
        description: "Booking details have been successfully updated.",
      });

      onUpdate();
      onOpenChange(false);
    } catch (error) {
      console.error('Error updating booking:', error);
      toast({
        title: "Error",
        description: `Failed to update booking: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const isOpenPlay = booking?.booking_type === 'open_play';

  if (!booking) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Edit Booking #{booking.booking_ref || 'N/A'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Booking Info */}
          <div className="bg-muted/30 p-3 rounded-lg space-y-2 text-sm">
            <div><strong>Customer:</strong> {booking.profiles?.full_name || 'N/A'}</div>
            <div><strong>Court:</strong> {booking.courts?.name || `Court ${booking.court_id}`}</div>
            <div><strong>Date:</strong> {new Date(booking.booking_date).toLocaleDateString()}</div>
            <div><strong>Time:</strong> {booking.time_slot || booking.time_slots?.join(', ') || 'N/A'}</div>
            <div><strong>Type:</strong> {booking.booking_type}</div>
          </div>

          {/* Status */}
          <div>
            <Label htmlFor="status">Status</Label>
            <Select value={formData.status} onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="payment_submitted">Payment Submitted</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Reclub URL - Only for Open Play bookings */}
          {isOpenPlay && (
            <div>
              <Label htmlFor="reclub_url" className="flex items-center gap-2">
                <Globe className="w-4 h-4" />
                Reclub Event URL (Optional)
              </Label>
              <Input
                id="reclub_url"
                type="url"
                value={formData.reclub_url}
                onChange={(e) => setFormData(prev => ({ ...prev, reclub_url: e.target.value }))}
                placeholder="https://reclub.com/event/..."
                className="mt-1"
              />
              {formData.reclub_url && (
                <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                  <ExternalLink className="w-3 h-3" />
                  <span>Users will see the Reclub logo and can click to join the event</span>
                </div>
              )}
            </div>
          )}

          {/* Special Notes */}
          <div>
            <Label htmlFor="special_notes">Special Notes</Label>
            <Textarea
              id="special_notes"
              value={formData.special_notes}
              onChange={(e) => setFormData(prev => ({ ...prev, special_notes: e.target.value }))}
              placeholder="Add any special notes about this booking..."
              rows={3}
              className="mt-1"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};