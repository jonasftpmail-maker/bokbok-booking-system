import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { User, Session } from '@supabase/supabase-js';

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const tabVisibilityRef = useRef(false);
  const lastAuthEventRef = useRef<string | null>(null);

  useEffect(() => {
    let mounted = true;
    let initialized = false;
    
    // Track tab visibility to prevent auth issues during tab switches
    const handleVisibilityChange = () => {
      tabVisibilityRef.current = document.visibilityState === 'visible';
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    tabVisibilityRef.current = document.visibilityState === 'visible';

    // Store initial auth state for tab persistence
    const storeAuthState = (session: Session | null) => {
      if (session) {
        sessionStorage.setItem('auth_was_authenticated', 'true');
        sessionStorage.setItem('auth_last_route', window.location.pathname);
      } else {
        sessionStorage.removeItem('auth_was_authenticated');
        sessionStorage.removeItem('auth_last_route');
      }
    };
    
    // Fast initial auth check with timeout
    const initSession = async () => {
      try {
        // Add timeout to prevent hanging on slow connections
        const sessionPromise = supabase.auth.getSession();
        const timeoutPromise = new Promise((resolve) => 
          setTimeout(() => resolve({ data: { session: null } }), 5000)
        );
        
        const { data: { session } } = await Promise.race([sessionPromise, timeoutPromise]) as any;
        
        if (mounted) {
          setSession(session);
          setUser(session?.user ?? null);
          setLoading(false);
          initialized = true;
          storeAuthState(session);
        }
      } catch (error) {
        console.warn('Session fetch error:', error);
        if (mounted) {
          setSession(null);
          setUser(null);
          setLoading(false);
          initialized = true;
          storeAuthState(null);
        }
      }
    };

    // Set up auth state listener with debouncing
    let updateTimeout: NodeJS.Timeout;
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!mounted) return;
        
        // Store the last auth event for analysis
        lastAuthEventRef.current = event;
        
        // Enhanced debounce time for tab stability
        const debounceTime = event === 'TOKEN_REFRESHED' ? 200 : 50;
        
        // Debounce rapid auth state changes to prevent performance issues
        clearTimeout(updateTimeout);
        updateTimeout = setTimeout(() => {
          // Skip redundant INITIAL_SESSION events after initialization
          if (event === 'INITIAL_SESSION' && initialized) return;
          
          console.log('Auth state change:', event, session ? 'logged in' : 'logged out');
          
          setSession(session);
          setUser(session?.user ?? null);
          setLoading(false);
          initialized = true;
          storeAuthState(session);
        }, debounceTime);
      }
    );

    // Fast initial session fetch
    initSession();

    return () => {
      mounted = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearTimeout(updateTimeout);
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    try {
      // Clear auth state persistence
      sessionStorage.removeItem('auth_was_authenticated');
      sessionStorage.removeItem('auth_last_route');
      
      // Clear local state first for immediate UI feedback
      setUser(null);
      setSession(null);
      
      // Clear the session from Supabase
      await supabase.auth.signOut({ scope: 'global' });
      
    } catch (error) {
      console.error('Error signing out:', error);
      throw error;
    }
  };

  // Helper to check if auth issue might be temporary (tab switch, token refresh)
  const isTemporaryAuthIssue = () => {
    const wasAuthenticated = sessionStorage.getItem('auth_was_authenticated') === 'true';
    const isTokenRefresh = lastAuthEventRef.current === 'TOKEN_REFRESHED';
    const justBecameVisible = tabVisibilityRef.current && document.visibilityState === 'visible';
    
    return wasAuthenticated && (isTokenRefresh || justBecameVisible);
  };

  return {
    user,
    session,
    loading,
    signOut,
    isAuthenticated: !!user,
    isTemporaryAuthIssue,
    lastAuthEvent: lastAuthEventRef.current,
    isTabVisible: tabVisibilityRef.current,
  };
};