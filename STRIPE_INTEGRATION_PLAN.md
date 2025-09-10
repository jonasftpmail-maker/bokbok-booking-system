# Stripe Payment Integration Plan for BokBok Booking System

## Project Overview
Replace the current manual payment slip system with Stripe's Payment Element for automated PromptPay QR and credit card payments while preserving the existing pay-at-venue functionality for outdoor courts.

## Current System Analysis

### Existing Architecture
- **Frontend**: React TypeScript with Supabase backend
- **Court Types**: 
  - Outdoor courts (3,5): Pay-at-venue, auto-confirm, `status: 'confirmed'`
  - Premium courts (1,2): Payment required, `status: 'pending'` → `'confirmed'`
- **Payment Flow**: Manual payment slip upload → LINE → n8n verification
- **Database**: Dual amount structure (`total_amount` for online charge, `original_amount` for full value)

### Integration Points
- `BookingForm.tsx`: Contains court categorization logic and payment flow
- Current payment methods: `pay_at_venue`, `payment_slip`, `admin_booking`
- Existing components: `QRPayment`, `PaymentSlipUpload` (to be replaced)

## Implementation Strategy: Stripe Payment Element

### Why Payment Element
- **Single Integration**: Handles both PromptPay QR and credit cards automatically
- **Built-in UI**: Pre-built, secure payment components with TypeScript support
- **Automatic Detection**: Shows relevant payment methods based on location/currency
- **Thailand Support**: PromptPay automatically enabled for Thai Stripe accounts
- **Minimal Code Changes**: Drop-in replacement for existing payment components

## Payment Method Prioritization & Fees

### Fee Structure
- **PromptPay QR**: ฿0 surcharge (base price only)
- **Credit Cards**: ฿15 surcharge (to cover higher processing costs)
- **Stripe Processing Costs**:
  - PromptPay: 0.75% + ฿3.50 per transaction
  - Thai Cards: 2.9% + ฿10 per transaction
  - International Cards: 3.4% + ฿10 per transaction

### Customer Experience
1. Select payment method first
2. Show pricing breakdown: "PromptPay QR: ฿200" vs "Credit Card: ฿215 (฿200 + ฿15 fee)"
3. Encourage PromptPay with "Save ฿15 - Pay with QR!" messaging
4. Instant confirmation upon successful payment

## Detailed Implementation Plan

### Phase 1: Setup & Dependencies (30-45 minutes)

#### Step 1.1: Install Stripe Packages
```bash
npm install @stripe/stripe-js @stripe/react-stripe-js
```

#### Step 1.2: Environment Configuration
Add to `.env`:
```env
# Stripe Configuration
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_sandbox_key
STRIPE_SECRET_KEY=sk_test_your_sandbox_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
```

Add to Supabase project secrets:
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`

#### Step 1.3: Stripe Dashboard Setup
1. **Payment Methods**:
   - Navigate to Settings > Payment Methods
   - Enable PromptPay (auto-enabled for Thailand accounts)
   - Enable credit/debit cards
   - Set method priority: PromptPay first

2. **Webhook Configuration**:
   - Go to Developers > Webhooks
   - Add endpoint: `https://[project-id].supabase.co/functions/v1/stripe-webhook`
   - Listen for events: `payment_intent.succeeded`, `payment_intent.payment_failed`

#### Step 1.4: Create Payment Fee Utility
Create `src/utils/paymentFees.ts`:
```typescript
export const PAYMENT_FEES = {
  promptpay: 0,
  card: 15 // ฿15 surcharge for cards
};

export const calculateTotalWithFees = (baseAmount: number, paymentMethod: 'promptpay' | 'card') => {
  const fee = PAYMENT_FEES[paymentMethod];
  return {
    baseAmount,
    fee,
    total: baseAmount + fee
  };
};

export const formatPaymentMethodDisplay = (method: 'promptpay' | 'card', amount: number) => {
  const { baseAmount, fee, total } = calculateTotalWithFees(amount, method);
  
  if (method === 'promptpay') {
    return {
      title: 'PromptPay QR',
      description: 'Scan with your banking app',
      price: `฿${total}`,
      savings: fee > 0 ? null : 'Recommended'
    };
  }
  
  return {
    title: 'Credit/Debit Card',
    description: `Base ฿${baseAmount} + ฿${fee} processing fee`,
    price: `฿${total}`,
    savings: null
  };
};
```

