import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, Clock, Home, Phone, Mail, PartyPopper, AlertTriangle, XCircle } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const BookingConfirmation = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const [timeLeft, setTimeLeft] = useState(1800); // 30 minutes countdown

  // Get booking details from URL params
  const courtName = searchParams.get('court') || 'Court';
  const timeSlots = searchParams.get('timeSlots')?.split(',') || [];
  const date = searchParams.get('date') || '';
  const totalAmount = searchParams.get('amount') || '0';
  const bookingId = searchParams.get('bookingId');

  // Detect Stripe payment success from URL parameters
  const isStripePayment = !!(
    searchParams.get('session_id') || // Stripe Checkout sessions
    searchParams.get('payment_intent') || 
    searchParams.get('payment_intent_client_secret') ||
    searchParams.get('redirect_status') === 'succeeded'
  );

  // Set initial booking status based on payment method
  const [bookingStatus, setBookingStatus] = useState<'pending' | 'confirmed' | 'payment_submitted' | 'disapproved' | 'cancelled'>(
    isStripePayment ? 'confirmed' : 'payment_submitted'
  );
  const [showCelebration, setShowCelebration] = useState(false);

  // Debug translation
  console.log('Language:', language);
  console.log('Translation test:', t('confirmation.confirmedTitle'));

  const formatTime = (time: string) => {
    const [hour, minute] = time.split(':');
    return `${hour.padStart(2, '0')}:${minute || '00'}`;
  };

  // Trigger success celebration immediately for Stripe payments
  useEffect(() => {
    if (isStripePayment) {
      console.log('Stripe payment detected - showing immediate success celebration');
      setShowCelebration(true);
      setTimeout(() => setShowCelebration(false), 3000);
    }
  }, [isStripePayment]);

  // Set up realtime subscription to listen for booking status changes
  useEffect(() => {
    if (!bookingId) return;

    console.log('Setting up realtime subscription for booking:', bookingId);

    // First, check the current status of the booking
    const checkCurrentStatus = async () => {
      const { data: currentBooking } = await supabase
        .from('bookings')
        .select('status')
        .eq('id', bookingId)
        .single();
      
      if (currentBooking?.status === 'confirmed') {
        console.log('Booking is already confirmed');
        setBookingStatus('confirmed');
        setShowCelebration(true);
        setTimeout(() => setShowCelebration(false), 3000);
      } else if (currentBooking?.status === 'disapproved' || currentBooking?.status === 'failed' || currentBooking?.status === 'cancelled') {
        console.log('Booking is disapproved/failed/cancelled');
        setBookingStatus('disapproved');
      }
    };

    checkCurrentStatus();

    // Set up realtime subscription
    const channel = supabase
      .channel(`booking-${bookingId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'bookings',
          filter: `id=eq.${bookingId}`
        },
        (payload) => {
          console.log('Received booking update:', payload);
          const newStatus = payload.new?.status;
          const oldStatus = payload.old?.status;
          
          console.log('Status change:', oldStatus, '->', newStatus);
          
          if (newStatus === 'confirmed' && oldStatus !== 'confirmed') {
            console.log('Booking confirmed! Updating UI...');
            setBookingStatus('confirmed');
            setShowCelebration(true);
            
            // Show success toast
            toast({
              title: t('confirmation.bookingConfirmedToast'),
              description: t('confirmation.paymentVerifiedToast'),
              duration: 6000,
            });

            // Hide celebration after animation
            setTimeout(() => setShowCelebration(false), 3000);
          } else if ((newStatus === 'disapproved' || newStatus === 'failed' || newStatus === 'cancelled') && 
                     oldStatus !== 'disapproved' && oldStatus !== 'failed' && oldStatus !== 'cancelled') {
            console.log('Booking disapproved/failed/cancelled! Updating UI...');
            setBookingStatus('disapproved');
            
            // Show error toast
            toast({
              title: t('confirmation.bookingPaymentFailed'),
              description: t('confirmation.paymentFailedMessage'),
              variant: "destructive",
              duration: 8000,
            });
          }
        }
      )
      .subscribe((status) => {
        console.log('Subscription status:', status);
      });

    // Cleanup subscription on unmount
    return () => {
      console.log('Cleaning up realtime subscription');
      supabase.removeChannel(channel);
    };
  }, [bookingId, toast]);

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => prev > 0 ? prev - 1 : 0);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTimeLeft = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-emerald-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <img src="/lovable-uploads/37113836-2e6c-48e8-ae86-26f6bf34a086.png" alt="BokBok Pickleball" className="h-3 sm:h-5" />
            </div>
            <Button 
              variant="outline" 
              onClick={() => navigate('/')}
              className="flex items-center"
            >
              <Home className="w-4 h-4 mr-2" />
              {t('confirmation.home')}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
        {/* Celebration overlay for confirmed bookings */}
        {showCelebration && (
          <div className="fixed inset-0 bg-green-500 bg-opacity-20 flex items-center justify-center z-50 animate-fade-in">
            <div className="bg-white rounded-lg p-6 sm:p-8 shadow-xl animate-scale-in mx-4">
              <div className="text-center">
                <PartyPopper className="w-12 h-12 sm:w-16 sm:h-16 text-green-600 mx-auto mb-4" />
                <h2 className="text-xl sm:text-2xl font-bold text-green-800 mb-2">{t('confirmation.confirmedTitle')}</h2>
                <p className="text-green-600 text-sm sm:text-base">{t('confirmation.paymentVerified')}</p>
              </div>
            </div>
          </div>
        )}

        <div className="text-center mb-6 sm:mb-8 animate-fade-in">
          <div className="flex justify-center mb-4">
            <div className={`w-12 h-12 sm:w-16 sm:h-16 rounded-full flex items-center justify-center animate-scale-in ${
              bookingStatus === 'confirmed' ? 'bg-green-100' : 
              bookingStatus === 'disapproved' ? 'bg-red-100' : 'bg-yellow-100'
            }`}>
              {bookingStatus === 'confirmed' ? (
                <CheckCircle className="w-6 h-6 sm:w-8 sm:h-8 text-green-600" />
              ) : bookingStatus === 'disapproved' ? (
                <XCircle className="w-6 h-6 sm:w-8 sm:h-8 text-red-600" />
              ) : (
                <Clock className="w-6 h-6 sm:w-8 sm:h-8 text-yellow-600" />
              )}
            </div>
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-3 sm:mb-4 px-2">
            {bookingStatus === 'confirmed' 
               ? t('confirmation.confirmedTitle')
               : bookingStatus === 'disapproved'
               ? t('confirmation.bookingPaymentFailed')
               : t('confirmation.submittedTitle')
            }
          </h2>
          <p className="text-base sm:text-lg text-gray-600 px-2">
             {bookingStatus === 'confirmed'
               ? t('confirmation.confirmedMessage')
               : bookingStatus === 'disapproved'
               ? t('confirmation.paymentFailedMessage')
               : t('confirmation.submittedMessage')
             }
          </p>
        </div>

        <div className="grid gap-4 sm:gap-6 lg:grid-cols-2 lg:gap-8 mb-6 sm:mb-8">
          {/* Status Card */}
          <Card className="animate-fade-in" style={{ animationDelay: '0.1s' }}>
            <CardHeader>
              <CardTitle className={`flex items-center ${
                bookingStatus === 'confirmed' ? 'text-green-700' : 
                bookingStatus === 'disapproved' ? 'text-red-700' : 'text-yellow-700'
              }`}>
                {bookingStatus === 'confirmed' ? (
                  <>
                    <CheckCircle className="w-5 h-5 mr-2" />
                    {t('confirmation.bookingConfirmedStatus')}
                  </>
                 ) : bookingStatus === 'disapproved' ? (
                   <>
                     <XCircle className="w-5 h-5 mr-2" />
                     {t('confirmation.paymentFailed')}
                   </>
                 ) : (
                  <>
                    <Clock className="w-5 h-5 mr-2" />
                    {t('confirmation.pendingConfirmation')}
                  </>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 sm:p-6">
              <div className="space-y-3 sm:space-y-4">
                {bookingStatus === 'confirmed' ? (
                  <div className="bg-green-50 p-3 sm:p-4 rounded-lg border border-green-200">
                    <h3 className="font-semibold text-green-800 mb-2 text-sm sm:text-base">🎉 {t('confirmation.paymentVerified')}</h3>
                    <ul className="text-xs sm:text-sm text-green-700 space-y-1">
                      <li>{t('confirmation.confirmedSteps.step1')}</li>
                      <li>{t('confirmation.confirmedSteps.step2')}</li>
                      <li>{t('confirmation.confirmedSteps.step3')}</li>
                      <li>{t('confirmation.confirmedSteps.step4')}</li>
                    </ul>
                  </div>
                ) : bookingStatus === 'disapproved' ? (
                   <div className="bg-red-50 p-3 sm:p-4 rounded-lg border border-red-200">
                     <h3 className="font-semibold text-red-800 mb-2 text-sm sm:text-base">{t('confirmation.paymentVerificationFailed')}</h3>
                     <ul className="text-xs sm:text-sm text-red-700 space-y-1">
                       <li>{t('confirmation.paymentFailedReasons.reason1')}</li>
                       <li>{t('confirmation.paymentFailedReasons.reason2')}</li>
                       <li>{t('confirmation.paymentFailedReasons.reason3')}</li>
                       <li>{t('confirmation.paymentFailedReasons.reason4')}</li>
                     </ul>
                     <div className="mt-3 pt-3 border-t border-red-200">
                       <p className="text-xs text-red-600 font-medium">
                         {t('confirmation.contactSupport')}
                       </p>
                     </div>
                   </div>
                ) : (
                  <>
                    <div className="bg-yellow-50 p-3 sm:p-4 rounded-lg border border-yellow-200">
                      <h3 className="font-semibold text-yellow-800 mb-2 text-sm sm:text-base">{t('confirmation.whatHappensNext')}</h3>
                      <ul className="text-xs sm:text-sm text-yellow-700 space-y-1">
                        <li>{t('confirmation.verificationSteps.step1')}</li>
                        <li>{t('confirmation.verificationSteps.step2')}</li>
                        <li>{t('confirmation.verificationSteps.step3')}</li>
                        <li>{t('confirmation.verificationSteps.step4')}</li>
                      </ul>
                    </div>
                    
                    <div className="bg-blue-50 p-3 sm:p-4 rounded-lg border border-blue-200">
                      <div className="flex items-center justify-between">
                        <span className="text-xs sm:text-sm font-medium text-blue-800">{t('confirmation.expectedConfirmation')}</span>
                        <span className="text-xs sm:text-sm font-bold text-blue-900">{formatTimeLeft(timeLeft)}</span>
                      </div>
                      <p className="text-xs text-blue-600 mt-1">
                        {t('confirmation.businessHours')}
                      </p>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Booking Details Card */}
          {(courtName || timeSlots.length > 0 || date) && (
            <Card className="animate-fade-in" style={{ animationDelay: '0.2s' }}>
              <CardHeader className="pb-3 sm:pb-6">
                <CardTitle className="text-base sm:text-lg">{t('confirmation.bookingDetails')}</CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 pt-0">
                <div className="space-y-2 sm:space-y-3">
                  {courtName && (
                    <div className="flex justify-between items-start">
                      <span className="text-gray-600 text-sm sm:text-base">{t('confirmation.court')}</span>
                      <span className="font-medium text-sm sm:text-base text-right">{courtName}</span>
                    </div>
                  )}
                  {date && (
                    <div className="flex justify-between items-start">
                      <span className="text-gray-600 text-sm sm:text-base">{t('confirmation.date')}</span>
                      <span className="font-medium text-sm sm:text-base text-right">{new Date(date).toLocaleDateString()}</span>
                    </div>
                  )}
                  {timeSlots.length > 0 && (
                    <div className="flex justify-between items-start">
                      <span className="text-gray-600 text-sm sm:text-base">{t('confirmation.time')}</span>
                       <span className="font-medium text-sm sm:text-base text-right">
                         {(() => {
                           if (timeSlots.length === 1) {
                             const startTime = formatTime(timeSlots[0]);
                             const endHour = parseInt(timeSlots[0].split(':')[0]) + 1;
                             const endTime = `${endHour.toString().padStart(2, '0')}:00`;
                             return `${startTime} – ${endTime}`;
                           } else {
                             const sortedSlots = [...timeSlots].sort();
                             const startTime = formatTime(sortedSlots[0]);
                             const lastSlot = sortedSlots[sortedSlots.length - 1];
                             const endHour = parseInt(lastSlot.split(':')[0]) + 1;
                             const endTime = `${endHour.toString().padStart(2, '0')}:00`;
                             return `${startTime} – ${endTime}`;
                           }
                         })()}
                       </span>
                    </div>
                  )}
                  {totalAmount && totalAmount !== '0' && (
                    <div className="flex justify-between items-start pt-2 border-t">
                      <span className="text-gray-600 text-sm sm:text-base">{t('confirmation.totalAmount')}</span>
                      <span className="font-bold text-green-600 text-sm sm:text-base">
                        ฿{(parseInt(totalAmount) / 100).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Email notification note for confirmed bookings */}
        {bookingStatus === 'confirmed' && (
          <Card className="mb-8 animate-fade-in bg-green-50 border-green-200" style={{ animationDelay: '0.3s' }}>
            <CardContent className="p-4 text-center">
               <div className="flex items-center justify-center mb-2">
                 <Mail className="w-5 h-5 text-green-600 mr-2" />
                 <span className="font-semibold text-green-800">{t('confirmation.confirmationEmailSent')}</span>
               </div>
               <p className="text-sm text-green-700">
                 {t('confirmation.confirmationEmailDesc')}
               </p>
            </CardContent>
          </Card>
        )}

        {/* Status Message for Users */}
        {bookingStatus === 'payment_submitted' && (
          <Card className="mb-6 animate-fade-in bg-gradient-to-r from-yellow-50 via-orange-50 to-yellow-50 border-2 border-yellow-400 shadow-lg animate-pulse" style={{ animationDelay: '0.3s' }}>
            <CardContent className="p-6 relative overflow-hidden">
              {/* Animated background pattern */}
              <div className="absolute inset-0 bg-gradient-to-r from-yellow-100/20 via-orange-100/20 to-yellow-100/20 animate-[slide-in-right_3s_ease-in-out_infinite_alternate]"></div>
              
              <div className="text-center relative z-10">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center mx-auto mb-4 shadow-lg animate-[pulse_2s_ease-in-out_infinite]">
                  <Clock className="w-8 h-8 text-white" />
                </div>
                
                <div className="bg-white/80 rounded-lg p-4 border border-yellow-300 shadow-md">
                   <h3 className="font-bold text-xl text-orange-800 mb-3 flex items-center justify-center gap-2">
                     <AlertTriangle className="w-5 h-5 text-orange-600" />
                     {t('confirmation.workingToConfirm')}
                     <AlertTriangle className="w-5 h-5 text-orange-600" />
                   </h3>
                   <p className="text-orange-700 mb-4 leading-relaxed font-medium">
                     {t('confirmation.workingToConfirmDesc')}
                   </p>
                   <div className="bg-yellow-100 border border-yellow-300 rounded-lg p-3 mb-4">
                     <p className="text-sm text-yellow-800 font-semibold">
                       {t('confirmation.processingTime')}
                     </p>
                     <p className="text-xs text-yellow-700 mt-1">
                       {t('confirmation.processingTimeNote')}
                     </p>
                   </div>
                </div>
                
                <Button 
                  onClick={() => navigate('/my-bookings')}
                  variant="default"
                  className="mt-4 bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white font-semibold px-6 py-3 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105"
                >
                  View My Bookings
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="text-center space-y-4 animate-fade-in" style={{ animationDelay: '0.4s' }}>
          {/* Removed verification button - manual approval only */}
          
          <Button 
            onClick={() => {
              navigate('/');
              window.location.reload();
            }}
            className="bg-green-600 hover:bg-green-700 px-8 py-3 text-lg hover-scale"
          >
            <Home className="w-5 h-5 mr-2" />
            {t('confirmation.returnToHome')}
          </Button>
          
          <p className="text-sm text-gray-500">
            {t('confirmation.closePageMessage')}
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-8 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p>{t('confirmation.copyright')}</p>
        </div>
      </footer>
    </div>
  );
};

export default BookingConfirmation;