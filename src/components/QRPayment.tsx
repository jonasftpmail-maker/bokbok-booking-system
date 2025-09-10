import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, ArrowLeft, Clock, CreditCard, Camera, Upload, Users, Copy, Check } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/hooks/use-toast';
import { useState } from 'react';

interface QRPaymentProps {
  courtName: string;
  timeSlots: string[];
  date: Date;
  totalAmount: number;
  onBack: () => void;
  onPaymentComplete: () => void;
}

const QRPayment = ({ courtName, timeSlots, date, totalAmount, onBack, onPaymentComplete }: QRPaymentProps) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  
  const formatTime = (time: string) => {
    const hour = parseInt(time);
    return `${hour.toString().padStart(2, '0')}:00`;
  };

  const formatTimeRange = (timeSlots: string[]) => {
    const sortedSlots = timeSlots.map(slot => parseInt(slot)).sort((a, b) => a - b);
    const ranges: string[] = [];
    let start = sortedSlots[0];
    let end = start;

    for (let i = 1; i < sortedSlots.length; i++) {
      if (sortedSlots[i] === end + 1) {
        end = sortedSlots[i];
      } else {
        ranges.push(`${formatTime(start.toString())}–${formatTime((end + 1).toString())}`);
        start = sortedSlots[i];
        end = start;
      }
    }
    ranges.push(`${formatTime(start.toString())}–${formatTime((end + 1).toString())}`);
    
    return ranges.join(', ');
  };

  const accountNumber = "194-1-81678-5";
  const accountName = "บจก. บ็อคบ็อค พิคเคิลบอล (BOKBOK PICKLEBALL CO., LTD.)";
  const bankName = "Kasikorn Bank (KBank)";

  const copyAccountNumber = async () => {
    try {
      await navigator.clipboard.writeText(accountNumber);
      setCopied(true);
      toast({
        title: t('payment.accountCopied'),
        variant: "default",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = accountNumber;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      toast({
        title: t('payment.accountCopied'),
        variant: "default",
      });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <Button variant="ghost" onClick={onBack} className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          {t('common.back')}
        </Button>
      </div>

      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">{t('payment.bankTransferTitle')}</CardTitle>
          <p className="text-muted-foreground">{t('payment.bankTransferSubtitle')}</p>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Step 1: Booking Summary */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-center mb-3">
              <div className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-3">1</div>
              <h3 className="font-semibold text-blue-800">{t('payment.stepCheck')}</h3>
            </div>
            <div className="text-center bg-white p-3 rounded border">
              <p className="text-sm text-gray-600 mb-1">
                {courtName} • {formatTimeRange(timeSlots)}
              </p>
              <p className="text-sm text-gray-600 mb-2">
                {date.toLocaleDateString()}
              </p>
              <p className="text-lg font-bold text-blue-800">
                {t('common.total')}: ฿{(totalAmount / 100).toFixed(2)}
              </p>
            </div>
          </div>

          {/* Step 2: Bank Transfer */}
          <div className="bg-green-50 p-4 rounded-lg">
            <div className="flex items-center mb-3">
              <div className="bg-green-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-3">2</div>
              <h3 className="font-semibold text-green-800">{t('payment.stepTransfer')}</h3>
            </div>
            <p className="text-sm text-green-700 mb-3">{t('payment.transferInstructions')}</p>
            
            {/* CRITICAL WARNING */}
            <div className="bg-red-50 border-2 border-red-300 p-4 rounded-lg mb-4">
              <div className="flex items-start gap-3">
                <div className="bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">!</div>
                <div className="space-y-2">
                  <h4 className="font-bold text-red-800 text-base">{t('payment.criticalWarningTitle')}</h4>
                  <p className="text-sm text-red-700 font-semibold leading-relaxed">
                    {t('payment.criticalWarningMessage')}
                  </p>
                </div>
              </div>
            </div>
            
            {/* Bank Account Details - Enhanced Prominence */}
            <div className="relative bg-gradient-to-br from-green-50 to-white p-3 sm:p-6 rounded-lg sm:rounded-xl border-2 sm:border-4 border-green-400 shadow-lg sm:shadow-2xl shadow-green-200/50 ring-1 sm:ring-2 ring-green-300/30">
              {/* Attention Banner - Hidden on mobile to prevent overlap */}
              <div className="hidden sm:block absolute -top-3 left-1/2 transform -translate-x-1/2">
                <div className="bg-green-600 text-white px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-lg">
                  Required Payment Method
                </div>
              </div>
              
              {/* Mobile Banner - Inline for mobile */}
              <div className="sm:hidden mb-3">
                <div className="bg-green-600 text-white px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider text-center">
                  Required Payment Method
                </div>
              </div>
              
              <div className="space-y-5 mt-2">
                {/* Bank Header with Logo */}
                <div className="flex items-center gap-3 bg-white p-3 rounded-lg border border-green-200 shadow-sm">
                  <img 
                    src="/lovable-uploads/776851e5-56b8-4331-a0b9-6148d4b32b58.png" 
                    alt="KBank Logo" 
                    className="w-12 h-12 rounded-full shadow-md"
                  />
                  <div>
                    <p className="text-xs text-gray-600 uppercase tracking-wide mb-1">Bank</p>
                    <p className="text-base font-bold text-gray-900">{bankName}</p>
                  </div>
                </div>
                
                {/* Account Number - Most Prominent */}
                <div className="bg-white p-4 rounded-lg border-2 border-green-300 shadow-lg">
                  <p className="text-xs text-gray-600 uppercase tracking-wide mb-2 font-semibold">{t('payment.accountNumber')}</p>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <p className="text-xl sm:text-2xl font-mono font-black text-green-800 break-all bg-green-50 p-3 rounded border-2 border-green-200">
                      {accountNumber}
                    </p>
                    <Button
                      onClick={copyAccountNumber}
                      variant="outline"
                      size="lg"
                      className="w-full sm:w-auto sm:ml-2 h-12 text-sm font-semibold border-green-300 hover:bg-green-50 hover:border-green-400"
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4 mr-2" />
                          <span className="sm:hidden">Copied!</span>
                          <span className="hidden sm:inline">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 mr-2" />
                          <span className="sm:hidden">Copy</span>
                          <span className="hidden sm:inline">{t('payment.copyAccount')}</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>
                
                {/* Account Name */}
                <div className="bg-white p-4 rounded-lg border border-green-200 shadow-sm">
                  <p className="text-xs text-gray-600 uppercase tracking-wide mb-2 font-semibold">{t('payment.accountName')}</p>
                  <p className="text-sm sm:text-base font-bold text-gray-900 leading-relaxed break-words">{accountName}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Step 3: Save Transfer Slip */}
          <div className="bg-yellow-50 p-4 rounded-lg">
            <div className="flex items-center mb-3">
              <div className="bg-yellow-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-3">3</div>
              <h3 className="font-semibold text-yellow-800">{t('payment.stepSave')}</h3>
            </div>
            <p className="text-sm text-yellow-700">{t('payment.transferSlipInstructions')}</p>
          </div>

          {/* Step 4: Upload Step */}
          <div className="bg-purple-50 p-4 rounded-lg">
            <div className="flex items-center mb-3">
              <div className="bg-purple-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-3">4</div>
              <h3 className="font-semibold text-purple-800">{t('payment.stepUpload')}</h3>
            </div>
            <p className="text-sm text-purple-700">{t('payment.uploadInstructions')}</p>
          </div>

          {/* Step 5: Wait for Confirmation */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center mb-3">
              <div className="bg-gray-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-3">5</div>
              <h3 className="font-semibold text-gray-800">{t('payment.stepWait')}</h3>
            </div>
            <p className="text-sm text-gray-700">{t('payment.waitInstructions')}</p>
          </div>

          {/* Time Limit Warning */}
          <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
            <div className="flex items-center">
              <Clock className="w-5 h-5 text-yellow-600 mr-2" />
              <p className="text-sm text-yellow-800">{t('payment.timeLimit')}</p>
            </div>
          </div>

          {/* Continue Button */}
          <Button 
            onClick={onPaymentComplete}
            className="w-full bg-green-600 hover:bg-green-700 h-12 text-lg"
          >
            <Upload className="w-5 h-5 mr-2" />
            {t('payment.continueToUpload')}
          </Button>

          <p className="text-xs text-gray-500 text-center">
            {t('payment.supportContact')}
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default QRPayment;