### Phase 2: Backend Edge Functions (2-3 hours)

#### Step 2.1: Create Payment Intent Edge Function
Create `supabase/functions/create-payment-intent/index.ts`:
```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3"

const stripe = Stripe(Deno.env.get('STRIPE_SECRET_KEY') || '', {
  apiVersion: '2023-10-16',
});

serve(async (req) => {
  const { amount, currency = 'thb', paymentMethod, bookingId, metadata } = await req.json();
  
  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount * 100, // Convert to smallest currency unit (satang)
      currency,
      payment_method_types: paymentMethod === 'promptpay' ? ['promptpay'] : ['card'],
      metadata: {
        bookingId,
        paymentMethod,
        ...metadata
      }
    });

    return new Response(
      JSON.stringify({ clientSecret: paymentIntent.client_secret }),
      { 
        headers: { "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        headers: { "Content-Type": "application/json" },
        status: 400,
      }
    );
  }
});
```

#### Step 2.2: Create Stripe Webhook Handler
Create `supabase/functions/stripe-webhook/index.ts`:
```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3"

const stripe = Stripe(Deno.env.get('STRIPE_SECRET_KEY') || '', {
  apiVersion: '2023-10-16',
});

const supabaseClient = createClient(
  Deno.env.get('SUPABASE_URL') ?? '', 
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

serve(async (req) => {
  const signature = req.headers.get('stripe-signature');
  const body = await req.text();
  
  let event;
  
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature!,
      Deno.env.get('STRIPE_WEBHOOK_SECRET')!
    );
  } catch (err) {
    return new Response(`Webhook signature verification failed.`, { status: 400 });
  }

  switch (event.type) {
    case 'payment_intent.succeeded':
      const paymentIntent = event.data.object;
      const bookingId = paymentIntent.metadata.bookingId;
      
      // Update booking status to confirmed
      const { error } = await supabaseClient
        .from('bookings')
        .update({ 
          status: 'confirmed', 
          payment_confirmed: true,
          payment_method: `stripe_${paymentIntent.metadata.paymentMethod}`,
          stripe_payment_intent_id: paymentIntent.id
        })
        .eq('id', bookingId);
      
      if (error) {
        console.error('Error updating booking:', error);
        return new Response(`Database update failed`, { status: 500 });
      }
      
      // Trigger notification (optional - reuse existing notification function)
      break;
      
    case 'payment_intent.payment_failed':
      // Handle failed payments - could update booking status or send notification
      break;
      
    default:
      console.log(`Unhandled event type ${event.type}`);
  }

  return new Response(JSON.stringify({ received: true }), {
    headers: { "Content-Type": "application/json" },
    status: 200,
  });
});
```

### Phase 3: Frontend Integration (3-4 hours)

#### Step 3.1: Create Stripe Provider Wrapper
Create `src/components/payments/StripeProvider.tsx`:
```typescript
import React from 'react';
import { Elements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

interface StripeProviderProps {
  children: React.ReactNode;
  clientSecret?: string;
}

export const StripeProvider: React.FC<StripeProviderProps> = ({ children, clientSecret }) => {
  const options = {
    clientSecret,
    appearance: {
      theme: 'stripe' as const,
    },
  };

  return (
    <Elements stripe={stripePromise} options={options}>
      {children}
    </Elements>
  );
};
```

