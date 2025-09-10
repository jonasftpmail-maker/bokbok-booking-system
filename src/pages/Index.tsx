import { useState, useCallback, useMemo, useEffect, memo, lazy, Suspense } from 'react';
import { Calendar, Clock, Users, MapPin, Phone, Mail, Settings, LogOut } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import ProgressiveAvailabilityGrid from '@/components/ProgressiveAvailabilityGrid';
import FastLoadingGrid from '@/components/FastLoadingGrid';
import LanguageToggle from '@/components/LanguageToggle';
import OptimizedImage from '@/components/OptimizedImage';

// Lazy load heavy components for better initial load
const BookingForm = lazy(() => import('@/components/BookingForm'));
const FeatureSection = lazy(() => import('@/components/FeatureSection'));

import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { useParallelDataFetching } from '@/hooks/useParallelDataFetching';
import { preloadCriticalImages, preloadCriticalRoutes } from '@/utils/preloader';
import { formatDateForDatabase, getThailandToday, getMaxBookingDateSync } from '@/utils/dateUtils';
import { useDateOptimization } from '@/hooks/usePerformanceOptimization';
import { supabase } from '@/integrations/supabase/client';

const Index = memo(() => {
  // Use performance-optimized date management
  const { today, createDateKey, isDateToday } = useDateOptimization();
  
  const [selectedDate, setSelectedDate] = useState<Date>(() => today);
  const [selectedSlots, setSelectedSlots] = useState<Array<{courtId: number, date: Date, timeSlot: string}>>([]);
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [currentBookingSlots, setCurrentBookingSlots] = useState<{courtId: number, timeSlots: string[], date: Date}[] | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [maxBookingDate, setMaxBookingDate] = useState<Date>(getMaxBookingDateSync());
  
  const { user, loading: authLoading, signOut } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  // Parallel data fetching for optimal performance
  const { courts: courtsData, isLoading: dataLoading } = useParallelDataFetching(selectedDate);
  
  // Preload critical resources immediately for better perceived performance
  useEffect(() => {
    // Start preloading immediately, don't wait for auth
    preloadCriticalImages();
    preloadCriticalRoutes();
  }, []);

  // Fetch configurable booking advance limit
  useEffect(() => {
    const fetchMaxDate = async () => {
      try {
        const { data, error } = await supabase
          .from('system_settings')
          .select('setting_value')
          .eq('setting_key', 'booking_advance_limit_days')
          .single();

        if (!error && data) {
          const advanceDays = parseInt(data.setting_value) || 28;
          setMaxBookingDate(getMaxBookingDateSync(advanceDays));
        }
      } catch (error) {
        console.warn('Failed to fetch booking advance limit, using default');
      }
    };

    fetchMaxDate();
  }, []);

  // Check for password reset token and redirect to auth page
  useEffect(() => {
    const fullUrl = window.location.href;
    const hashFragment = window.location.hash;
    const searchParams = window.location.search;
    
    console.log('Index.tsx: Full URL:', fullUrl);
    console.log('Index.tsx: Hash fragment:', hashFragment);
    console.log('Index.tsx: Search params:', searchParams);
    
    if (hashFragment.includes('type=recovery') || hashFragment.includes('access_token')) {
      console.log('Index.tsx: Password reset detected, redirecting to /auth');
      // Store the entire hash for the auth page
      sessionStorage.setItem('password_reset_mode', 'true');
      sessionStorage.setItem('reset_hash', hashFragment);
      sessionStorage.setItem('reset_search', searchParams);
      navigate('/auth');
      return;
    }
  }, [navigate]);

  // Check for booking status messages from URL parameters
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const bookingStatus = urlParams.get('booking_status');
    const bookingId = urlParams.get('booking_id');
    
    if (bookingStatus) {
      if (bookingStatus === 'approved' || bookingStatus === 'confirmed') {
        toast({
          title: "🎉 Booking Confirmed!",
          description: "Your payment has been verified and your booking is confirmed. You'll receive a confirmation email shortly.",
        });
      } else if (bookingStatus === 'disapproved' || bookingStatus === 'failed') {
        toast({
          title: "❌ Booking Payment Failed",
          description: "There was an issue with your payment verification. Please contact us or try booking again with a valid payment slip.",
          variant: "destructive",
        });
      } else if (bookingStatus === 'pending') {
        toast({
          title: "⏳ Payment Under Review",
          description: "Your payment slip has been submitted and is under review. You'll be notified once it's verified.",
        });
      }
      
      // Clean up URL parameters after showing the message
      const newUrl = window.location.pathname;
      window.history.replaceState({}, document.title, newUrl);
    }
  }, [toast]);

  const handleSlotSelection = useCallback((courtId: number, date: Date, timeSlot: string) => {
    if (!user) {
      navigate('/auth');
      return;
    }
    
    const slotIndex = selectedSlots.findIndex(
      slot => slot.courtId === courtId && 
              slot.date.toDateString() === date.toDateString() && 
              slot.timeSlot === timeSlot
    );
    
    if (slotIndex > -1) {
      setSelectedSlots(selectedSlots.filter((_, index) => index !== slotIndex));
    } else {
      setSelectedSlots([...selectedSlots, { courtId, date, timeSlot }]);
    }
  }, [user, navigate, selectedSlots]);


  const handleSignOut = useCallback(async () => {
    await signOut();
    setSelectedSlots([]);
    toast({
      title: t('main.signedOut'),
      description: t('main.signedOutMessage'),
    });
  }, [signOut, toast, t]);

  const handleBookSelectedSlots = useCallback(() => {
    if (selectedSlots.length === 0) {
      toast({
        title: t('main.noSlotsSelected'),
        description: t('main.noSlotsMessage'),
        variant: "destructive",
      });
      return;
    }

    // Group slots by court and date for booking
    const groupedSlots = selectedSlots.reduce((acc, slot) => {
      const key = `${slot.courtId}-${slot.date.toDateString()}`;
      if (!acc[key]) {
        acc[key] = {
          courtId: slot.courtId,
          date: slot.date,
          timeSlots: []
        };
      }
      acc[key].timeSlots.push(slot.timeSlot);
      return acc;
    }, {} as Record<string, any>);

    // Handle multiple court bookings - create booking slots array
    const bookings = Object.values(groupedSlots) as {courtId: number, date: Date, timeSlots: string[]}[];
    
    // Convert to the new BookingSlot format
    const bookingSlots = bookings.map(booking => ({
      courtId: booking.courtId,
      timeSlots: booking.timeSlots,
      date: booking.date
    }));
    
    setCurrentBookingSlots(bookingSlots);
    setShowBookingForm(true);
  }, [selectedSlots, toast, t]);

  const handleBookingSuccess = useCallback(() => {
    setShowBookingForm(false);
    setCurrentBookingSlots(null);
    setSelectedSlots([]);
    // Use React Query invalidation instead of hard page reload
    setRefreshKey(prev => prev + 1);
    
    // Note: Success messaging is now handled by BookingForm component
    // based on actual booking status (confirmed vs pending review)
  }, []);

  const handleBookingCancel = useCallback(() => {
    setShowBookingForm(false);
    setCurrentBookingSlots(null);
  }, []);

  // Ultra-fast loading UI - show content skeleton immediately
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-emerald-50">
        <header className="bg-white shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <OptimizedImage 
                src="/lovable-uploads/37113836-2e6c-48e8-ae86-26f6bf34a086.png" 
                alt="BokBok Pickleball" 
                className="h-2.5 sm:h-4" 
                loading="eager"
              />
              <div className="animate-pulse bg-gray-200 h-8 w-20 rounded"></div>
            </div>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Show court booking skeleton immediately */}
          <div className="space-y-6">
            <div className="h-6 w-48 bg-gray-200 animate-pulse rounded"></div>
            <div className="grid grid-cols-7 gap-2">
              {Array(28).fill(0).map((_, i) => (
                <div key={i} className="h-16 bg-gray-200 animate-pulse rounded"></div>
              ))}
            </div>
            <div className="h-12 w-full bg-gray-200 animate-pulse rounded max-w-md"></div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-emerald-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <OptimizedImage 
                src="/lovable-uploads/37113836-2e6c-48e8-ae86-26f6bf34a086.png" 
                alt="BokBok Pickleball" 
                className="h-2.5 sm:h-4" 
                loading="eager"
              />
            </div>
            <div className="flex items-center space-x-2 sm:space-x-4">
              <LanguageToggle />
              {user && (
                <Link to="/my-bookings">
                  <Button variant="outline" size="sm" className="hidden sm:flex">
                    <Calendar className="w-4 h-4 mr-2" />
                    My Bookings
                  </Button>
                  <Button variant="outline" size="sm" className="sm:hidden">
                    <Calendar className="w-4 h-4" />
                  </Button>
                </Link>
              )}
              <Link to="/admin">
                <Button variant="outline" size="sm" className="hidden sm:flex">
                  <Settings className="w-4 h-4 mr-2" />
                  {t('header.admin')}
                </Button>
                <Button variant="outline" size="sm" className="sm:hidden">
                  <Settings className="w-4 h-4" />
                </Button>
              </Link>
              {user ? (
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600 hidden sm:inline">
                    {t('header.welcomeUser', { email: user.email })}
                  </span>
                  <Button size="sm" variant="outline" onClick={handleSignOut}>
                    <span className="hidden sm:inline">{t('header.logout')}</span>
                    <LogOut className="w-4 h-4 sm:hidden" />
                  </Button>
                </div>
              ) : (
                <Link to="/auth">
                  <Button size="sm" className="flex items-center">
                    <Users className="w-4 h-4 mr-1 sm:mr-2" />
                    <span className="hidden sm:inline">{t('header.login')}</span>
                    <span className="sm:hidden">In</span>
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      {!showBookingForm ? (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl sm:text-4xl font-bold text-gray-900 mb-4">{t('main.title')}</h2>
            <p className="text-lg sm:text-xl text-gray-600">{t('main.subtitle')}</p>
          </div>

          {/* Date Selection */}
          <div className="mb-8 flex justify-center">
            <Card className="w-full max-w-md sm:w-fit">
              <CardContent className="p-4">
                <div className="flex flex-col sm:flex-row items-center space-y-2 sm:space-y-0 sm:space-x-4">
                  <label className="font-medium text-gray-700">{t('main.selectDate')}</label>
                  <input 
                    type="date"
                    value={createDateKey(selectedDate)}
                    onChange={(e) => {
                      const [year, month, day] = e.target.value.split('-').map(Number);
                      setSelectedDate(new Date(year, month - 1, day));
                    }}
                    min={createDateKey(today)}
                    max={createDateKey(maxBookingDate)}
                    className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 w-full sm:w-auto"
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Court Availability Grid - Progressive loading for better UX */}
          <Card className="mb-8">
            <CardContent className="p-6">
              <ProgressiveAvailabilityGrid
                selectedDate={selectedDate}
                selectedSlots={selectedSlots}
                onSlotClick={handleSlotSelection}
                openingTime={7}
                closingTime={22}
              />
            </CardContent>
          </Card>

          {/* Booking Summary & Action */}
          {selectedSlots.length > 0 && (
            <Card className="bg-green-50 border-green-200">
              <CardContent className="p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                  <div className="flex-1">
                    <h3 className="text-base sm:text-lg font-semibold text-green-800 mb-2">
                      {t('main.slotsSelected', { 
                        count: selectedSlots.length, 
                        plural: selectedSlots.length !== 1 ? 's' : '' 
                      })}
                    </h3>
                    <div className="text-xs sm:text-sm text-green-700 space-y-1">
                      {selectedSlots.map((slot, index) => {
                        const startTime = slot.timeSlot;
                        const endTime = String(parseInt(slot.timeSlot) + 1).padStart(2, '0') + ':00';
                        const court = courtsData?.find(c => c.id === slot.courtId);
                        return (
                          <div key={index} className="leading-relaxed">
                            {court?.name || `Court ${slot.courtId}`} • {startTime}–{endTime} • {slot.date.toLocaleDateString()}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <Button 
                    onClick={handleBookSelectedSlots}
                    className="bg-green-600 hover:bg-green-700 w-full sm:w-auto"
                    size="lg"
                  >
                    {t('main.bookSelectedSlots')}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </main>
      ) : (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {currentBookingSlots && (
            <Suspense fallback={
              <div className="max-w-2xl mx-auto">
                <Skeleton className="h-8 w-48 mb-4" />
                <Card>
                  <CardContent className="p-6 space-y-6">
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-40 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </CardContent>
                </Card>
              </div>
            }>
              <BookingForm 
                bookingSlots={currentBookingSlots}
                onCancel={handleBookingCancel}
                onSuccess={handleBookingSuccess}
              />
            </Suspense>
          )}
        </main>
      )}

      {/* Support Section */}
      <section className="bg-white py-12 border-t">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-6">
              Need Support?
            </h3>
            <div className="inline-flex flex-col items-center justify-center bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 shadow-lg border border-green-100">
              <div className="bg-white rounded-xl p-4 shadow-md mb-4">
                <OptimizedImage 
                  src="/lovable-uploads/241a33f6-0538-498a-a813-8c0d44cbcbe5.png"
                  alt="LINE QR Code for Support"
                  className="w-32 h-32 sm:w-40 sm:h-40"
                  loading="lazy"
                />
              </div>
              <p className="text-lg font-semibold text-gray-800 mb-2">
                Need support? Add us on LINE
              </p>
              <p className="text-sm text-gray-600">
                Scan the QR code above to chat with us directly
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p>{t('footer.copyright')}</p>
        </div>
      </footer>

    </div>
  );
});

export default Index;