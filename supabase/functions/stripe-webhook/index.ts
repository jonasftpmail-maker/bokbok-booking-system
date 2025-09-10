import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "@supabase/supabase-js";

const cryptoProvider = globalThis.crypto;

serve(async (req) => {
  const signature = req.headers.get('stripe-signature');
  
  if (!signature) {
    return new Response('No signature', { status: 400 });
  }

  const secret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
  if (!secret) {
    console.error('STRIPE_WEBHOOK_SECRET not set');
    return new Response('Webhook secret not configured', { status: 500 });
  }

  try {
    const body = await req.text();
    
    // Parse Stripe signature header
    const parts = signature.split(',');
    const timestamp = parts.find(p => p.startsWith('t='))?.split('=')[1];
    const sig = parts.find(p => p.startsWith('v1='))?.split('=')[1];
    
    if (!timestamp || !sig) {
      return new Response('Invalid signature format', { status: 400 });
    }
    
    // Verify signature
    const encoder = new TextEncoder();
    const key = await cryptoProvider.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    
    const signedPayload = `${timestamp}.${body}`;
    const expectedSig = await cryptoProvider.subtle.sign(
      'HMAC',
      key,
      encoder.encode(signedPayload)
    );
    
    const expectedHex = Array.from(new Uint8Array(expectedSig))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    
    if (expectedHex !== sig) {
      console.error('Signature mismatch');
      return new Response('Invalid signature', { status: 401 });
    }
    
    // Parse the event
    const event = JSON.parse(body);
    console.log('✅ Webhook verified:', event.type);
    
    // Handle checkout.session.completed
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      console.log('Processing checkout session:', session.id);
      
      if (session.metadata?.bookingId) {
        const supabase = createClient(
          Deno.env.get('SUPABASE_URL')!,
          Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
        );
        
        const { error } = await supabase
          .from('bookings')
          .update({ status: 'confirmed' })
          .eq('id', session.metadata.bookingId);
          
        if (error) {
          console.error('Failed to update booking:', error);
        } else {
          console.log('Updated booking:', session.metadata.bookingId);
        }
      }
    }
    
    return new Response(JSON.stringify({ received: true }), {
      headers: { 'Content-Type': 'application/json' },
      status: 200
    });
    
  } catch (err) {
    console.error('Webhook error:', err);
    return new Response(`Webhook error: ${err.message}`, { status: 400 });
  }
});
