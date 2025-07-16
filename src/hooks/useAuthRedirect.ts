
import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { cleanupAuthState } from '@/utils/authCleanup';
import { toast } from '@/hooks/use-toast';

export const useAuthRedirect = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const mode = searchParams.get('mode');
    
    const initializeAuth = async () => {
      try {
        // Check for OAuth errors first
        const error = searchParams.get('error');
        const errorCode = searchParams.get('error_code');
        const errorDescription = searchParams.get('error_description');
        
        if (error) {
          console.error('OAuth error detected:', { error, errorCode, errorDescription });
          
          let errorMessage = 'Authentication failed. Please try again.';
          
          if (error === 'server_error' && errorCode === 'unexpected_failure') {
            if (errorDescription?.includes('Unable to exchange external code')) {
              errorMessage = 'Apple Sign-In configuration error. Please contact support or try email/password login.';
            }
          }
          
          toast({
            title: "Sign-in Error",
            description: errorMessage,
            variant: "destructive"
          });
          
          // Clean URL and redirect to auth page
          navigate('/auth', { replace: true });
          return;
        }
        
        // Check if we're coming back from OAuth (Google/Apple login)  
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const urlParams = new URLSearchParams(window.location.search);
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');
        const authCode = urlParams.get('code');
        
        if (accessToken || authCode) {
          console.log('OAuth callback detected, processing...', { accessToken: !!accessToken, authCode: !!authCode });
          try {
            // For auth code flow, explicitly handle the exchange
            if (authCode) {
              console.log('Processing auth code flow...');
              // Clear URL to prevent reprocessing
              window.history.replaceState(null, '', window.location.pathname);
              
              // Force refresh session to trigger auth code exchange
              await supabase.auth.refreshSession();
              
              // Wait for auth state to update
              await new Promise(resolve => setTimeout(resolve, 2000));
            }
            
            // Check for session after OAuth processing
            const { data, error } = await supabase.auth.getSession();
            console.log('Session check after OAuth:', data.session ? 'Session found' : 'No session');
            
            if (data.session) {
              console.log('OAuth login successful, user:', data.session.user.email);
              // Redirect to main app
              navigate('/', { replace: true });
              return;
            } else {
              console.log('No session found after OAuth, retrying...');
              // Retry once more
              await new Promise(resolve => setTimeout(resolve, 1000));
              const { data: retryData } = await supabase.auth.getSession();
              if (retryData.session) {
                console.log('OAuth session found on retry');
                navigate('/', { replace: true });
                return;
              }
            }
          } catch (error) {
            console.error('OAuth processing error:', error);
          }
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          console.log('User already logged in, redirecting to main app...');
          navigate('/', { replace: true });
        }
      } catch (error) {
        console.error('Error checking session:', error);
        cleanupAuthState();
      }
    };

    initializeAuth();
  }, [navigate, searchParams]);
};
