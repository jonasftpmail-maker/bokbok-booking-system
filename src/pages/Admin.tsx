import { useState, useCallback, useEffect, lazy, Suspense, memo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Clock, ArrowLeft, LogOut, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { useAdminDashboardData, useCachedBookings, useCachedCourts, usePrefetchAdminTabs } from '@/hooks/useAdminPerformance';
import { useBackgroundPrefetch } from '@/hooks/useBackgroundPrefetch';
import MemoizedBookingsTable from '@/components/admin/MemoizedBookingsTable';
import ProgressiveLoadingWrapper from '@/components/admin/ProgressiveLoadingWrapper';
import { useQueryInvalidation } from '@/hooks/useOptimizedQueries';
import { useQueryClient } from '@tanstack/react-query';
import DashboardStats from '@/components/admin/DashboardStats';
import ActiveSessions from '@/components/admin/ActiveSessions';

// Lazy load heavy admin components
const BookingsTable = lazy(() => import('@/components/admin/BookingsTable'));
const CourtsTable = lazy(() => import('@/components/admin/CourtsTable'));
// Import EnhancedAvailabilityGrid directly to fix dynamic import issue
import AvailabilityGrid from '@/components/admin/EnhancedAvailabilityGrid';
const DiscountCodesTable = lazy(() => import('@/components/admin/DiscountCodesTable'));
const NotificationEmailsTable = lazy(() => import('@/components/admin/NotificationEmailsTable'));
const UserRolesTable = lazy(() => import('@/components/admin/UserRolesTable'));
const Analytics = lazy(() => import('@/components/admin/Analytics'));
const PaymentSlipTable = lazy(() => import('@/components/admin/PaymentSlipTable'));
const NotificationTestPanel = lazy(() => import('@/components/admin/NotificationTestPanel'));
const SystemSettingsTable = lazy(() => import('@/components/admin/SystemSettingsTable'));

const Admin = memo(() => {
  // All useState hooks first
  const [currentPage, setCurrentPage] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState(() => {
    // Restore last active tab from sessionStorage
    return sessionStorage.getItem('admin-active-tab') || 'bookings';
  });

  // All custom hooks next
  const { toast } = useToast();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  // Use ultra-fast parallel data fetching for initial load
  const { data: dashboardData, isLoading: dashboardLoading, error: dashboardError } = useAdminDashboardData();
  
  // Use cached queries for individual components (fallback and pagination)
  const { data: paginatedBookings = [] } = useCachedBookings(currentPage, 50);
  const { data: allCourts = [] } = useCachedCourts();
  
  // Background prefetch for tomorrow's data
  useBackgroundPrefetch(new Date());
  
  // Prefetch tab data in background for instant switching
  const { prefetchTabData } = usePrefetchAdminTabs();
  const { invalidateBookings, invalidateCourts } = useQueryInvalidation();
  
  // Extract data from dashboard or use fallbacks
  const stats = dashboardData?.stats || { totalBookings: 0, todayBookings: 0, totalRevenue: 0, todayRevenue: 0 };
  const upcomingBookings = dashboardData?.upcomingBookings || [];
  // Always use fresh paginated bookings for real-time updates instead of cached dashboard data
  const bookings = paginatedBookings;
  const courts = dashboardData?.courts || allCourts;

  
  // Prefetch background data when dashboard loads
  useEffect(() => {
    if (dashboardData && !dashboardLoading) {
      // Small delay to let initial render complete, then prefetch tab data
      const timer = setTimeout(prefetchTabData, 500);
      return () => clearTimeout(timer);
    }
  }, [dashboardData, dashboardLoading, prefetchTabData]);

  // Scroll position preservation
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        // Save scroll position when tab becomes hidden
        sessionStorage.setItem('admin-scroll-position', window.scrollY.toString());
      } else if (document.visibilityState === 'visible') {
        // Restore scroll position when tab becomes visible
        const savedScrollPosition = sessionStorage.getItem('admin-scroll-position');
        if (savedScrollPosition) {
          // Use requestAnimationFrame to ensure DOM is ready
          requestAnimationFrame(() => {
            window.scrollTo(0, parseInt(savedScrollPosition, 10));
          });
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    // Also restore scroll position on initial load
    const savedScrollPosition = sessionStorage.getItem('admin-scroll-position');
    if (savedScrollPosition) {
      requestAnimationFrame(() => {
        window.scrollTo(0, parseInt(savedScrollPosition, 10));
      });
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/');
      toast({
        title: "Logged out",
        description: "You have been successfully logged out.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to log out",
        variant: "destructive",
      });
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      invalidateBookings();
      invalidateCourts();
      // Also invalidate the main dashboard query
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-initial'] });
      queryClient.invalidateQueries({ queryKey: ['availability'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['system-settings'] });
      
      toast({
        title: "Dashboard Refreshed",
        description: "Latest booking information has been loaded.",
      });
    } catch (error) {
      toast({
        title: "Refresh Failed",
        description: "Unable to refresh data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setTimeout(() => setIsRefreshing(false), 1000);
    }
  };

  // Memoized callbacks for table updates
  const handleBookingsUpdate = useCallback(async () => {
    console.log('🔄 Admin handleBookingsUpdate called');
    await invalidateBookings();
    // Force immediate refetch of dashboard data to get fresh bookings
    await queryClient.refetchQueries({ queryKey: ['admin-dashboard-data'], type: 'active' });
  }, [invalidateBookings, queryClient]);

  const handleCourtsUpdate = useCallback(() => {
    invalidateCourts();
  }, [invalidateCourts]);

  // Handle errors with useEffect to prevent infinite loops
  useEffect(() => {
    if (dashboardError) {
      toast({
        title: "Error",
        description: "Failed to fetch dashboard data",
        variant: "destructive",
      });
    }
  }, [dashboardError, toast]);

  if (dashboardLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[200px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <div className="text-sm text-muted-foreground">Loading admin dashboard...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8">
      <div className="mb-4 sm:mb-8">
        <div className="flex flex-col space-y-3 sm:space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold truncate">Admin Dashboard</h1>
            <p className="text-muted-foreground text-xs sm:text-sm md:text-base mt-1">Manage your pickleball booking system</p>
            {user && (
              <p className="text-xs sm:text-sm text-green-600 mt-1 truncate">
                Welcome, {user.email}
              </p>
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 w-full sm:w-auto">
            <Link to="/" className="flex-1 sm:flex-none">
              <Button variant="outline" size="sm" className="w-full sm:w-auto">
                <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                <span className="hidden sm:inline">Back to Booking</span>
                <span className="sm:hidden">Back</span>
              </Button>
            </Link>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="flex-1 sm:flex-none"
            >
              <RefreshCw className={`w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
              <span className="sm:hidden">{isRefreshing ? '...' : 'Refresh'}</span>
            </Button>
            <Button variant="outline" size="sm" onClick={handleLogout} className="flex-1 sm:flex-none">
              <LogOut className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
              <span className="sm:inline">Logout</span>
            </Button>
          </div>
        </div>
      </div>

      <DashboardStats stats={stats} />

      {/* Active Sessions Section */}
      <div className="mt-4 sm:mt-6">
        <ActiveSessions />
      </div>

      {/* Upcoming Bookings Section */}
      <div className="mt-4 sm:mt-6">
        {upcomingBookings && upcomingBookings.length > 0 ? (
          <Card className="border-blue-200 bg-blue-50">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center text-blue-800">
                <Clock className="w-5 h-5 mr-2" />
                Next {upcomingBookings.length} Booking{upcomingBookings.length > 1 ? 's' : ''}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {upcomingBookings.map((booking, index) => {
                  const bgOpacity = 1 - (index * 0.08);
                  const priorityClass = index === 0 ? 'ring-2 ring-blue-300' : '';
                  
                  return (
                    <div 
                      key={booking.id} 
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg p-3 transition-all duration-200 ${priorityClass} ${index !== upcomingBookings.length - 1 ? 'border-b border-blue-200 pb-3' : ''}`}
                      style={{
                        backgroundColor: `hsl(214, 60%, ${95 + (index * 1.5)}%)`,
                        opacity: Math.max(bgOpacity, 0.85)
                      }}
                    >
                      <div className="flex-1">
                        <div className={`text-lg sm:text-xl font-bold ${index === 0 ? 'text-blue-900' : index === 1 ? 'text-blue-800' : 'text-blue-700'}`}>
                          {booking.display_time?.substring(0, 5)} — {booking.court_display} — {booking.profiles?.full_name || booking.profiles?.email || 'Name not available'}
                        </div>
                        <div className="text-sm mt-1">
                          <span className={`${index === 0 ? 'text-blue-700' : 'text-blue-600'}`}>
                            Booking #:
                          </span>{' '}
                          <span className="font-mono font-semibold">{booking.booking_ref || 'N/A'}</span>
                        </div>
                        <div className="text-sm mt-1">
                          <span className={`${index === 0 ? 'text-blue-700' : 'text-blue-600'}`}>
                            Status:
                          </span>{' '}
                          <Badge 
                            variant={booking.status === 'confirmed' ? 'default' : 'secondary'}
                            className={booking.status === 'confirmed' ? 'bg-green-600 hover:bg-green-700' : ''}
                          >
                            {booking.status}
                          </Badge>
                        </div>
                        {booking.special_notes && (
                          <div className="text-sm mt-1">
                            <span className={`${index === 0 ? 'text-blue-700' : 'text-blue-600'}`}>
                              Notes:
                            </span>{' '}
                            <span className="text-blue-800 italic">"{booking.special_notes}"</span>
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <div className={`text-xs ${index === 0 ? 'text-blue-600' : 'text-blue-500'}`}>
                          {new Date(booking.booking_date).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-gray-200 bg-gray-50">
            <CardContent className="py-4">
              <div className="flex items-center text-gray-600">
                <Clock className="w-5 h-5 mr-2" />
                <span className="text-sm">No upcoming bookings for today</span>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={(value) => {
        setActiveTab(value);
        sessionStorage.setItem('admin-active-tab', value);
      }} className="mt-4 sm:mt-8">
        <div className="w-full overflow-x-auto">
          <TabsList className="grid w-full min-w-max grid-cols-5 sm:grid-cols-9 gap-0.5 sm:gap-1 h-auto p-1">
            <TabsTrigger value="bookings" className="text-xs px-2 py-1.5 sm:px-3 sm:py-2">
              <span className="sm:hidden">Books</span>
              <span className="hidden sm:inline">Bookings</span>
            </TabsTrigger>
            <TabsTrigger value="payments" className="text-xs px-2 py-1.5 sm:px-3 sm:py-2">
              <span className="sm:hidden">Pay</span>
              <span className="hidden sm:inline">Payments</span>
            </TabsTrigger>
            <TabsTrigger value="courts" className="text-xs px-2 py-1.5 sm:px-3 sm:py-2">Courts</TabsTrigger>
            <TabsTrigger value="discounts" className="text-xs px-2 py-1.5 sm:px-3 sm:py-2">
              <span className="sm:hidden">Disc</span>
              <span className="hidden sm:inline">Discounts</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="text-xs px-2 py-1.5 sm:px-3 sm:py-2">
              <span className="sm:hidden">Notif</span>
              <span className="hidden sm:inline">Notifications</span>
            </TabsTrigger>
            <TabsTrigger value="users" className="text-xs px-2 py-1.5 sm:px-3 sm:py-2">
              <span className="sm:hidden">Users</span>
              <span className="hidden sm:inline">Users</span>
            </TabsTrigger>
            <TabsTrigger value="availability" className="text-xs px-2 py-1.5 sm:px-3 sm:py-2">
              <span className="sm:hidden">Sched</span>
              <span className="hidden sm:inline">Schedule</span>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="text-xs px-2 py-1.5 sm:px-3 sm:py-2">
              <span className="sm:hidden">Stats</span>
              <span className="hidden sm:inline">Analytics</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="text-xs px-2 py-1.5 sm:px-3 sm:py-2">
              <span className="sm:hidden">Settings</span>
              <span className="hidden sm:inline">Settings</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="bookings" className="mt-6">
          <ProgressiveLoadingWrapper 
            isLoading={!bookings.length && dashboardLoading}
            skeletonProps={{ rows: 8, columns: 6, hasActions: true, title: "Bookings" }}
          >
            <MemoizedBookingsTable bookings={bookings} onUpdate={handleBookingsUpdate} />
          </ProgressiveLoadingWrapper>
        </TabsContent>

        <TabsContent value="payments" className="mt-6">
          <ProgressiveLoadingWrapper 
            isLoading={false}
            skeletonProps={{ rows: 6, columns: 5, hasActions: true, title: "Payments" }}
          >
            <Suspense fallback={<div>Loading payments...</div>}>
              <PaymentSlipTable />
            </Suspense>
          </ProgressiveLoadingWrapper>
        </TabsContent>

        <TabsContent value="courts" className="mt-6">
          <ProgressiveLoadingWrapper 
            isLoading={!courts.length && dashboardLoading}
            skeletonProps={{ rows: 4, columns: 4, hasActions: true, title: "Courts" }}
          >
            <Suspense fallback={<div>Loading courts...</div>}>
              <CourtsTable courts={courts} onUpdate={handleCourtsUpdate} />
            </Suspense>
          </ProgressiveLoadingWrapper>
        </TabsContent>

        <TabsContent value="discounts" className="mt-6">
          <Suspense fallback={<TableSkeleton />}>
            <DiscountCodesTable />
          </Suspense>
        </TabsContent>

        <TabsContent value="notifications" className="mt-6">
          <div className="space-y-6">
            <Suspense fallback={<TableSkeleton />}>
              <NotificationTestPanel />
            </Suspense>
            <Card>
              <CardHeader>
                <CardTitle>Email Testing</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-sm text-gray-600">
                    Test email delivery to verify your notification system is working correctly.
                  </p>
                  <Button 
                    onClick={async () => {
                      try {
                        console.log('Starting test email function call...');
                        const { supabase } = await import('@/integrations/supabase/client');
                        const { data, error } = await supabase.functions.invoke('test-email-notification', {
                          headers: {
                            'Content-Type': 'application/json',
                          }
                        });
                        
                        console.log('Function response data:', JSON.stringify(data, null, 2));
                        
                        if (error) {
                          console.error('Supabase function error:', error);
                          throw error;
                        }
                        
                        if (data?.success) {
                          toast({
                            title: "Test emails sent!",
                            description: `Test emails sent to ${data.results?.length || 0} recipients. Check the edge function logs for details.`,
                          });
                        } else {
                          throw new Error(data?.error || 'Unknown error occurred');
                        }
                      } catch (error: any) {
                        console.error('Test email error:', error);
                        toast({
                          title: "Failed to send test email",
                          description: `Error: ${error.message || 'Unknown error'}. Check console and edge function logs.`,
                          variant: "destructive",
                        });
                      }
                    }}
                    className="w-full sm:w-auto"
                  >
                    Send Test Email to All Recipients
                  </Button>
                </div>
              </CardContent>
            </Card>
            <Suspense fallback={<TableSkeleton />}>
              <NotificationEmailsTable />
            </Suspense>
          </div>
        </TabsContent>

        <TabsContent value="users" className="mt-6">
          <Suspense fallback={<TableSkeleton />}>
            <UserRolesTable />
          </Suspense>
        </TabsContent>

        <TabsContent value="availability" className="mt-6">
          <Suspense fallback={<div className="h-96"><Skeleton className="h-full w-full" /></div>}>
            <AvailabilityGrid courts={courts} />
          </Suspense>
        </TabsContent>

        <TabsContent value="analytics" className="mt-6">
          <Suspense fallback={<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-64 w-full" />)}
          </div>}>
            <Analytics />
          </Suspense>
        </TabsContent>

        <TabsContent value="settings" className="mt-6">
          <Suspense fallback={<TableSkeleton />}>
            <SystemSettingsTable />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
});

// Reusable skeleton component for tables
const TableSkeleton = () => (
  <Card>
    <CardHeader>
      <Skeleton className="h-6 w-48" />
      <div className="flex gap-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-10 w-32" />
      </div>
    </CardHeader>
    <CardContent>
      <div className="space-y-3">
        {Array(8).fill(0).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    </CardContent>
  </Card>
);

Admin.displayName = 'Admin';

export default Admin;