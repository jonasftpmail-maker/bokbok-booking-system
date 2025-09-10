import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { User, Session } from '@supabase/supabase-js';

// Optimized auth hook specifically for first-time user performance
export const useFastAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(false); // Start with false for immediate UI responsiveness

  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      try {
        // Set up auth state listener for real-time updates
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          (event, session) => {
            if (!mounted) return;
            
            setSession(session);
            setUser(session?.user ?? null);
            setLoading(false);
          }
        );

        // Quick session check with aggressive timeout for new users
        const sessionCheck = async () => {
          try {
            const { data: { session } } = await supabase.auth.getSession();
            
            if (mounted) {
              setSession(session);
              setUser(session?.user ?? null);
              setLoading(false);
            }
          } catch (error) {
            console.warn('Session check failed, proceeding without auth:', error);
            if (mounted) {
              setSession(null);
              setUser(null);
              setLoading(false);
            }
          }
        };

        // Run session check with 800ms timeout for ultra-fast loading
        const timeoutId = setTimeout(() => {
          if (mounted && loading) {
            setLoading(false);
            setSession(null);
            setUser(null);
          }
        }, 800);

        sessionCheck().finally(() => {
          clearTimeout(timeoutId);
        });

        return () => subscription.unsubscribe();
      } catch (error) {
        console.error('Auth initialization failed:', error);
        if (mounted) {
          setSession(null);
          setUser(null);
          setLoading(false);
        }
      }
    };

    const cleanupPromise = initializeAuth();
    
    return () => {
      mounted = false;
      cleanupPromise.then(cleanup => cleanup?.());
    };
  }, []);

  const signOut = async () => {
    try {
      setUser(null);
      setSession(null);
      await supabase.auth.signOut({ scope: 'global' });
    } catch (error) {
      console.error('Error signing out:', error);
      throw error;
    }
  };

  return {
    user,
    session,
    loading,
    signOut,
    isAuthenticated: !!user
  };
};