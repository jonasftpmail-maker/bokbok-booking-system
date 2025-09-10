# Stripe Integration Phase 2 - Complete Implementation Guide

## Overview
This document provides a comprehensive implementation guide for Phase 2 of the BokBok Stripe integration. It's designed to be used by AI agents or developers to implement the complete backend integration systematically.

## Project Context
- **System**: BokBok Pickleball Booking System (React + Supabase)
- **Goal**: Replace manual payment slip verification with Stripe Embedded Checkout
- **Fee Structure**: PromptPay (฿0 surcharge), Credit Cards (฿15 surcharge - customer pays fees)
- **Existing Logic**: Preserve outdoor court pay-at-venue, integrate with premium courts only
- **Safety**: Admin toggle system for fallback to manual payment system

## Environment Setup (Prerequisites)

### Stripe Configuration (Already Completed)
- ✅ Stripe test account with Thai Baht support
- ✅ Webhook endpoint configured: `https://hcmyxaunjotqykztryzu.supabase.co/functions/v1/stripe-webhook`
- ✅ Events: `checkout.session.completed`, `payment_intent.succeeded`, `payment_intent.payment_failed`
- ✅ PromptPay and Cards enabled in Stripe Dashboard

### Required Secrets (You Need to Add)
```bash
# Supabase Project Secrets (via dashboard or CLI)
STRIPE_SECRET_KEY=sk_test_YOUR_SECRET_KEY_HERE
STRIPE_WEBHOOK_SECRET=whsec_YOUR_WEBHOOK_SECRET_HERE

# Frontend Environment (.env file already has placeholder)
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_YOUR_PUBLISHABLE_KEY_HERE
```

## Phase 2.1: Create Checkout Session Edge Function

### File: `supabase/functions/create-checkout-session/index.ts`

**Purpose**: Generate Stripe checkout sessions with Thai Baht currency and proper fee handling

**Step 1: Basic Function Structure**
```typescript
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.11.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Initialize Stripe
    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') || '', {
      apiVersion: '2023-10-16',
    });

    // Main logic here
    
  } catch (error: any) {
    console.error('Checkout session error:', error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: error.message 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
```

**Step 2: Input Validation and Fee Calculation**
```typescript
// Parse and validate request
const body = await req.json();

// Required fields validation
if (!body.bookingId || typeof body.bookingId !== 'string') {
  throw new Error('bookingId is required and must be a string');
}

if (!body.amount || typeof body.amount !== 'number' || body.amount <= 0) {
  throw new Error('amount is required and must be a positive number');
}

if (!body.paymentMethod || !['promptpay', 'card'].includes(body.paymentMethod)) {
  throw new Error('paymentMethod must be "promptpay" or "card"');
}

if (!body.customerEmail || typeof body.customerEmail !== 'string') {
  throw new Error('customerEmail is required');
}

// Calculate final amount with fees
const CARD_FEE = 1500; // ฿15 in cents
const baseAmount = body.amount;
const feeAmount = body.paymentMethod === 'card' ? CARD_FEE : 0;
const totalAmount = baseAmount + feeAmount;

console.log('Processing checkout session:', {
  bookingId: body.bookingId,
  paymentMethod: body.paymentMethod,
  baseAmount,
  feeAmount,
  totalAmount
});
```

**Step 3: Create Stripe Checkout Session**
```typescript
// Create checkout session
const session = await stripe.checkout.sessions.create({
  payment_method_types: body.paymentMethod === 'promptpay' ? ['promptpay'] : ['card'],
  line_items: [{
    price_data: {
      currency: 'thb',
      product_data: {
        name: `BokBok Court Booking - ${body.metadata?.courtNames || 'Premium Courts'}`,
        description: `${body.metadata?.bookingDate || 'Booking'} | ${body.metadata?.timeSlots || 'Time slots'}`,
      },
      unit_amount: totalAmount,
    },
    quantity: 1,
  }],
  mode: 'payment',
  
  // Success/Cancel URLs
  success_url: `${Deno.env.get('FRONTEND_URL') || 'http://localhost:8080'}/booking-confirmation?session_id={CHECKOUT_SESSION_ID}&booking_id=${body.bookingId}`,
  cancel_url: `${Deno.env.get('FRONTEND_URL') || 'http://localhost:8080'}/?cancelled=true`,
  
  // Customer info
  customer_email: body.customerEmail,
  
  // Metadata for webhook processing
  metadata: {
    bookingId: body.bookingId,
    paymentMethod: body.paymentMethod,
    courtNames: body.metadata?.courtNames || '',
    timeSlots: body.metadata?.timeSlots || '',
    bookingDate: body.metadata?.bookingDate || '',
    baseAmount: baseAmount.toString(),
    feeAmount: feeAmount.toString(),
    originalAmount: body.metadata?.originalAmount?.toString() || baseAmount.toString()
  }
});

return new Response(JSON.stringify({
  success: true,
  sessionId: session.id,
  url: session.url,
  totalAmount: totalAmount,
  feeAmount: feeAmount
}), {
  status: 200,
  headers: { ...corsHeaders, 'Content-Type': 'application/json' }
});
```

