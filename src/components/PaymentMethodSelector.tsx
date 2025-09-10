import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { QrCode, CreditCard } from 'lucide-react';

interface PaymentMethodSelectorProps {
  amount: number; // Amount in cents
  selectedMethod: 'promptpay' | 'card';
  onMethodChange: (method: 'promptpay' | 'card') => void;
  cardFee?: number; // Fee amount in THB
}

export const PaymentMethodSelector: React.FC<PaymentMethodSelectorProps> = ({
  amount,
  selectedMethod,
  onMethodChange,
  cardFee = 15,
}) => {
  const baseAmountDisplay = (amount / 100).toFixed(0);
  const cardTotal = (amount / 100) + cardFee;

  return (
    <div className="space-y-3">
      <h3 className="font-semibold text-lg text-center md:text-left">Select Payment Method</h3>
      
      {/* PromptPay Option */}
      <Card 
        className={`cursor-pointer border-2 transition-colors hover:shadow-md active:scale-98 ${
          selectedMethod === 'promptpay' ? 'border-green-500 bg-green-50' : 'border-gray-200'
        }`}
        onClick={() => onMethodChange('promptpay')}
      >
        <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between p-4 gap-3 sm:gap-0">
          <div className="flex items-center space-x-3">
            <QrCode className="h-6 w-6 text-green-600" />
            <div>
              <p className="font-medium">PromptPay QR Code</p>
              <p className="text-sm text-gray-600">Scan with your banking app</p>
            </div>
          </div>
          <div className="text-center sm:text-right">
            <p className="font-bold text-green-600 text-xl">฿{baseAmountDisplay}</p>
            <Badge variant="secondary" className="text-xs bg-green-100 text-green-700">
              Recommended • No fees
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Credit Card Option */}
      <Card 
        className={`cursor-pointer border-2 transition-colors hover:shadow-md active:scale-98 ${
          selectedMethod === 'card' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
        }`}
        onClick={() => onMethodChange('card')}
      >
        <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between p-4 gap-3 sm:gap-0">
          <div className="flex items-center space-x-3">
            <CreditCard className="h-6 w-6 text-blue-600" />
            <div>
              <p className="font-medium">Credit/Debit Card</p>
              <p className="text-sm text-gray-600">฿{baseAmountDisplay} + ฿{cardFee} processing fee</p>
            </div>
          </div>
          <div className="text-center sm:text-right">
            <p className="font-bold text-blue-600 text-xl">฿{cardTotal.toFixed(0)}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};