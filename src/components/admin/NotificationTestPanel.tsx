import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Send, TestTube, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const NotificationTestPanel = () => {
  const [bookingId, setBookingId] = useState('');
  const [testing, setTesting] = useState(false);
  const [resending, setResending] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState('');
  const { toast } = useToast();

  const testNotification = async () => {
    if (!bookingId.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter a booking ID',
        variant: 'destructive'
      });
      return;
    }

    setTesting(true);
    try {
      
      
      const { data, error } = await supabase.functions.invoke('send-booking-notification', {
        body: { bookingId: bookingId.trim() }
      });
      
      if (error) {
        throw new Error(`Notification function error: ${error.message}`);
      }
      
      
      
      toast({
        title: 'Test Successful',
        description: 'Notification sent successfully to LINE and email.',
      });
      
    } catch (error) {
      console.error('❌ Test notification failed:', error);
      toast({
        title: 'Test Failed',
        description: `Failed to send notification: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive'
      });
    } finally {
      setTesting(false);
    }
  };

  const resendNotification = async () => {
    if (!selectedBooking) {
      toast({
        title: 'Error',
        description: 'Please select a booking to resend notification',
        variant: 'destructive'
      });
      return;
    }

    setResending(true);
    try {
      
      
      const { data, error } = await supabase.functions.invoke('send-booking-notification', {
        body: { bookingId: selectedBooking }
      });
      
      if (error) {
        throw new Error(`Notification function error: ${error.message}`);
      }
      
      
      
      toast({
        title: 'Notification Resent',
        description: 'Notification has been resent to LINE and email.',
      });
      
    } catch (error) {
      console.error('❌ Resend notification failed:', error);
      toast({
        title: 'Resend Failed',
        description: `Failed to resend notification: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive'
      });
    } finally {
      setResending(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TestTube className="w-5 h-5" />
          Notification Testing Panel
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Test and resend notifications for LINE and email delivery
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Test Notification */}
        <div className="space-y-3">
          <Label htmlFor="booking-id">Test Notification</Label>
          <div className="flex gap-2">
            <Input
              id="booking-id"
              placeholder="Enter booking ID to test..."
              value={bookingId}
              onChange={(e) => setBookingId(e.target.value)}
              className="flex-1"
            />
            <Button 
              onClick={testNotification}
              disabled={testing || !bookingId.trim()}
            >
              {testing ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Send className="w-4 h-4 mr-2" />
              )}
              Test
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            This will send both LINE and email notifications for the specified booking
          </p>
        </div>

        {/* Resend for Recent Bookings */}
        <div className="space-y-3">
          <Label htmlFor="resend-booking">Resend Recent Notification</Label>
          <div className="flex gap-2">
            <Input
              id="resend-booking"
              placeholder="Enter booking ID to resend..."
              value={selectedBooking}
              onChange={(e) => setSelectedBooking(e.target.value)}
              className="flex-1"
            />
            <Button 
              onClick={resendNotification}
              disabled={resending || !selectedBooking}
              variant="outline"
            >
              {resending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Send className="w-4 h-4 mr-2" />
              )}
              Resend
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Use this to resend notifications for bookings where notification delivery may have failed
          </p>
        </div>

        {/* Status Info */}
        <div className="bg-blue-50 p-3 rounded-lg text-sm">
          <p className="font-medium text-blue-800 mb-1">Notification Status:</p>
          <ul className="text-blue-700 space-y-1">
            <li>• LINE notifications go to the configured admin group</li>
            <li>• Email notifications go to active notification email addresses</li>
            <li>• Check browser console for detailed notification logs</li>
            <li>• Failed notifications will show error messages</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default NotificationTestPanel;