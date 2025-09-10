import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { useUserRole } from './useUserRole';

/**
 * Optimized authentication hook that combines auth and role checking
 * with performance optimizations and tab persistence for admin access
 */
export const useOptimizedAuth = () => {
  const { user, session, loading: authLoading, isAuthenticated, isTemporaryAuthIssue, lastAuthEvent, isTabVisible } = useAuth();
  const { userRole, isAdmin, isUser, loading: roleLoading } = useUserRole();
  const [isReady, setIsReady] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState<'auth' | 'role' | 'ready'>('auth');

  // Combined loading state - we're ready when both auth and role are complete
  const loading = authLoading || roleLoading;

  // Performance optimization: Mark as ready once we have definitive results
  useEffect(() => {
    if (authLoading) {
      setLoadingPhase('auth');
    } else if (roleLoading && user) {
      setLoadingPhase('role');
    } else {
      setLoadingPhase('ready');
      setIsReady(true);
    }

    if (!loading && user && userRole !== null) {
      setIsReady(true);
    } else if (!loading && !user) {
      setIsReady(true); // Ready to show login
    }
  }, [loading, authLoading, roleLoading, user, userRole]);

  // Enhanced logout with cache and tab state clearing
  const optimizedSignOut = useCallback(async () => {
    // Clear role cache immediately for responsive UI
    if (user) {
      localStorage.removeItem(`user_role_${user.id}`);
    }
    
    // Clear tab persistence data
    sessionStorage.removeItem('auth_was_authenticated');
    sessionStorage.removeItem('auth_last_route');
    sessionStorage.removeItem('admin_dashboard_state');
    
    // Reset ready state
    setIsReady(false);
    
    // Call original sign out (this will handle the actual auth logout)
    // Note: We don't import signOut from useAuth to avoid circular deps
    // The component should handle signOut separately if needed
  }, [user]);

  // Refresh role cache (useful for admin permission changes)
  const refreshRole = useCallback(() => {
    if (user) {
      localStorage.removeItem(`user_role_${user.id}`);
      
      // For admin users, try to preserve their current route
      if (isAdmin && window.location.pathname.startsWith('/admin')) {
        sessionStorage.setItem('admin_dashboard_state', JSON.stringify({
          route: window.location.pathname,
          timestamp: Date.now()
        }));
      }
      
      window.location.reload(); // Simple but effective refresh
    }
  }, [user, isAdmin]);

  // Helper to restore admin dashboard state
  const restoreAdminState = useCallback(() => {
    if (isAdmin && isAuthenticated) {
      const savedState = sessionStorage.getItem('admin_dashboard_state');
      if (savedState) {
        try {
          const { route, timestamp } = JSON.parse(savedState);
          // Only restore if saved within last 10 minutes
          if (Date.now() - timestamp < 10 * 60 * 1000) {
            if (route !== window.location.pathname && route.startsWith('/admin')) {
              window.history.replaceState(null, '', route);
            }
          }
          sessionStorage.removeItem('admin_dashboard_state');
        } catch (error) {
          console.warn('Failed to restore admin state:', error);
          sessionStorage.removeItem('admin_dashboard_state');
        }
      }
    }
  }, [isAdmin, isAuthenticated]);

  // Auto-restore admin state when ready
  useEffect(() => {
    if (isReady && isAdmin && isAuthenticated) {
      restoreAdminState();
    }
  }, [isReady, isAdmin, isAuthenticated, restoreAdminState]);

  return {
    // Authentication state
    user,
    session,
    isAuthenticated,
    
    // Role state  
    userRole,
    isAdmin,
    isUser,
    
    // Loading states
    loading,
    authLoading,
    roleLoading,
    isReady,
    loadingPhase,
    
    // Tab persistence helpers
    isTemporaryAuthIssue,
    lastAuthEvent,
    isTabVisible,
    
    // Utilities
    optimizedSignOut,
    refreshRole,
    restoreAdminState,
  };
};