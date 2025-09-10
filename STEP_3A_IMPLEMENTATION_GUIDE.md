# Step 3A: Core Stripe Integration Implementation Guide

## Overview
Implement the essential Stripe integration with basic admin toggle functionality. This gets Stripe payments working with minimal UI changes, allowing immediate testing and deployment.

## Phase 3A.1: Database Setup

### **Add System Settings**
Execute these SQL commands via MCP tools:

```sql
INSERT INTO system_settings (setting_key, setting_value, setting_type, description) VALUES
('stripe_payments_enabled', 'false', 'boolean', 'Enable Stripe payments for premium courts'),
('fallback_to_manual_payments', 'true', 'boolean', 'Allow fallback to manual payment when Stripe fails');
```

### **Optional: Add Session Tracking Column**
```sql
ALTER TABLE bookings ADD COLUMN stripe_checkout_session_id TEXT;
```

## Phase 3A.2: System Settings Utility

### **Create `src/utils/systemSettings.ts`**
Simple utility functions for fetching system settings:

```typescript
import { supabase } from '@/integrations/supabase/client';

export const getSystemSetting = async (key: string): Promise<string | null> => {
  try {
    const { data, error } = await supabase
      .from('system_settings')
      .select('setting_value')
      .eq('setting_key', key)
      .single();

    if (error) {
      console.error('Error fetching system setting:', error);
      return null;
    }

    return data?.setting_value || null;
  } catch (error) {
    console.error('System settings error:', error);
    return null;
  }
};

export const isStripeEnabled = async (): Promise<boolean> => {
  const enabled = await getSystemSetting('stripe_payments_enabled');
  return enabled === 'true';
};

export const isFallbackEnabled = async (): Promise<boolean> => {
  const enabled = await getSystemSetting('fallback_to_manual_payments');
  return enabled === 'true';
};
```

## Phase 3A.3: Payment Method Selector Component

### **Create `src/components/PaymentMethodSelector.tsx`**
Component for choosing between PromptPay and Card payments:

```typescript
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { QrCode, CreditCard } from 'lucide-react';

interface PaymentMethodSelectorProps {
  amount: number; // Amount in cents
  selectedMethod: 'promptpay' | 'card';
  onMethodChange: (method: 'promptpay' | 'card') => void;
}

export const PaymentMethodSelector: React.FC<PaymentMethodSelectorProps> = ({
  amount,
  selectedMethod,
  onMethodChange,
}) => {
  const baseAmountDisplay = (amount / 100).toFixed(0);
  const cardFee = 15;
  const cardTotal = (amount / 100) + cardFee;

  return (
    <div className="space-y-3">
      <h3 className="font-semibold text-lg">Select Payment Method</h3>
      
      {/* PromptPay Option */}
      <Card 
        className={`cursor-pointer border-2 transition-colors hover:shadow-md ${
          selectedMethod === 'promptpay' ? 'border-green-500 bg-green-50' : 'border-gray-200'
        }`}
        onClick={() => onMethodChange('promptpay')}
      >
        <CardContent className="flex items-center justify-between p-4">
          <div className="flex items-center space-x-3">
            <QrCode className="h-6 w-6 text-green-600" />
            <div>
              <p className="font-medium">PromptPay QR Code</p>
              <p className="text-sm text-gray-600">Scan with your banking app</p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-bold text-green-600 text-xl">฿{baseAmountDisplay}</p>
            <Badge variant="secondary" className="text-xs bg-green-100 text-green-700">Recommended • No fees</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Credit Card Option */}
      <Card 
        className={`cursor-pointer border-2 transition-colors hover:shadow-md ${
          selectedMethod === 'card' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
        }`}
        onClick={() => onMethodChange('card')}
      >
        <CardContent className="flex items-center justify-between p-4">
          <div className="flex items-center space-x-3">
            <CreditCard className="h-6 w-6 text-blue-600" />
            <div>
              <p className="font-medium">Credit/Debit Card</p>
              <p className="text-sm text-gray-600">฿{baseAmountDisplay} + ฿{cardFee} processing fee</p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-bold text-blue-600 text-xl">฿{cardTotal.toFixed(0)}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
```

## Phase 3A.4: Stripe Payment Flow Component

### **Create `src/components/StripePaymentFlow.tsx`**
Component that handles the complete Stripe payment process:

```typescript
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { PaymentMethodSelector } from './PaymentMethodSelector';
import { supabase } from '@/integrations/supabase/client';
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

  const handlePayment = async () => {
    setLoading(true);
    setError(null);

    try {
      // Call create-checkout-session Edge Function
      const { data, error: functionError } = await supabase.functions.invoke('create-checkout-session', {
        body: {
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
        }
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
    } finally {
      setLoading(false);
    }
  };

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
      />

      <div className="flex space-x-3">
        <Button
          onClick={handlePayment}
          disabled={loading}
          className="flex-1"
          size="lg"
        >
          {loading ? 'Processing...' : `Pay ฿${((amount + (selectedMethod === 'card' ? 1500 : 0)) / 100).toFixed(0)}`}
        </Button>
        
        <Button
          variant="outline"
          onClick={onBack}
          disabled={loading}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
};
```

