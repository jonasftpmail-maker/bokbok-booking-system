import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useUserRole';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ShieldX, LogIn, Loader2, Clock, Upload } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface AdminProtectedRouteProps {
  children: React.ReactNode;
}

const AdminProtectedRoute = ({ children }: AdminProtectedRouteProps) => {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, userRole, loading: roleLoading, timeoutOccurred, refreshRole } = useUserRole(true);
  const navigate = useNavigate();
  const [showFallback, setShowFallback] = useState(false);


  // Check for pending bookings for fallback navigation
  const { data: pendingBookings } = useQuery({
    queryKey: ['user-pending-bookings', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from('bookings')
        .select('id, booking_ref, status, payment_slip_url')
        .eq('user_id', user.id)
        .eq('status', 'pending')
        .is('payment_slip_url', null)
        .order('created_at', { ascending: false })
        .limit(3);

      if (error) {
        console.error('Error fetching pending bookings:', error);
        return [];
      }
      return data || [];
    },
    enabled: !!user?.id && !isAdmin && !authLoading && !roleLoading,
  });

  // Show fallback button after 4 seconds of loading (optimized from 8s)
  useEffect(() => {
    if (authLoading || roleLoading) {
      const timer = setTimeout(() => {
        setShowFallback(true);
      }, 4000);

      return () => clearTimeout(timer);
    } else {
      setShowFallback(false);
    }
  }, [authLoading, roleLoading]);

  // Show loading while checking authentication and roles
  if (authLoading || roleLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted">
        <Card className="w-full max-w-md border-border/50 shadow-lg">
          <CardContent className="p-8 text-center">
            <div className="relative mb-6">
              <Loader2 className="w-10 h-10 animate-spin mx-auto text-primary" />
              <div className="absolute inset-0 animate-pulse">
                <div className="w-10 h-10 rounded-full border-2 border-primary/20 mx-auto"></div>
              </div>
            </div>
            <p className="text-foreground font-medium mb-3">Loading Admin Dashboard</p>
            <p className="text-sm text-muted-foreground mb-4">
              {roleLoading ? 'Verifying admin permissions...' : 'Authenticating user...'}
            </p>
            {timeoutOccurred && (
              <p className="text-xs text-orange-600 mb-2">Role verification taking longer than expected...</p>
            )}
            <div className="w-full bg-muted rounded-full h-1.5 mb-4 overflow-hidden">
              <div className="h-full bg-primary rounded-full animate-pulse transition-all duration-500" 
                   style={{ width: authLoading ? '30%' : roleLoading ? '70%' : '100%' }}>
              </div>
            </div>
            
            {showFallback && (
              <div className="space-y-3 border-t border-border pt-4">
                <div className="flex items-center justify-center gap-2 text-muted-foreground">
                  <Clock className="w-4 h-4" />
                  <span className="text-sm">Taking longer than expected...</span>
                </div>
                <div className="space-y-2">
                  <Button 
                    onClick={refreshRole}
                    variant="default" 
                    size="sm"
                    className="w-full"
                  >
                    Refresh Access Check
                  </Button>
                  <Button 
                    onClick={() => navigate('/')} 
                    variant="outline" 
                    size="sm"
                    className="w-full"
                  >
                    Continue as User
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <LogIn className="w-12 h-12 mx-auto mb-4 text-blue-600" />
            <h2 className="text-xl font-semibold mb-2">Authentication Required</h2>
            <p className="text-gray-600 mb-4">You need to be logged in to access the admin panel.</p>
            <Button onClick={() => navigate('/auth')} className="w-full">
              Go to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Only show access denied if we have definitively determined the user is NOT an admin
  // AND we're not in a loading state
  if (!authLoading && !roleLoading && !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <ShieldX className="w-12 h-12 mx-auto mb-4 text-red-600" />
            <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
            <p className="text-gray-600 mb-4">
              You don't have admin privileges. Contact an administrator to request access.
            </p>
            
            {/* 🔧 PAYMENT RECOVERY: Show pending bookings that need payment upload */}
            {pendingBookings && pendingBookings.length > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <Upload className="w-4 h-4 text-blue-600" />
                  <span className="text-sm font-medium text-blue-800">
                    Pending Payment Upload
                  </span>
                </div>
                <p className="text-xs text-blue-700 mb-3">
                  You have {pendingBookings.length} booking{pendingBookings.length > 1 ? 's' : ''} waiting for payment slip upload.
                </p>
                <Button 
                  onClick={() => navigate('/my-bookings')} 
                  variant="outline" 
                  size="sm"
                  className="w-full text-blue-700 border-blue-300 hover:bg-blue-100"
                >
                  Continue Payment Upload
                </Button>
              </div>
            )}
            
            <div className="space-y-2">
              <Button onClick={() => navigate('/')} variant="outline" className="w-full">
                Back to Home
              </Button>
              <Button 
                onClick={refreshRole}
                variant="ghost" 
                size="sm" 
                className="w-full text-xs"
              >
                Refresh Access Check
              </Button>
            </div>
            <p className="text-xs text-gray-400 mt-2">
              Current role: {userRole || 'none'} | User: {user?.email}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
};

export default AdminProtectedRoute;