import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

type UserRole = 'admin' | 'user' | null;

export const useUserRole = (adminRouteCheck = false) => {
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [loading, setLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);
  const [timeoutOccurred, setTimeoutOccurred] = useState(false);
  const { user } = useAuth();
  const timeoutRef = useRef<NodeJS.Timeout>();

  // Cache key and expiry for localStorage
  const getCacheKey = (userId: string) => `user_role_${userId}`;
  const CACHE_EXPIRY_MS = 15 * 60 * 1000; // 15 minutes - extended for better performance

  // Get cached role if valid (bypass cache for admin route checks)
  const getCachedRole = (userId: string): UserRole | null => {
    if (adminRouteCheck) {
      console.log('[UserRole] Bypassing cache for admin route check');
      return null;
    }
    
    try {
      const cached = localStorage.getItem(getCacheKey(userId));
      if (cached) {
        const { role, timestamp, isTimeoutFallback } = JSON.parse(cached);
        // Never use cached timeout fallbacks
        if (isTimeoutFallback) {
          console.log('[UserRole] Removing cached timeout fallback');
          localStorage.removeItem(getCacheKey(userId));
          return null;
        }
        if (Date.now() - timestamp < CACHE_EXPIRY_MS) {
          console.log('[UserRole] Using cached role:', role);
          return role;
        }
        // Expired cache
        localStorage.removeItem(getCacheKey(userId));
      }
    } catch (error) {
      console.warn('[UserRole] Error reading cache:', error);
    }
    return null;
  };

  // Cache role in localStorage (never cache timeout fallbacks)
  const setCachedRole = (userId: string, role: UserRole, isTimeoutFallback = false) => {
    if (isTimeoutFallback) {
      console.log('[UserRole] Skipping cache for timeout fallback');
      return;
    }
    
    try {
      localStorage.setItem(getCacheKey(userId), JSON.stringify({
        role,
        timestamp: Date.now(),
        isTimeoutFallback: false
      }));
      console.log('[UserRole] Cached role:', role);
    } catch (error) {
      console.warn('[UserRole] Error caching role:', error);
    }
  };

  useEffect(() => {
    // Clear any existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    if (!user) {
      console.log('[UserRole] No user found, setting role to null');
      setUserRole(null);
      setLoading(false);
      setRetryCount(0);
      return;
    }

    // Check cache first for faster loading
    const cachedRole = getCachedRole(user.id);
    if (cachedRole) {
      setUserRole(cachedRole);
      setLoading(false);
      return;
    }

    console.log(`[UserRole] Starting role fetch for user: ${user.id} (adminCheck: ${adminRouteCheck})`);
    setLoading(true);
    setTimeoutOccurred(false);
    
    // Admin-specific timeout: 5s for admin routes, 2.5s for regular
    const timeoutMs = adminRouteCheck ? 5000 : 2500;
    timeoutRef.current = setTimeout(() => {
      console.warn(`[UserRole] Role fetch timeout after ${timeoutMs}ms, attempting retry before fallback`);
      setTimeoutOccurred(true);
      
      // Try one more fetch on timeout before giving up
      fetchUserRole(2, true);
    }, timeoutMs);
    
    const fetchUserRole = async (attempt = 1, isTimeoutRetry = false) => {
      const startTime = Date.now();
      
      try {
        console.log(`[UserRole] Fetching user role (attempt ${attempt}/${3}) at ${new Date().toISOString()}${isTimeoutRetry ? ' [TIMEOUT RETRY]' : ''}`);
        
        // Add a small delay for first attempt to ensure DB is ready
        if (attempt === 1) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        const { data, error } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id)
          .single();

        const fetchTime = Date.now() - startTime;
        
        if (error && error.code !== 'PGRST116') { // Ignore "no rows" error
          console.error(`[UserRole] Error fetching user role (${fetchTime}ms):`, error);
          
          // Retry logic for transient errors (up to 3 attempts total)
          if (attempt < 3 && (error.message?.includes('network') || error.code === 'PGRST301')) {
            const retryDelay = Math.min(500 * Math.pow(2, attempt - 1), 1000);
            console.log(`[UserRole] Retrying role fetch in ${retryDelay}ms...`);
            setTimeout(() => fetchUserRole(attempt + 1), retryDelay);
            setRetryCount(attempt);
            return;
          }
          
        console.warn(`[UserRole] Defaulting to user role after ${attempt} attempts`);
        const fallbackRole: UserRole = 'user';
        setUserRole(fallbackRole);
        // NEVER cache timeout/error fallbacks
        } else {
          const role = data?.role || 'user';
          console.log(`[UserRole] Role fetched successfully (${fetchTime}ms):`, role);
          setUserRole(role);
          setCachedRole(user.id, role); // Cache the fetched role
          setRetryCount(0);
        }
        
        // Clear timeout and set loading to false on success or final failure
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }
        setLoading(false);
        
      } catch (error) {
        const fetchTime = Date.now() - startTime;
        console.error(`[UserRole] Unexpected error fetching user role (${fetchTime}ms):`, error);
        
        // Retry for unexpected errors (up to 3 attempts total)
        if (attempt < 3) {
          const retryDelay = Math.min(500 * Math.pow(2, attempt - 1), 1000);
          console.log(`[UserRole] Retrying after unexpected error in ${retryDelay}ms...`);
          setTimeout(() => fetchUserRole(attempt + 1), retryDelay);
          setRetryCount(attempt);
          return;
        }
        
        console.warn(`[UserRole] Defaulting to user role after ${attempt} attempts due to unexpected error`);
        const fallbackRole: UserRole = 'user';
        setUserRole(fallbackRole);
        // NEVER cache timeout/error fallbacks
        
        // Clear timeout and set loading to false on final failure
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }
        setLoading(false);
      }
    };

    fetchUserRole();

    // Cleanup timeout on unmount
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [user]); // Removed retryCount from dependencies to prevent infinite loops

  const isAdmin = userRole === 'admin';
  const isUser = userRole === 'user';

  // Manual role refresh function
  const refreshRole = () => {
    if (user) {
      console.log('[UserRole] Manual role refresh triggered');
      localStorage.removeItem(getCacheKey(user.id));
      setRetryCount(0);
      setTimeoutOccurred(false);
      // Trigger re-fetch by updating a dependency
      window.location.reload();
    }
  };

  return {
    userRole,
    isAdmin,
    isUser,
    loading,
    retryCount,
    timeoutOccurred,
    refreshRole
  };
};