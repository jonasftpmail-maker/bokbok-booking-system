import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Upload, CheckCircle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/contexts/LanguageContext';
import { useEnhancedUpload } from '@/hooks/useEnhancedUpload';

interface PaymentSlipUploadProps {
  courtName: string;
  timeSlots: string[];
  date: Date;
  totalAmount: number;
  bookingIds: string[];
  onBack: () => void;
  onComplete: (wasConfirmed: boolean) => void;
}

const PaymentSlipUpload = ({ 
  courtName, 
  timeSlots, 
  date, 
  totalAmount, 
  bookingIds, 
  onBack, 
  onComplete 
}: PaymentSlipUploadProps) => {
  const [file, setFile] = useState<File | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t } = useLanguage();


  // Enhanced upload hook with progress tracking and retry logic
  const { uploadState, uploadPaymentSlip, isUploading } = useEnhancedUpload({
    maxRetries: 3,
    timeoutMs: 15000, // Reduced timeout for faster feedback
    onSuccess: async (url) => {
      
      // Send notifications with proper error handling
      await sendNotifications(bookingIds[0]);
      
      // Navigate after notifications
      const params = new URLSearchParams({
        court: courtName,
        timeSlots: timeSlots.join(','),
        date: date.toISOString(),
        amount: totalAmount.toString(),
        bookingId: bookingIds[0]
      });
      
      
      navigate(`/booking-confirmation?${params.toString()}`);
    },
    onError: (error) => {
      console.error('Upload failed:', error);
    }
  });

  const formatTime = useCallback((time: string) => {
    const hour = parseInt(time);
    return `${hour.toString().padStart(2, '0')}:00`;
  }, []);

  // Enhanced notification function with retry logic
  const sendNotifications = useCallback(async (bookingId: string, retries = 3) => {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        console.log(`🔔 Sending admin notification for booking: ${bookingId} (attempt ${attempt})`);
        
        const { data, error } = await supabase.functions.invoke('send-booking-notification', {
          body: { bookingId }
        });
        
        if (error) {
          throw new Error(`Notification function error: ${error.message}`);
        }
        
        console.log('✅ Admin notification sent successfully:', data);
        
        // Show success toast to admin
        toast({
          title: 'Notification Sent',
          description: 'Admin has been notified of your payment submission.',
        });
        
        return; // Success, exit retry loop
        
      } catch (error) {
        console.error(`❌ Notification attempt ${attempt} failed:`, error);
        
        if (attempt === retries) {
          // Final attempt failed - show error but don't block user flow
          console.error('🚨 All notification attempts failed - admin will not be notified');
          toast({
            title: 'Notification Warning',
            description: 'Your payment was uploaded but admin notification failed. Please contact support.',
            variant: 'destructive',
          });
        } else {
          // Wait before retry (exponential backoff)
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt - 1) * 1000));
        }
      }
    }
  }, [toast]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      // Check file type
      if (!selectedFile.type.startsWith('image/')) {
        toast({
          title: t('payment.invalidFileType'),
          description: t('payment.invalidFileTypeDesc'),
          variant: "destructive",
        });
        return;
      }
      
      // Check file size (max 2MB)
      if (selectedFile.size > 2 * 1024 * 1024) {
        toast({
          title: t('payment.fileTooLarge'),
          description: t('payment.fileTooLargeDesc'),
          variant: "destructive",
        });
        return;
      }
      
      setFile(selectedFile);
    }
  };

  const handleUpload = useCallback(async () => {
    if (!file || !user || isUploading) return;


    // Use the enhanced upload hook for optimized performance
    await uploadPaymentSlip(file, user.id, bookingIds);
  }, [file, user, isUploading, uploadPaymentSlip, bookingIds]);

  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">{t('payment.uploadTitle')}</CardTitle>
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="text-center">
              <h3 className="font-semibold mb-2">{t('booking.summary')}</h3>
              <p className="text-sm text-gray-600 mb-1">
                {courtName} • {timeSlots.sort((a, b) => parseInt(a) - parseInt(b)).map(time => formatTime(time)).join(', ')}
              </p>
              <p className="text-sm text-gray-600 mb-2">
                {date.toLocaleDateString()}
              </p>
              <p className="text-lg font-bold text-blue-800">
                {t('common.total')}: ฿{(totalAmount / 100).toFixed(2)}
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="space-y-6">
            <div className="bg-red-50 border border-red-200 p-4 rounded-lg">
              <h3 className="font-semibold text-red-800 mb-2">{t('payment.uploadWarning')}</h3>
              <p className="text-sm text-red-700">
                {t('payment.uploadWarningDesc')}
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="payment-slip">{t('payment.dragDrop')}</Label>
                <Input
                  id="payment-slip"
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="mt-1"
                />
                <p className="text-xs text-gray-500 mt-1">
                  {t('payment.fileSizeLimit')}
                </p>
              </div>

              {file && (
                <div className="bg-gray-50 p-3 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <Upload className="w-4 h-4 text-gray-600" />
                    <span className="text-sm font-medium">{file.name}</span>
                  </div>
                   <p className="text-xs text-gray-500 mt-1">
                    {t('payment.fileSize')}: {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              )}
            </div>

            <div className="bg-yellow-50 p-4 rounded-lg">
              <p className="text-sm text-yellow-800">
                {t('payment.confirmationWarning')}
              </p>
            </div>

            <Button 
              onClick={handleUpload}
              disabled={!file || isUploading}
              className={`w-full h-12 text-lg transition-all duration-300 ${
                isUploading 
                  ? 'bg-blue-600 hover:bg-blue-600 cursor-not-allowed' 
                  : 'bg-green-600 hover:bg-green-700'
              }`}
            >
              {isUploading ? (
                <div className="flex items-center justify-center space-x-3">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <div className="flex flex-col items-center">
                    <span className="text-base font-medium">
                      {uploadState.message || t('payment.processing')}
                    </span>
                    <div className="flex items-center space-x-2 mt-1">
                      <div className="w-32 h-1 bg-white/30 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-white rounded-full transition-all duration-300"
                          style={{ width: `${uploadState.progress}%` }}
                        />
                      </div>
                      <span className="text-xs">{uploadState.progress}%</span>
                    </div>
                    {uploadState.retryCount > 0 && (
                      <div className="text-xs mt-1 opacity-75">
                        Retry {uploadState.retryCount}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5 mr-2" />
                  {t('payment.submitPayment')}
                </>
              )}
            </Button>

            <p className="text-xs text-gray-500 text-center">
              {t('payment.supportContact')}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentSlipUpload;