
import { useState, useEffect } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { AuthContext } from './AuthContext';
import { cleanupAuthState, performGlobalSignOut } from '@/utils/authCleanup';

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      try {
        console.log('🔐 AuthProvider: Starting auth initialization');
        
        // Set up auth state listener first
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          async (event, session) => {
            try {
              console.log('🔐 Auth state change event:', { 
                event, 
                userId: session?.user?.id,
                hasSession: !!session,
                provider: session?.user?.app_metadata?.provider
              });
              
              if (!mounted) {
                console.log('🔐 Component unmounted, ignoring auth event');
                return;
              }

              setSession(session);
              setUser(session?.user ?? null);
              
              // Handle different auth events
              if (event === 'SIGNED_OUT') {
                console.log('🔐 User signed out');
                setLoading(false);
                return;
              }
              
              if (event === 'TOKEN_REFRESHED') {
                console.log('🔐 Token refreshed successfully');
                setLoading(false);
                return;
              }

              if (event === 'SIGNED_IN' && session?.user) {
                console.log('🔐 User signed in successfully:', {
                  userId: session.user.id,
                  email: session.user.email,
                  provider: session.user.app_metadata?.provider
                });
                
                // Defer profile verification to prevent auth deadlock
                setTimeout(async () => {
                  try {
                    console.log('🔐 Verifying user profile for:', session.user.id);
                    
                    const { data: profile, error } = await supabase
                      .from('profiles')
                      .select('*')
                      .eq('id', session.user.id)
                      .maybeSingle();
                    
                    if (error) {
                      console.error('🔐 Profile verification error:', error);
                    } else if (!profile) {
                      console.log('🔐 No profile found, will be created by trigger');
                    } else {
                      console.log('🔐 Profile verified:', {
                        id: profile.id,
                        username: profile.username,
                        fullName: profile.full_name
                      });
                    }
                  } catch (profileError) {
                    console.error('🔐 Profile verification failed:', profileError);
                  }
                }, 100);
                
                setLoading(false);
                return;
              }

              // For any other event, set loading to false
              console.log('🔐 Setting loading to false for event:', event);
              setLoading(false);
            } catch (stateChangeError) {
              console.error('🔐 Error in auth state change handler:', stateChangeError);
              if (mounted) {
                setLoading(false);
              }
            }
          }
        );

        // Then check for existing session
        console.log('🔐 Checking for existing session...');
        const { data: { session: existingSession }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('🔐 Error getting session:', error);
          if (mounted) {
            setLoading(false);
          }
          return;
        }

        console.log('🔐 Existing session check:', {
          hasSession: !!existingSession,
          userId: existingSession?.user?.id
        });

        if (mounted) {
          setSession(existingSession);
          setUser(existingSession?.user ?? null);
          
          // If no session, we're done loading
          if (!existingSession) {
            console.log('🔐 No existing session, setting loading to false');
            setLoading(false);
          }
          // If there is a session, the auth state change handler will handle setting loading to false
        }

        return () => {
          subscription.unsubscribe();
        };
      } catch (error) {
        console.error('🔐 Auth initialization error:', error);
        if (mounted) {
          setLoading(false);
        }
      }
    };

    initializeAuth();

    return () => {
      console.log('🔐 Auth cleanup - setting mounted to false');
      mounted = false;
    };
  }, []);

  const signOut = async () => {
    try {
      setLoading(true);
      console.log('🔐 Starting sign out process...');
      
      // Clean up auth state first
      cleanupAuthState();
      
      // Attempt global sign out
      await performGlobalSignOut();
      
      // Clean local state
      setUser(null);
      setSession(null);
      
      console.log('🔐 Sign out complete, redirecting...');
      window.location.href = '/';
    } catch (error) {
      console.error('🔐 Sign out error:', error);
      // Clean up local state even if sign out fails
      setUser(null);
      setSession(null);
      window.location.href = '/';
    } finally {
      setLoading(false);
    }
  };

  console.log('🔐 AuthProvider State:', { 
    hasUser: !!user, 
    hasSession: !!session, 
    loading,
    userEmail: user?.email 
  });

  // Wrap children in try-catch to prevent crashes
  try {
    return (
      <AuthContext.Provider value={{ user, session, loading, signOut }}>
        {children}
      </AuthContext.Provider>
    );
  } catch (error) {
    console.error('🔐 AuthProvider render error:', error);
    throw error;
  }
};