## Phase 3A.5: BookingForm Integration

### **Modify `src/components/BookingForm.tsx`**

**Step 1: Add imports and state**
```typescript
// Add these imports at the top
import { isStripeEnabled } from '@/utils/systemSettings';
import { StripePaymentFlow } from './StripePaymentFlow';

// Add these state variables around line 50-60
const [showStripePayment, setShowStripePayment] = useState(false);
const [stripeError, setStripeError] = useState<string | null>(null);
```

**Step 2: Modify payment logic (around line 242-246)**
```typescript
// Replace the existing payment logic with:
if (premiumSlots.length === 0) {
  // Outdoor-only booking (unchanged)
  bookingStatus = 'confirmed';
  paymentMethod = 'pay_at_venue';
  paymentConfirmed = true;
  chargeAmount = 0;
} else {
  // Has premium courts - check if Stripe is enabled
  try {
    const stripeEnabled = await isStripeEnabled();
    
    if (stripeEnabled) {
      // Route to Stripe payment
      bookingStatus = 'pending';
      paymentMethod = 'stripe_payment'; // Will be updated by webhook
      paymentConfirmed = false;
      chargeAmount = finalAmount; // Charge premium portion
    } else {
      // Route to existing manual payment
      bookingStatus = 'pending';
      paymentMethod = 'payment_slip';
      paymentConfirmed = false;
      chargeAmount = finalAmount; // Charge premium portion
    }
  } catch (error) {
    console.error('Error checking Stripe status:', error);
    // Fallback to manual payment on error
    bookingStatus = 'pending';
    paymentMethod = 'payment_slip';
    paymentConfirmed = false;
    chargeAmount = finalAmount;
  }
}
```

**Step 3: Update success handler (after booking creation)**
```typescript
// After successful booking creation, around line 340-350
// Replace the existing success logic with:
if (bookingStatus === 'confirmed') {
  // Outdoor-only: Skip payment, go directly to success
  onSuccess();
} else if (paymentMethod === 'stripe_payment') {
  // Premium courts with Stripe: Show Stripe payment flow
  setShowStripePayment(true);
} else {
  // Premium courts with manual payment: Show existing payment flow
  setShowPayment(true);
}
```

**Step 4: Add Stripe payment flow rendering**
```typescript
// Add this after the existing QRPayment conditional rendering
{showStripePayment && bookingIds.length > 0 && (
  <StripePaymentFlow
    bookingId={bookingIds[0]}
    amount={chargeAmount}
    customerEmail={user.email || ''}
    courtNames={bookingSlots.map(slot => 
      courts.find(c => c.id === slot.courtId)?.name || `Court ${slot.courtId}`
    ).join(', ')}
    timeSlots={bookingSlots.flatMap(slot => 
      slot.timeSlots.map(time => `${time}:00`)
    ).join(', ')}
    bookingDate={formatDate(bookingSlots[0].date)}
    originalAmount={originalAmount}
    onBack={() => {
      setShowStripePayment(false);
      setBookingIds([]);
    }}
    onSuccess={onSuccess}
  />
)}
```

## Phase 3A.6: Testing Strategy

### **Manual Testing Approach**
1. **Database Toggle Testing**: Update settings directly via MCP tools
2. **Stripe Disabled**: `UPDATE system_settings SET setting_value = 'false' WHERE setting_key = 'stripe_payments_enabled'`
3. **Stripe Enabled**: `UPDATE system_settings SET setting_value = 'true' WHERE setting_key = 'stripe_payments_enabled'`

### **Test Scenarios**
1. **Outdoor courts**: Should remain pay-at-venue regardless of toggle
2. **Premium courts + Stripe disabled**: Should show existing QR/upload flow
3. **Premium courts + Stripe enabled**: Should show payment method selector
4. **Mixed bookings**: Should apply Stripe toggle to premium portion only

### **Error Testing**
1. **Stripe keys missing**: Should show error in payment flow
2. **Network issues**: Should handle gracefully with error messages
3. **Invalid checkout session**: Should display error and allow retry

## Success Criteria
- ✅ System settings utility functions work
- ✅ BookingForm routes correctly based on toggle
- ✅ Stripe payment flow creates checkout sessions
- ✅ Payment method selector shows fee breakdown correctly
- ✅ Outdoor courts unaffected by changes
- ✅ Error handling provides useful feedback
- ✅ Manual toggle testing works via database

## Implementation Notes
- Keep existing payment flows intact for fallback
- Add comprehensive error logging for debugging
- Test with actual booking data from September 24, 2025
- Verify fee calculations (PromptPay: ฿0, Card: ฿15)
- Ensure mobile responsiveness of new components

This implementation gets core Stripe functionality working with minimal risk to existing systems.