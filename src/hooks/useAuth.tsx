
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
        console.log('=== Starting auth initialization ===');
        
        // Set up auth state listener first
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          async (event, session) => {
            console.log('=== Auth state change event ===', { event, userId: session?.user?.id });
            
            if (!mounted) {
              console.log('Component unmounted, ignoring auth event');
              return;
            }

            setSession(session);
            setUser(session?.user ?? null);
            
            // Handle different auth events
            if (event === 'SIGNED_OUT') {
              console.log('User signed out');
              setLoading(false);
              return;
            }
            
            if (event === 'TOKEN_REFRESHED') {
              console.log('Token refreshed successfully');
              setLoading(false);
              return;
            }

            if (event === 'SIGNED_IN' && session?.user) {
              console.log('User signed in successfully:', session.user.email);
              setLoading(false);
              
              // Redirect to dashboard after successful login
              if (window.location.pathname === '/' || window.location.pathname === '/auth') {
                console.log('Redirecting to dashboard...');
                window.location.href = '/dashboard';
              }
              return;
            }

            // For any other event, set loading to false
            console.log('Setting loading to false for event:', event);
            setLoading(false);
          }
        );

        // Then check for existing session
        console.log('Checking for existing session...');
        const { data: { session: existingSession }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Error getting session:', error);
          if (mounted) {
            setLoading(false);
          }
          return;
        }

        console.log('Existing session check:', existingSession?.user?.id || 'none');

        if (mounted) {
          setSession(existingSession);
          setUser(existingSession?.user ?? null);
          
          // If no session, we're done loading
          if (!existingSession) {
            console.log('No existing session, setting loading to false');
            setLoading(false);
          }
          // If there is a session, the auth state change handler will handle setting loading to false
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
      console.log('Auth cleanup - setting mounted to false');
      mounted = false;
    };
  }, []);

  const signOut = async () => {
    try {
      setLoading(true);
      console.log('Signing out...');
      
      const { error } = await supabase.auth.signOut();
      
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

  console.log('=== Auth Provider State ===', { 
    hasUser: !!user, 
    hasSession: !!session, 
    loading,
    userEmail: user?.email 
  });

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
