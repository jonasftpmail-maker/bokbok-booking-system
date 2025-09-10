import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { Calendar, Clock, MapPin, Users, ArrowLeft, Hash, RefreshCw, AlertCircle, Upload, CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { useState, useCallback, useEffect } from 'react';

const MyBookings = () => {
  const { user, signOut, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [authError, setAuthError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { data: bookings, isLoading, refetch, isFetching, error } = useQuery({
    queryKey: ['user-bookings', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          courts (
            id,
            name,
            type
          )
        `)
        .eq('user_id', user.id)
        .gte('booking_date', new Date().toISOString().split('T')[0])
        .neq('status', 'completed') // Filter out completed bookings
        .order('booking_date', { ascending: true })
        .order('time_slot', { ascending: true });

      if (error) {
        // Check if it's an authentication error
        if (error.message?.includes('JWT') || error.message?.includes('token') || error.code === 'PGRST301') {
          throw new Error('AUTHENTICATION_ERROR');
        }
        throw error;
      }
      return data;
    },
    enabled: !!user?.id && isAuthenticated,
    retry: (failureCount, error) => {
      // Don't retry on authentication errors
      if (error?.message === 'AUTHENTICATION_ERROR') {
        return false;
      }
      return failureCount < 2;
    },
  });

  // Handle query errors in useEffect to avoid infinite re-renders
  useEffect(() => {
    if (error && error.message === 'AUTHENTICATION_ERROR' && !authError) {
      setAuthError('Your session has expired. Please sign in again.');
    }
  }, [error, authError]);

  const handleRefresh = useCallback(async () => {
    if (!isAuthenticated || !user) {
      setAuthError('Please sign in to refresh your bookings.');
      return;
    }

    setIsRefreshing(true);
    setAuthError(null);

    try {
      // Try to refresh the session first
      const { error: sessionError } = await supabase.auth.refreshSession();
      
      if (sessionError) {
        console.error('Session refresh failed:', sessionError);
        setAuthError('Your session has expired. Please sign in again.');
        return;
      }

      // Then refetch the data
      await refetch();
    } catch (error: any) {
      console.error('Refresh failed:', error);
      if (error?.message?.includes('token') || error?.message?.includes('JWT')) {
        setAuthError('Your session has expired. Please sign in again.');
      } else {
        setAuthError('Failed to refresh. Please try again.');
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [isAuthenticated, user, refetch]);

  const handleSignInAgain = useCallback(async () => {
    try {
      await signOut();
      navigate('/auth');
    } catch (error) {
      console.error('Sign out failed:', error);
      navigate('/auth');
    }
  }, [signOut, navigate]);

  const getStatusBadge = (status: string) => {
    const statusColors = {
      pending: 'bg-amber-100 text-amber-800 border-amber-200',
      confirmed: 'bg-green-100 text-green-800 border-green-200',
      cancelled: 'bg-red-100 text-red-800 border-red-200',
    };
    
    return (
      <Badge className={statusColors[status as keyof typeof statusColors] || statusColors.pending}>
        {status}
      </Badge>
    );
  };

  // 🔧 PAYMENT RECOVERY: Check if booking needs payment slip upload
  const needsPaymentUpload = (booking: any) => {
    return booking.status === 'pending' && !booking.payment_slip_url;
  };

  // 🔧 PAYMENT RECOVERY: Create booking form data for payment upload
  const createPaymentUploadData = (booking: any) => {
    const courtName = formatCourtDisplay(booking);
    const timeSlots = booking.is_multi_slot_booking && booking.time_slots 
      ? booking.time_slots 
      : [booking.time_slot];
    
    return {
      courtName,
      timeSlots: timeSlots.filter(Boolean),
      date: new Date(booking.booking_date),
      totalAmount: booking.total_amount,
      bookingIds: [booking.id]
    };
  };

  const formatCourtDisplay = (booking: any) => {
    if (booking.is_multi_slot_booking && booking.court_ids) {
      const uniqueCourtIds = [...new Set(booking.court_ids)];
      if (uniqueCourtIds.length === 1) {
        // Single court, multiple time slots - manually map court ID to name
        const courtId = uniqueCourtIds[0];
        const courtNames = {
          1: 'Court 1',
          2: 'Court 2', 
          3: 'Court 3',
          5: 'Court 4'  // ID 5 maps to Court 4
        };
        return courtNames[courtId as keyof typeof courtNames] || `Court ${courtId}`;
      } else {
        // Multiple different courts
        return `Multiple courts (${uniqueCourtIds.length} courts)`;
      }
    }
    return booking.courts?.name || `Court ${booking.court_id}`;
  };

  const calculateDuration = (booking: any) => {
    if (booking.is_multi_slot_booking && booking.time_slots) {
      return booking.time_slots.length; // Each time slot is 1 hour
    }
    return booking.duration_hours || 1;
  };

  const formatTimeDisplay = (booking: any) => {
    if (booking.is_multi_slot_booking && booking.time_slots) {
      // Remove duplicates and sort time slots
      const uniqueSlots = [...new Set(booking.time_slots)].map((time: string) => 
        time.includes(':') ? time.slice(0, 5) : `${time}:00`
      ).sort();
      
      if (uniqueSlots.length === 1) {
        // Single unique slot, show as range
        const startTime = uniqueSlots[0];
        const [startHour, startMinute] = startTime.split(':').map(Number);
        const endTime = `${String(startHour + 1).padStart(2, '0')}:${String(startMinute).padStart(2, '0')}`;
        return `${startTime}–${endTime}`;
      }
      
      // Check if slots are consecutive
      const areConsecutive = uniqueSlots.every((slot, index) => {
        if (index === 0) return true;
        const prevHour = parseInt(uniqueSlots[index - 1].split(':')[0]);
        const currentHour = parseInt(slot.split(':')[0]);
        const prevMinute = parseInt(uniqueSlots[index - 1].split(':')[1]);
        const currentMinute = parseInt(slot.split(':')[1]);
        return currentHour === prevHour + 1 && prevMinute === currentMinute;
      });
      
      if (areConsecutive) {
        // Show as continuous range
        const startTime = uniqueSlots[0];
        const endSlot = uniqueSlots[uniqueSlots.length - 1];
        const [endHour, endMinute] = endSlot.split(':').map(Number);
        const endTime = `${String(endHour + 1).padStart(2, '0')}:${String(endMinute).padStart(2, '0')}`;
        return `${startTime}–${endTime}`;
      } else {
        // Show individual ranges
        return uniqueSlots.map(slot => {
          const [hour, minute] = slot.split(':').map(Number);
          const endTime = `${String(hour + 1).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
          return `${slot}–${endTime}`;
        }).join(', ');
      }
    }
    
    // For single slot bookings
    if (booking.time_slot) {
      const startTime = booking.time_slot.includes(':') ? booking.time_slot.slice(0, 5) : `${booking.time_slot}:00`;
      const [startHour, startMinute] = startTime.split(':').map(Number);
      const endTime = `${String(startHour + 1).padStart(2, '0')}:${String(startMinute).padStart(2, '0')}`;
      return `${startTime}–${endTime}`;
    }
    
    return 'Time not specified';
  };

  // Handle authentication loading and errors
  if (authLoading || (!isAuthenticated && !authError)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (!isAuthenticated || authError) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto p-6 max-w-4xl">
          <div className="flex items-center gap-4 mb-6">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => navigate('/')}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Button>
          </div>

          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">My Bookings</h1>
            <p className="text-muted-foreground">View and manage your upcoming court reservations</p>
          </div>

          <Alert className="border-amber-200 bg-amber-50">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-amber-800">
              {authError || 'You need to sign in to view your bookings.'}
            </AlertDescription>
          </Alert>

          <div className="mt-6 flex gap-4">
            <Button onClick={handleSignInAgain}>
              Sign In Again
            </Button>
            <Button variant="outline" onClick={() => navigate('/')}>
              Go to Home
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-6 max-w-4xl">
        <div className="flex items-center gap-4 mb-6">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate('/')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Button>
        </div>

        <div className="mb-8 flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">My Bookings</h1>
            <p className="text-muted-foreground">View and manage your upcoming court reservations</p>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRefresh}
            disabled={isFetching || isRefreshing}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${(isFetching || isRefreshing) ? 'animate-spin' : ''}`} />
            {isRefreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
        </div>

        {/* Show query error if not auth-related */}
        {error && !authError && (
          <Alert className="mb-6 border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              Failed to load bookings. Please try refreshing the page.
            </AlertDescription>
          </Alert>
        )}

        {!bookings || (Array.isArray(bookings) && bookings.length === 0) ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Calendar className="w-16 h-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">No upcoming bookings</h3>
              <p className="text-muted-foreground text-center mb-6">
                You don't have any upcoming court reservations.
              </p>
              <Button onClick={() => navigate('/')}>
                Make a Booking
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {Array.isArray(bookings) && bookings.map((booking) => (
              <Card key={booking.id} className="overflow-hidden">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">
                        {formatCourtDisplay(booking)} - {booking.courts?.type || 'Standard'}
                      </CardTitle>
                      
                      {/* Booking Reference */}
                      {booking.booking_ref && (
                        <div className="flex items-center gap-1 mt-1 text-sm font-medium text-primary">
                          <Hash className="w-4 h-4" />
                          <span>Booking ID: {booking.booking_ref}</span>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {format(new Date(booking.booking_date), 'EEEE, MMMM d, yyyy')}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {formatTimeDisplay(booking)}
                        </div>
                      </div>
                    </div>
                    {getStatusBadge(booking.status || 'pending')}
                  </div>
                </CardHeader>
                
                <CardContent className="pt-0">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-muted-foreground" />
                      <span>{formatTimeDisplay(booking)} ({calculateDuration(booking)}h)</span>
                    </div>
                    
                    <div className="font-semibold">
                      ฿{(booking.total_amount / 100).toLocaleString()}
                    </div>
                    
                    <div className="text-xs text-muted-foreground">
                      Booked {format(new Date(booking.created_at!), 'MMM d, h:mm a')}
                    </div>
                  </div>
                  
                  {booking.special_notes && (
                    <div className="mt-4 p-3 bg-muted rounded-lg">
                      <p className="text-sm"><strong>Notes:</strong> {booking.special_notes}</p>
                    </div>
                  )}

                  {/* 🔧 PAYMENT RECOVERY: Show payment upload option for pending bookings */}
                  {needsPaymentUpload(booking) && (
                    <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <Upload className="w-4 h-4 text-blue-600" />
                          </div>
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium text-blue-900 mb-1">Payment Required</h4>
                          <p className="text-sm text-blue-700 mb-3">
                            Upload your payment slip to complete this booking.
                          </p>
                          <Button 
                            size="sm" 
                            className="bg-blue-600 hover:bg-blue-700 text-white"
                            onClick={() => {
                              // 🔍 USER FLOW LOGGING: Track payment recovery navigation
                              console.log('🔧 MyBookings: Payment recovery initiated for booking:', booking.id);
                              console.log('🔧 MyBookings: Booking ref:', booking.booking_ref);
                              
                              // Navigate to booking form with payment upload state
                              // This is a recovery flow - store the booking data in sessionStorage
                              const paymentData = createPaymentUploadData(booking);
                              sessionStorage.setItem('payment_recovery_data', JSON.stringify({
                                ...paymentData,
                                bookingRef: booking.booking_ref,
                                recoveryMode: true
                              }));
                              
                              // Navigate to home page and let it handle the recovery
                              navigate('/?payment_recovery=' + booking.id);
                            }}
                          >
                            <CreditCard className="w-4 h-4 mr-1" />
                            Upload Payment Slip
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyBookings;
