
import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { cleanupAuthState } from '@/utils/authCleanup';

export const useAuthRedirect = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const code = searchParams.get('code');
    
    const initializeAuth = async () => {
      try {
        console.log('🔄 Auth Redirect: Starting initialization', { 
          hasCode: !!code,
          currentUrl: window.location.href,
          searchParams: Object.fromEntries(searchParams.entries())
        });

        // Check if we have an auth code from OAuth callback
        if (code) {
          console.log('🔄 OAuth callback detected with code:', code.substring(0, 10) + '...');
          console.log('🔄 Waiting for Supabase to process auth code...');
          
          // Wait a moment for Supabase to process the auth code
          setTimeout(async () => {
            try {
              console.log('🔄 Step 1: Getting session after OAuth callback');
              const { data: { session }, error } = await supabase.auth.getSession();
              
              if (error) {
                console.error('🔄 Step 1 Failed: Session error after OAuth:', error);
                return;
              }
              
              if (session) {
                console.log('🔄 Step 1 Success: OAuth session established', {
                  userId: session.user.id,
                  email: session.user.email,
                  provider: session.user.app_metadata?.provider
                });

                console.log('🔄 Step 2: Checking user profile');
                try {
                  const { data: profile, error: profileError } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', session.user.id)
                    .maybeSingle();

                  if (profileError) {
                    console.error('🔄 Step 2 Error: Profile lookup failed:', profileError);
                  } else if (profile) {
                    console.log('🔄 Step 2 Success: Profile found:', profile);
                  } else {
                    console.log('🔄 Step 2 Warning: No profile found, trigger should create one');
                  }
                } catch (profileCheckError) {
                  console.error('🔄 Step 2 Exception: Profile check failed:', profileCheckError);
                }

                console.log('🔄 Step 3: Redirecting to dashboard');
                // Clear the URL parameters
                window.history.replaceState(null, '', window.location.pathname);
                // Redirect to dashboard
                navigate('/dashboard', { replace: true });
                return;
              } else {
                console.warn('🔄 Step 1 Warning: No session found after OAuth callback');
              }
            } catch (sessionError) {
              console.error('🔄 Error checking session after OAuth:', sessionError);
            }
          }, 1000);
          return;
        }

        // Check if we're coming back from OAuth (Google login)
        console.log('🔄 Checking for OAuth tokens in URL hash');
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const accessToken = hashParams.get('access_token');
        
        if (accessToken) {
          console.log('🔄 OAuth tokens detected in hash');
          try {
            // Let Supabase handle the OAuth callback
            console.log('🔄 Getting session from OAuth tokens');
            const { data, error } = await supabase.auth.getSession();
            if (error) {
              console.error('🔄 OAuth session error:', error);
              return;
            }
            
            if (data.session) {
              console.log('🔄 OAuth login successful, redirecting to dashboard');
              // Clear the hash from URL
              window.history.replaceState(null, '', window.location.pathname);
              // Redirect to dashboard
              navigate('/dashboard', { replace: true });
              return;
            }
          } catch (oauthError) {
            console.error('🔄 OAuth handling error:', oauthError);
          }
        }

        // Check for existing session
        console.log('🔄 Checking for existing session');
        try {
          const { data: { session }, error } = await supabase.auth.getSession();
          if (error) {
            console.error('🔄 Error checking existing session:', error);
            return;
          }
          
          if (session) {
            console.log('🔄 User already logged in, redirecting to dashboard');
            navigate('/dashboard', { replace: true });
          } else {
            console.log('🔄 No existing session found');
          }
        } catch (sessionError) {
          console.error('🔄 Session check error:', sessionError);
        }
      } catch (error) {
        console.error('🔄 Error in auth redirect handler:', error);
        cleanupAuthState();
      }
    };

    initializeAuth();
  }, [navigate, searchParams]);
};
