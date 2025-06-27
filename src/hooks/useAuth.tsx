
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

  const updateLastLogin = async (userId: string) => {
    try {
      console.log('Starting updateLastLogin for user:', userId);
      
      // Check if profiles table exists first by attempting a simple query
      const { data: profileCheck, error: checkError } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', userId)
        .limit(1);

      console.log('Profile check result:', { profileCheck, checkError });

      // If there's a table not found error, skip profile operations
      if (checkError && checkError.code === '42P01') {
        console.log('Profiles table does not exist, skipping profile operations');
        return;
      }

      if (checkError && checkError.code !== 'PGRST116') {
        console.error('Error checking profile:', checkError);
        return;
      }

      // Try to get existing profile
      const { data: existingProfile, error: profileError } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', userId)
        .maybeSingle();

      console.log('Existing profile check:', { existingProfile, profileError });

      if (!existingProfile && !profileError) {
        console.log('Creating new profile for user:', userId);
        const { error: insertError } = await supabase
          .from('profiles')
          .insert({
            id: userId,
            full_name: null,
            username: null,
            last_login: new Date().toISOString()
          });
        
        if (insertError) {
          console.error('Error creating profile:', insertError);
          return;
        }
        console.log('Profile created successfully');
      } else if (existingProfile) {
        console.log('Updating existing profile for user:', userId);
        const { error: updateError } = await supabase
          .from('profiles')
          .update({ last_login: new Date().toISOString() })
          .eq('id', userId);
          
        if (updateError) {
          console.error('Error updating last login:', updateError);
          return;
        }
        console.log('Profile updated successfully');
      }
        
      // Try to insert session record, but don't fail if table doesn't exist
      console.log('Attempting to insert session record');
      try {
        await supabase
          .from('user_sessions')
          .insert({
            user_id: userId,
            login_at: new Date().toISOString()
          });
        console.log('Session record inserted successfully');
      } catch (sessionError) {
        console.log('Session insert failed (table may not exist):', sessionError);
      }
    } catch (error) {
      console.error('Error in updateLastLogin:', error);
    }
  };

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
              // Update last login timestamp - but don't block on it
              updateLastLogin(session.user.id).finally(() => {
                console.log('updateLastLogin completed');
                setLoading(false);
                
                // Redirect to dashboard after successful login
                if (window.location.pathname === '/' || window.location.pathname === '/auth') {
                  console.log('Redirecting to dashboard...');
                  window.location.href = '/dashboard';
                }
              });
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
