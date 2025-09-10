import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';

interface UploadProgress {
  stage: 'idle' | 'uploading' | 'processing' | 'completing' | 'success' | 'error';
  progress: number;
  message: string;
  retryCount: number;
}

interface UseEnhancedUploadProps {
  maxRetries?: number;
  timeoutMs?: number;
  onSuccess?: (url: string) => void;
  onError?: (error: Error) => void;
}

export const useEnhancedUpload = ({
  maxRetries = 3,
  timeoutMs = 30000,
  onSuccess,
  onError
}: UseEnhancedUploadProps = {}) => {
  const [uploadState, setUploadState] = useState<UploadProgress>({
    stage: 'idle',
    progress: 0,
    message: '',
    retryCount: 0
  });
  
  const { toast } = useToast();
  const { t } = useLanguage();

  const updateProgress = useCallback((updates: Partial<UploadProgress>) => {
    setUploadState(prev => ({ ...prev, ...updates }));
  }, []);

  const createTimeoutPromise = useCallback((ms: number) => {
    return new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Upload timeout')), ms);
    });
  }, []);

  const uploadWithRetry = useCallback(async (
    file: File,
    userId: string,
    attempt = 1
  ): Promise<string> => {
    
    
    updateProgress({
      stage: 'uploading',
      progress: 10,
      message: t('payment.uploading'),
      retryCount: attempt - 1
    });

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}/${Date.now()}_${attempt}.${fileExt}`;
      
      

      // Upload with timeout
      const uploadPromise = supabase.storage
        .from('payment-slips')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      const result = await Promise.race([
        uploadPromise,
        createTimeoutPromise(timeoutMs)
      ]);

      const { data, error: uploadError } = result as { data: any, error: any };

      if (uploadError) {
        console.error(`❌ Upload error:`, uploadError);
        throw new Error(`Upload failed: ${uploadError.message}`);
      }

      

      updateProgress({
        progress: 60,
        message: t('payment.processing')
      });

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('payment-slips')
        .getPublicUrl(fileName);

      if (!urlData?.publicUrl) {
        console.error(`❌ Failed to get public URL for: ${fileName}`);
        throw new Error('Failed to get public URL');
      }

      

      // Verify upload by checking if file exists (with smaller timeout for verification)
      const verifyPromise = supabase.storage
        .from('payment-slips')
        .download(fileName);

      try {
        const verifyResult = await Promise.race([
          verifyPromise,
          createTimeoutPromise(5000) // Shorter timeout for verification
        ]);

        const { error: verifyError } = verifyResult as { error: any };

        if (verifyError) {
          console.warn(`⚠️ Verification failed but continuing: ${verifyError.message}`);
          // Continue anyway as the upload succeeded and we have a URL
        } else {
          // Upload verified successfully
        }
      } catch (verifyTimeout) {
        console.warn(`⚠️ Verification timeout but continuing as upload succeeded`);
        // Continue anyway as the upload succeeded and we have a URL
      }

      updateProgress({
        progress: 100,
        message: t('payment.uploadSuccess')
      });

      return urlData.publicUrl;

    } catch (error: any) {
      

      if (attempt < maxRetries) {
        
        
        updateProgress({
          progress: 0,
          message: `${t('payment.retrying')} (${attempt}/${maxRetries})`,
          retryCount: attempt
        });

        // Exponential backoff: 1s, 2s, 4s
        const delay = Math.pow(2, attempt - 1) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));

        return uploadWithRetry(file, userId, attempt + 1);
      }

      
      throw error;
    }
  }, [maxRetries, timeoutMs, updateProgress, createTimeoutPromise, t]);

  const updateBookingsWithRetry = useCallback(async (
    bookingIds: string[],
    paymentSlipUrl: string,
    attempt = 1
  ): Promise<void> => {
    
    
    updateProgress({
      stage: 'processing',
      progress: 70,
      message: t('payment.updatingBookings')
    });

    try {
      // Update all bookings with payment slip URL and status
      const { data, error } = await supabase
        .from('bookings')
        .update({
          payment_slip_url: paymentSlipUrl,
          status: 'payment_submitted'
        })
        .in('id', bookingIds)
        .select();

      if (error) {
        console.error(`❌ Database update error:`, error);
        throw new Error(`Database update failed: ${error.message}`);
      }

      

      // Verify all bookings were updated
      const { data: verifyData, error: verifyError } = await supabase
        .from('bookings')
        .select('id, status, payment_slip_url')
        .in('id', bookingIds);

      if (verifyError || !verifyData) {
        console.error(`❌ Verification error:`, verifyError);
        throw new Error('Failed to verify booking updates');
      }

      const failedUpdates = verifyData.filter(
        booking => booking.status !== 'payment_submitted' || 
                  booking.payment_slip_url !== paymentSlipUrl
      );

      if (failedUpdates.length > 0) {
        console.error(`❌ ${failedUpdates.length} bookings failed to update:`, failedUpdates);
        throw new Error(`Failed to update ${failedUpdates.length} bookings`);
      }

      

      updateProgress({
        progress: 90,
        message: t('payment.completing')
      });

    } catch (error: any) {
      

      if (attempt < maxRetries) {
        const delay = Math.pow(2, attempt - 1) * 1000;
        
        await new Promise(resolve => setTimeout(resolve, delay));
        return updateBookingsWithRetry(bookingIds, paymentSlipUrl, attempt + 1);
      }

      
      throw error;
    }
  }, [maxRetries, updateProgress, t]);

  const uploadPaymentSlip = useCallback(async (
    file: File,
    userId: string,
    bookingIds: string[]
  ) => {
    try {
      updateProgress({
        stage: 'uploading',
        progress: 0,
        message: t('payment.starting'),
        retryCount: 0
      });

      // Step 1: Upload file
      const paymentSlipUrl = await uploadWithRetry(file, userId);

      // Step 2: Update bookings
      await updateBookingsWithRetry(bookingIds, paymentSlipUrl);

      updateProgress({
        stage: 'success',
        progress: 100,
        message: t('payment.uploadComplete')
      });

      onSuccess?.(paymentSlipUrl);
      
      toast({
        title: t('payment.uploadSuccess'),
        description: t('payment.uploadSuccessDesc'),
      });

      return paymentSlipUrl;

    } catch (error: any) {
      const errorMessage = error.message || 'Unknown error occurred';
      
      updateProgress({
        stage: 'error',
        progress: 0,
        message: errorMessage
      });

      onError?.(error);

      // Categorize errors for better user feedback
      let userMessage = t('payment.uploadFailed');
      
      if (errorMessage.includes('timeout')) {
        userMessage = t('payment.timeoutError');
      } else if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
        userMessage = t('payment.networkError');
      } else if (errorMessage.includes('storage') || errorMessage.includes('bucket')) {
        userMessage = t('payment.storageError');
      } else if (errorMessage.includes('database') || errorMessage.includes('booking')) {
        userMessage = t('payment.databaseError');
      }

      toast({
        title: t('payment.uploadFailed'),
        description: userMessage,
        variant: "destructive",
      });

      throw error;
    }
  }, [uploadWithRetry, updateBookingsWithRetry, updateProgress, onSuccess, onError, toast, t]);

  const reset = useCallback(() => {
    setUploadState({
      stage: 'idle',
      progress: 0,
      message: '',
      retryCount: 0
    });
  }, []);

  const cancel = useCallback(() => {
    // Note: Actual cancellation of ongoing requests would require AbortController
    updateProgress({
      stage: 'idle',
      progress: 0,
      message: t('payment.cancelled')
    });
  }, [updateProgress, t]);

  return {
    uploadState,
    uploadPaymentSlip,
    reset,
    cancel,
    isUploading: uploadState.stage !== 'idle' && uploadState.stage !== 'success' && uploadState.stage !== 'error'
  };
};