**Step 4: Create deno.json Import Map**
Create `supabase/functions/create-checkout-session/deno.json`:
```json
{
  "imports": {
    "stripe": "https://esm.sh/stripe@14.11.0"
  }
}
```

## Phase 2.2: Create Stripe Webhook Handler

### File: `supabase/functions/stripe-webhook/index.ts`

**Purpose**: Process Stripe payment events and update booking status

**Implementation:**
```typescript
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14.11.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Initialize Stripe
    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') || '', {
      apiVersion: '2023-10-16',
    });

    // Initialize Supabase with service role key
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Verify webhook signature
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
      console.error('Webhook signature verification failed:', err);
      return new Response('Webhook signature verification failed', { status: 400 });
    }

    console.log('Received webhook event:', event.type);

    // Handle checkout session completion
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const bookingId = session.metadata?.bookingId;
      const paymentMethod = session.metadata?.paymentMethod;

      if (!bookingId) {
        console.error('No bookingId in session metadata');
        return new Response('Missing booking ID', { status: 400 });
      }

      // Update booking status
      const { error } = await supabase
        .from('bookings')
        .update({
          status: 'confirmed',
          payment_confirmed: true,
          payment_method: paymentMethod === 'promptpay' ? 'stripe_promptpay' : 'stripe_card',
          stripe_checkout_session_id: session.id,
          updated_at: new Date().toISOString()
        })
        .eq('id', bookingId);

      if (error) {
        console.error('Error updating booking:', error);
        return new Response('Database update failed', { status: 500 });
      }

      console.log(`Successfully updated booking ${bookingId} to confirmed`);

      // Optional: Trigger existing notification system
      try {
        await supabase.functions.invoke('send-booking-notification', {
          body: { bookingId }
        });
        console.log('Notification triggered for booking:', bookingId);
      } catch (notificationError) {
        console.error('Notification failed (non-critical):', notificationError);
        // Don't fail the webhook for notification issues
      }
    }

    // Handle payment failures
    if (event.type === 'payment_intent.payment_failed') {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      console.log('Payment failed for intent:', paymentIntent.id);
      // Could update booking status or send notification here
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error: any) {
    console.error('Webhook processing error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
```

## Phase 2.3: Database Updates

### Add New Payment Method Support

**Option 1: No database changes needed (Recommended)**
The existing `payment_method` field in bookings table accepts any text value, so `stripe_promptpay` and `stripe_card` will work as-is.

**Option 2: Add tracking field (Optional Enhancement)**
If you want better tracking, add this field:
```sql
ALTER TABLE bookings ADD COLUMN stripe_checkout_session_id TEXT;
```

## Phase 2.4: Admin Toggle System

### Add System Settings

**Add to system_settings table:**
```sql
INSERT INTO system_settings (key, value, description) VALUES 
('stripe_payments_enabled', 'false', 'Enable Stripe payments for premium courts'),
('fallback_to_manual_payments', 'true', 'Allow fallback to manual payment slip system');
```

### BookingForm Integration Points

**In `src/components/BookingForm.tsx`, around line 242-246, modify payment method logic:**

```typescript
// Check if Stripe is enabled via system settings
const useStripePayments = await checkStripeEnabled(); // You'll implement this

if (premiumSlots.length === 0) {
  // Outdoor-only booking (unchanged)
  bookingStatus = 'confirmed';
  paymentMethod = 'pay_at_venue';
} else if (useStripePayments) {
  // Premium courts with Stripe enabled
  bookingStatus = 'pending';
  paymentMethod = 'stripe_payment'; // Will be updated by webhook
  // Show Stripe checkout instead of setShowPayment(true)
} else {
  // Premium courts with manual payment (existing logic)
  bookingStatus = 'pending';
  paymentMethod = 'payment_slip';
  // Show existing QRPayment/PaymentSlipUpload
  setShowPayment(true);
}
```

## Phase 2.5: Payment Method Selection UI

### Create `src/components/PaymentMethodSelector.tsx`

```typescript
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { QrCode, CreditCard } from 'lucide-react';

interface PaymentMethodSelectorProps {
  amount: number; // Base amount in cents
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
              <p className="font-medium">PromptPay QR Code</p>
              <p className="text-sm text-gray-600">Scan with your banking app</p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-bold text-green-600">฿{baseAmountDisplay}</p>
            <Badge variant="secondary" className="text-xs">Recommended</Badge>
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
              <p className="font-medium">Credit/Debit Card</p>
              <p className="text-sm text-gray-600">฿{baseAmountDisplay} + ฿{cardFee} processing fee</p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-bold text-blue-600">฿{cardTotal.toFixed(0)}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
```

## Testing Strategy

### Test Stripe Functions

**Test Checkout Session Creation:**
```bash
curl -X POST https://hcmyxaunjotqykztryzu.supabase.co/functions/v1/create-checkout-session \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_SUPABASE_ANON_KEY" \
  -d '{
    "bookingId": "test-booking-123",
    "amount": 20000,
    "paymentMethod": "promptpay",
    "customerEmail": "test@example.com",
    "metadata": {
      "courtNames": "Court 1",
      "timeSlots": "09:00-10:00",
      "bookingDate": "2025-09-24",
      "originalAmount": 20000
    }
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "sessionId": "cs_test_...",
  "url": "https://checkout.stripe.com/c/pay/cs_test_...",
  "totalAmount": 20000,
  "feeAmount": 0
}
```

**Test Webhook:**
Use Stripe CLI: `stripe listen --forward-to https://hcmyxaunjotqykztryzu.supabase.co/functions/v1/stripe-webhook`

### Test Payment Methods

**PromptPay Test:**
- Amount: ฿200 → Total: ฿200 (no fee)
- Use Stripe test PromptPay payment methods

**Card Test:**
- Amount: ฿200 → Total: ฿215 (฿15 fee)  
- Use test card: 4242424242424242

## Deployment Order

1. **Deploy Edge Functions** (use MCP tools or Supabase CLI)
2. **Add Stripe secrets** to Supabase project
3. **Test functions** with curl commands
4. **Update BookingForm** with admin toggle logic
5. **Create PaymentMethodSelector** component
6. **Test complete flow** in development
7. **Enable admin toggle** for production testing

## Success Criteria

- ✅ Checkout sessions create successfully for both payment methods
- ✅ PromptPay: ฿200 → ฿200 total (no fee)
- ✅ Card: ฿200 → ฿215 total (฿15 fee)
- ✅ Webhooks receive and process payment confirmations
- ✅ Booking status updates: pending → confirmed
- ✅ Admin can toggle between Stripe and manual payments
- ✅ Outdoor courts unchanged (pay-at-venue)
- ✅ Existing notification system integration works
- ✅ Error handling provides useful feedback

## Rollback Strategy

If issues occur:
1. **Disable Stripe toggle** in system_settings
2. **System falls back** to existing QRPayment/PaymentSlipUpload
3. **All existing functionality** remains intact
4. **Debug and fix** issues in test mode
5. **Re-enable when ready**

## Security Considerations

- ✅ Webhook signature verification prevents tampering
- ✅ All Stripe API calls use secret key (never exposed to frontend)
- ✅ Input validation prevents malicious data
- ✅ CORS configured properly for frontend access
- ✅ Error messages don't expose sensitive information

## Performance Considerations

- ✅ Edge Functions have cold start latency (~1-2 seconds)
- ✅ Stripe API calls add ~200-500ms latency
- ✅ Webhook processing is asynchronous (doesn't block user)
- ✅ Database updates are fast (single row update)

This implementation guide provides everything needed to successfully integrate Stripe payments with the BokBok booking system while maintaining safety and backward compatibility.