#### Step 3.2: Create Payment Method Selection Component
Create `src/components/payments/PaymentMethodSelector.tsx`:
```typescript
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { QrCode, CreditCard } from 'lucide-react';
import { formatPaymentMethodDisplay } from '@/utils/paymentFees';

interface PaymentMethodSelectorProps {
  amount: number;
  selectedMethod: 'promptpay' | 'card';
  onMethodChange: (method: 'promptpay' | 'card') => void;
}

export const PaymentMethodSelector: React.FC<PaymentMethodSelectorProps> = ({
  amount,
  selectedMethod,
  onMethodChange,
}) => {
  const promptpayInfo = formatPaymentMethodDisplay('promptpay', amount);
  const cardInfo = formatPaymentMethodDisplay('card', amount);

  return (
    <div className="space-y-3">
      <h3 className="font-semibold">Select Payment Method</h3>
      
      {/* PromptPay Option */}
      <Card 
        className={`cursor-pointer border-2 transition-colors ${
          selectedMethod === 'promptpay' ? 'border-green-500 bg-green-50' : 'border-gray-200'
        }`}
        onClick={() => onMethodChange('promptpay')}
      >
        <CardContent className="flex items-center justify-between p-4">
          <div className="flex items-center space-x-3">
            <QrCode className="h-6 w-6 text-green-600" />
            <div>
              <p className="font-medium">{promptpayInfo.title}</p>
              <p className="text-sm text-gray-600">{promptpayInfo.description}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-bold text-green-600">{promptpayInfo.price}</p>
            {promptpayInfo.savings && (
              <Badge variant="secondary" className="text-xs">Recommended</Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Credit Card Option */}
      <Card 
        className={`cursor-pointer border-2 transition-colors ${
          selectedMethod === 'card' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
        }`}
        onClick={() => onMethodChange('card')}
      >
        <CardContent className="flex items-center justify-between p-4">
          <div className="flex items-center space-x-3">
            <CreditCard className="h-6 w-6 text-blue-600" />
            <div>
              <p className="font-medium">{cardInfo.title}</p>
              <p className="text-sm text-gray-600">{cardInfo.description}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-bold text-blue-600">{cardInfo.price}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
```

#### Step 3.3: Create Stripe Payment Component
Create `src/components/payments/StripePayment.tsx`:
```typescript
import React, { useState, useEffect } from 'react';
import { PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { PaymentMethodSelector } from './PaymentMethodSelector';
import { calculateTotalWithFees } from '@/utils/paymentFees';

interface StripePaymentProps {
  amount: number;
  bookingIds: string[];
  onSuccess: () => void;
  onCancel: () => void;
}

export const StripePayment: React.FC<StripePaymentProps> = ({
  amount,
  bookingIds,
  onSuccess,
  onCancel,
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  
  const [paymentMethod, setPaymentMethod] = useState<'promptpay' | 'card'>('promptpay');
  const [clientSecret, setClientSecret] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const { total: finalAmount } = calculateTotalWithFees(amount, paymentMethod);

  // Create payment intent when payment method changes
  useEffect(() => {
    const createPaymentIntent = async () => {
      setIsLoading(true);
      
      try {
        const response = await fetch('/functions/v1/create-payment-intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: finalAmount,
            paymentMethod,
            bookingId: bookingIds[0], // Primary booking ID
            metadata: {
              bookingIds: bookingIds.join(','),
              totalSlots: bookingIds.length
            }
          }),
        });

        const { clientSecret, error } = await response.json();
        
        if (error) {
          throw new Error(error);
        }
        
        setClientSecret(clientSecret);
      } catch (error) {
        toast({
          title: 'Payment Error',
          description: 'Failed to initialize payment. Please try again.',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (finalAmount > 0) {
      createPaymentIntent();
    }
  }, [paymentMethod, finalAmount, bookingIds]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    
    if (!stripe || !elements || !clientSecret) {
      return;
    }

    setIsProcessing(true);

    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/booking-confirmation`,
        },
        redirect: 'if_required'
      });

      if (error) {
        toast({
          title: 'Payment Failed',
          description: error.message,
          variant: 'destructive',
        });
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        toast({
          title: 'Payment Successful',
          description: 'Your booking has been confirmed!',
        });
        onSuccess();
      }
    } catch (error) {
      toast({
        title: 'Payment Error',
        description: 'An unexpected error occurred. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-8">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2">Initializing payment...</span>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Complete Payment</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <PaymentMethodSelector
          amount={amount}
          selectedMethod={paymentMethod}
          onMethodChange={setPaymentMethod}
        />
        
        {clientSecret && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <PaymentElement />
            
            <div className="flex space-x-4">
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={isProcessing}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!stripe || isProcessing}
                className="flex-1"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Processing...
                  </>
                ) : (
                  `Pay ฿${finalAmount}`
                )}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
};
```

### Phase 4: Integration with BookingForm (1-2 hours)

#### Step 4.1: Update BookingForm.tsx
Modify the existing `BookingForm.tsx` to integrate Stripe payment:

```typescript
// Add these imports
import { StripeProvider } from '@/components/payments/StripeProvider';
import { StripePayment } from '@/components/payments/StripePayment';
import { calculateTotalWithFees } from '@/utils/paymentFees';

