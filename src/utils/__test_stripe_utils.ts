// Simple test file to validate Stripe utilities (remove after testing)
import { calculateStripeAmount, getPaymentMethodInfo, validateStripeConfig, formatAmountForStripe, formatDisplayAmount } from './stripeUtils';

// Test fee calculations
console.log('=== Testing Stripe Utilities ===');

// Test PromptPay (no fees)
const promptPayResult = calculateStripeAmount(20000, 'promptpay'); // ฿200
console.log('PromptPay ฿200:', promptPayResult);
// Expected: { baseAmount: 20000, feeAmount: 0, totalAmount: 20000, displayTotal: 200 }

// Test Card (with ฿15 surcharge)
const cardResult = calculateStripeAmount(20000, 'card'); // ฿200 + ฿15
console.log('Card ฿200 + fee:', cardResult);
// Expected: { baseAmount: 20000, feeAmount: 1500, totalAmount: 21500, displayTotal: 215 }

// Test payment method info
const promptPayInfo = getPaymentMethodInfo('promptpay', 20000);
console.log('PromptPay info:', promptPayInfo);

const cardInfo = getPaymentMethodInfo('card', 20000);
console.log('Card info:', cardInfo);

// Test amount formatting
console.log('Format 20000 cents:', formatAmountForStripe(20000)); // Should return 20000 (already in cents)
console.log('Format 200 baht:', formatAmountForStripe(200));     // Should return 20000 (convert to cents)
console.log('Display 21500 cents:', formatDisplayAmount(21500)); // Should return "฿215"

console.log('=== Tests completed ===');