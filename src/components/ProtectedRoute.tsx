import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOptimizedAuth } from '@/hooks/useOptimizedAuth';
import { useAuth } from '@/hooks/useAuth';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const { isAuthenticated, loading, loadingPhase } = useOptimizedAuth();
  const { isTemporaryAuthIssue, lastAuthEvent, isTabVisible } = useAuth();
  const navigate = useNavigate();
  const [isReconnecting, setIsReconnecting] = useState(false);
  const graceTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    if (loading) return;

    if (!isAuthenticated) {
      // Check if this might be a temporary auth issue (tab switch, token refresh)
      if (isTemporaryAuthIssue()) {
        console.log('Detected temporary auth issue, applying grace period...');
        setIsReconnecting(true);
        
        // Clear any existing timeout
        if (graceTimeoutRef.current) {
          clearTimeout(graceTimeoutRef.current);
        }
        
        // Give a grace period for auth to stabilize
        graceTimeoutRef.current = setTimeout(() => {
          // Re-check auth state after grace period
          if (!isAuthenticated) {
            console.log('Auth not restored after grace period, redirecting...');
            setIsReconnecting(false);
            navigate('/auth');
          } else {
            setIsReconnecting(false);
          }
        }, 2000);
      } else {
        // Immediate redirect for genuine logout
        navigate('/auth');
      }
    } else {
      // Clear reconnecting state when authenticated
      setIsReconnecting(false);
      if (graceTimeoutRef.current) {
        clearTimeout(graceTimeoutRef.current);
      }
    }

    return () => {
      if (graceTimeoutRef.current) {
        clearTimeout(graceTimeoutRef.current);
      }
    };
  }, [isAuthenticated, loading, navigate, isTemporaryAuthIssue]);

  if (loading || isReconnecting) {
    const getLoadingMessage = () => {
      if (isReconnecting) {
        return 'Reconnecting...';
      }
      switch (loadingPhase) {
        case 'auth':
          return 'Verifying credentials...';
        case 'role':
          return 'Loading permissions...';
        default:
          return 'Loading...';
      }
    };

    const getSubMessage = () => {
      if (isReconnecting) {
        return 'Restoring your session...';
      }
      if (loadingPhase === 'role') {
        return 'Almost ready...';
      }
      return null;
    };

    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted">
        <div className="text-center space-y-4">
          <div className="relative">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary/30 border-t-primary mx-auto"></div>
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium">{getLoadingMessage()}</p>
            {getSubMessage() && (
              <p className="text-xs text-muted-foreground">{getSubMessage()}</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; // Will redirect to auth
  }

  return <>{children}</>;
};

export default ProtectedRoute;