// In the BookingForm component, replace the payment display logic:

// Replace the existing payment display section with:
{showPayment && (
  <StripeProvider>
    <StripePayment
      amount={finalAmount} // This is your existing calculated amount
      bookingIds={bookingIds}
      onSuccess={onSuccess}
      onCancel={() => setShowPayment(false)}
    />
  </StripeProvider>
)}

// Update payment method values in booking creation:
// Replace 'payment_slip' with 'stripe_payment' (will be updated by webhook)
paymentMethod = premiumSlots.length > 0 ? 'stripe_payment' : 'pay_at_venue';
```

#### Step 4.2: Remove Old Payment Components
- Comment out or remove imports for `QRPayment` and `PaymentSlipUpload`
- Remove the old payment display logic
- Clean up unused payment slip upload functionality

### Phase 5: Database Updates (30 minutes)

#### Step 5.1: Add New Payment Method Values
Update the `payment_method` field to accept new values:
- `stripe_promptpay`: For PromptPay payments via Stripe
- `stripe_card`: For credit/debit card payments via Stripe
- Keep existing: `pay_at_venue`, `admin_booking`

#### Step 5.2: Optional: Add Stripe Tracking Fields
Consider adding these optional fields to the `bookings` table:
```sql
ALTER TABLE bookings ADD COLUMN stripe_payment_intent_id TEXT;
ALTER TABLE bookings ADD COLUMN payment_method_fee INTEGER DEFAULT 0;
```

### Phase 6: Testing & Validation (2-3 hours)

#### Step 6.1: Stripe Sandbox Testing
1. **PromptPay Testing**:
   - Use test PromptPay payment methods from Stripe docs
   - Verify QR code generation and payment flow
   - Test webhook delivery and booking confirmation

2. **Credit Card Testing**:
   - Use Stripe test card numbers (4242424242424242)
   - Test with 3D Secure cards for authentication flows
   - Verify surcharge calculation and display

3. **Edge Cases**:
   - Failed payments (booking should remain pending)
   - Network errors during payment
   - Webhook delivery failures

#### Step 6.2: Integration Testing
1. **Outdoor Courts**: Verify pay-at-venue flow unchanged
2. **Premium Courts**: Test new Stripe payment flow
3. **Mixed Bookings**: Ensure correct amount calculation with fees
4. **User Experience**: Test complete booking-to-confirmation flow

#### Step 6.3: Mobile Testing
- Ensure Payment Element renders correctly on mobile devices
- Test PromptPay QR scanning flow on mobile banking apps
- Verify responsive design of payment method selection

## Success Criteria

### Functional Requirements
- [ ] PromptPay QR payments work end-to-end
- [ ] Credit card payments work with ฿15 surcharge
- [ ] Payment method selection shows clear pricing
- [ ] Outdoor courts still use pay-at-venue flow
- [ ] Premium courts use new Stripe flow
- [ ] Mixed bookings charge correct amounts
- [ ] Webhooks update booking status correctly
- [ ] Failed payments handled gracefully

### Business Requirements
- [ ] Payment processing fees reduced (PromptPay vs manual verification)
- [ ] User experience improved (instant confirmation)
- [ ] Manual verification workflow eliminated
- [ ] Admin workload reduced significantly
- [ ] Revenue protection maintained with secure payments

### Technical Requirements
- [ ] TypeScript type safety maintained
- [ ] Error handling and user feedback implemented
- [ ] Mobile responsiveness preserved
- [ ] Performance impact minimal
- [ ] Existing booking logic unchanged
- [ ] Database consistency maintained

## Deployment Strategy

### Staging Deployment
1. Deploy to development environment with Stripe test mode
2. Test all payment flows with team members
3. Verify webhook delivery and booking confirmations
4. Load test with multiple concurrent bookings

### Production Rollout
1. **Soft Launch**: Enable for premium courts only, keep payment slip as fallback
2. **Monitor**: Watch for any payment failures or webhook issues
3. **Full Launch**: Remove payment slip option entirely
4. **Cleanup**: Remove unused payment slip components and Edge Functions

## Risk Mitigation

### Technical Risks
- **Webhook Failures**: Implement retry logic and manual reconciliation
- **Payment Element Loading**: Add loading states and error boundaries
- **Network Issues**: Provide clear error messages and retry options

### Business Risks
- **User Adoption**: Provide clear instructions for PromptPay usage
- **Payment Failures**: Maintain customer service process for payment issues
- **Fee Transparency**: Ensure clear disclosure of credit card surcharges

### Rollback Plan
- Keep existing payment slip components (commented out) for quick rollback
- Maintain database compatibility with old payment methods
- Have manual booking creation process as emergency fallback

## Cost Analysis

### Implementation Costs
- **Development Time**: ~2-3 days (8-12 hours total)
- **Testing Time**: ~1 day (4-6 hours)
- **No additional infrastructure costs** (uses existing Supabase setup)

### Operational Savings
- **Reduced Manual Processing**: ~2-3 hours/day saved on payment verification
- **Lower Processing Fees**: PromptPay (0.75% + ฿3.50) vs current manual overhead
- **Instant Confirmations**: Improved customer satisfaction and reduced support queries

### Break-even Analysis
- **Monthly Booking Volume**: ~500 bookings
- **Average Booking Value**: ฿200
- **Processing Fee Savings**: ~฿15,000/month (switching from manual to PromptPay)
- **Implementation ROI**: < 1 month

## Post-Implementation Monitoring

### Key Metrics to Track
- Payment success rate by method (target: >95%)
- Average payment completion time (target: <2 minutes)
- Customer support queries related to payments (target: <5/month)
- Revenue per booking (should increase due to reduced failed payments)

### Dashboard Alerts
- High payment failure rates
- Webhook delivery issues
- Unusual payment patterns
- Customer complaints about payment flow

## Conclusion

This implementation plan provides a comprehensive, low-risk approach to integrating Stripe payments with your BokBok booking system. The phased approach allows for testing at each stage, while the preservation of existing logic minimizes the risk of breaking current functionality.

The combination of PromptPay QR (preferred) and credit cards (with surcharge) provides customers with convenient payment options while optimizing costs for the business. The instant confirmation and elimination of manual verification will significantly improve both customer experience and operational efficiency.

**Estimated Total Implementation Time**: 2-3 days
**Expected ROI**: < 1 month
**Risk Level**: Low (existing systems preserved, phased rollout)
**Business Impact**: High (operational efficiency, customer experience, cost savings)