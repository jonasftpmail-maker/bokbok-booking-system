import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { PaymentMethodSelector } from './PaymentMethodSelector';
import { StripeErrorDialog } from './StripeErrorDialog';
import { supabase } from '@/integrations/supabase/client';
import { useStripeSettings } from '@/hooks/useSystemSettings';
import { ArrowLeft, AlertCircle } from 'lucide-react';

interface StripePaymentFlowProps {
  bookingId: string;
  amount: number; // Amount in cents
  customerEmail: string;
  courtNames: string;
  timeSlots: string;
  bookingDate: string;
  originalAmount: number;
  onBack: () => void;
  onSuccess: () => void;
}

export const StripePaymentFlow: React.FC<StripePaymentFlowProps> = ({
  bookingId,
  amount,
  customerEmail,
  courtNames,
  timeSlots,
  bookingDate,
  originalAmount,
  onBack,
  onSuccess,
}) => {
  const [selectedMethod, setSelectedMethod] = useState<'promptpay' | 'card'>('promptpay');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showErrorDialog, setShowErrorDialog] = useState(false);
  const { cardFee } = useStripeSettings();

  const handlePayment = async () => {
    setLoading(true);
    setError(null);

    try {
      // Prepare request payload
      const requestPayload = {
        bookingId,
        amount,
        paymentMethod: selectedMethod,
        customerEmail,
        metadata: {
          courtNames,
          timeSlots,
          bookingDate,
          originalAmount
        }
      };

      // Debug logging to see exactly what we're sending
      console.log('🚀 Stripe request payload:', {
        ...requestPayload,
        customerEmail: customerEmail ? 'PROVIDED' : 'MISSING',
        bookingId: bookingId ? 'PROVIDED' : 'MISSING',
        amount: amount ? amount : 'MISSING/ZERO',
        paymentMethod: selectedMethod
      });

      // Call create-checkout-session Edge Function
      const { data, error: functionError } = await supabase.functions.invoke('create-checkout-session', {
        body: requestPayload
      });

      if (functionError) {
        throw new Error(functionError.message || 'Failed to create checkout session');
      }

      if (!data.success || !data.url) {
        throw new Error(data.error || 'Invalid checkout session response');
      }

      // Redirect to Stripe checkout
      window.location.href = data.url;

    } catch (error: any) {
      console.error('Stripe payment error:', error);
      setError(error.message || 'Payment setup failed');
      setShowErrorDialog(true);
    } finally {
      setLoading(false);
    }
  };

  const finalAmount = selectedMethod === 'card' ? amount + (cardFee * 100) : amount;

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-2">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Booking
        </Button>
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-2">Complete Your Payment</h2>
        <p className="text-gray-600">
          {courtNames} • {bookingDate} • {timeSlots}
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {error}
          </AlertDescription>
        </Alert>
      )}

      <PaymentMethodSelector
        amount={amount}
        selectedMethod={selectedMethod}
        onMethodChange={setSelectedMethod}
        cardFee={cardFee}
      />

      <div className="flex space-x-3">
        <Button
          onClick={handlePayment}
          disabled={loading}
          className="flex-1"
          size="lg"
        >
          {loading ? 'Processing...' : `Pay ฿${(finalAmount / 100).toFixed(0)}`}
        </Button>
        
        <Button
          variant="outline"
          onClick={onBack}
          disabled={loading}
        >
          Cancel
        </Button>
      </div>

      <StripeErrorDialog
        isOpen={showErrorDialog}
        error={error || ''}
        onRetry={() => {
          setShowErrorDialog(false);
          setError(null);
          handlePayment();
        }}
        onUseManual={() => {
          setShowErrorDialog(false);
          onBack();
        }}
        onCancel={() => {
          setShowErrorDialog(false);
          onBack();
        }}
        retrying={loading}
      />
    </div>
  );
};