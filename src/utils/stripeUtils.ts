// Payment method types for Stripe integration
export type PaymentMethod = 'promptpay' | 'card';

// Fee structure for BokBok booking system
export const STRIPE_FEES = {
  promptpay: 0,      // No surcharge for PromptPay QR payments
  card: 1500         // ฿15 surcharge for credit/debit cards (in cents)
} as const;

// Calculate total amount with fees for Stripe checkout
export const calculateStripeAmount = (baseAmount: number, method: PaymentMethod) => {
  const feeAmount = STRIPE_FEES[method];
  
  return {
    baseAmount,                              // Original booking amount (in cents)
    feeAmount,                              // Processing fee amount (in cents)
    totalAmount: baseAmount + feeAmount,    // Final charge amount (in cents)
    displayTotal: (baseAmount + feeAmount) / 100  // For UI display (in baht)
  };
};

// Format payment method information for UI display
export const getPaymentMethodInfo = (method: PaymentMethod, baseAmount: number) => {
  const amounts = calculateStripeAmount(baseAmount, method);
  
  const methodInfo = {
    promptpay: {
      title: 'PromptPay QR Code',
      description: 'Scan with your banking app',
      price: `฿${amounts.displayTotal.toFixed(0)}`,
      savings: 'Recommended • No fees',
      icon: 'qr-code',
      recommended: true
    },
    card: {
      title: 'Credit/Debit Card', 
      description: `฿${(baseAmount/100).toFixed(0)} + ฿15 processing fee`,
      price: `฿${amounts.displayTotal.toFixed(0)}`,
      savings: null,
      icon: 'credit-card',
      recommended: false
    }
  };
  
  return methodInfo[method];
};

// Validate Stripe environment configuration
export const validateStripeConfig = () => {
  const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
  
  if (!publishableKey || publishableKey === 'pk_test_your_sandbox_key_here') {
    throw new Error('Stripe publishable key not configured. Please set VITE_STRIPE_PUBLISHABLE_KEY in your .env file.');
  }
  
  const isTestMode = publishableKey.startsWith('pk_test_');
  
  return {
    publishableKey,
    isTestMode,
    isConfigured: true
  };
};

// Format amounts for Stripe API (convert to cents if needed)
export const formatAmountForStripe = (amount: number): number => {
  // If amount is already in cents (> 1000), return as-is
  // If amount is in baht (< 1000), convert to cents
  return amount > 1000 ? amount : amount * 100;
};

// Format display amounts from cents to baht
export const formatDisplayAmount = (amountInCents: number): string => {
  return `฿${(amountInCents / 100).toFixed(0)}`;
};