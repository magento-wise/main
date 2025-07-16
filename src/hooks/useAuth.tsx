
import { useState, useEffect, createContext, useContext } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      try {
        console.log('Initializing auth...');
        
        // Set up auth state listener first
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          async (event, session) => {
            console.log('Auth state change:', event, session?.user?.email || 'No user');
            
            if (!mounted) return;

            setSession(session);
            setUser(session?.user ?? null);
            
            // Handle different auth events
            if (event === 'SIGNED_OUT') {
              console.log('User signed out');
            }
            
            if (event === 'TOKEN_REFRESHED') {
              console.log('Token refreshed successfully');
            }

            if (event === 'SIGNED_IN') {
              console.log('User signed in successfully via OAuth:', session?.user?.email);
              // Force a small delay to ensure state is fully updated
              setTimeout(() => {
                if (mounted) {
                  setLoading(false);
                }
              }, 100);
            } else {
              // Set loading to false after processing auth state
              setLoading(false);
            }
          }
        );

        // Then check for existing session
        const { data: { session: existingSession }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Error getting session:', error);
          if (mounted) {
            setLoading(false);
          }
          return;
        }

        console.log('Existing session:', existingSession?.user?.id || 'none');

        if (mounted) {
          setSession(existingSession);
          setUser(existingSession?.user ?? null);
          setLoading(false);
        }

        return () => {
          subscription.unsubscribe();
        };
      } catch (error) {
        console.error('Auth initialization error:', error);
        if (mounted) {
          setLoading(false);
        }
      }
    };

    initializeAuth();

    return () => {
      mounted = false;
    };
  }, []);

  const signOut = async () => {
    try {
      setLoading(true);
      console.log('Signing out...');
      
      // Clean up auth state first
      try {
        await import('@/utils/authCleanup').then(({ cleanupAuthState }) => {
          cleanupAuthState();
        });
      } catch (cleanupError) {
        console.log('Cleanup warning:', cleanupError);
      }
      
      const { error } = await supabase.auth.signOut({ scope: 'global' });
      
      if (error) {
        console.error('Sign out error:', error);
      }
      
      // Clean local state
      setUser(null);
      setSession(null);
      
      console.log('Sign out complete, redirecting...');
      window.location.href = '/';
    } catch (error) {
      console.error('Sign out error:', error);
      // Clean up local state even if sign out fails
      setUser(null);
      setSession(null);
      window.location.href = '/';
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
