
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
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');
        
        if (accessToken) {
          console.log('OAuth tokens detected, setting session...');
          // Let Supabase handle the OAuth callback
          const { data, error } = await supabase.auth.getSession();
          if (data.session) {
            console.log('OAuth login successful, redirecting...');
            // Clear the hash from URL
            window.history.replaceState(null, '', window.location.pathname);
            // Redirect to main app
            navigate('/', { replace: true });
            return;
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
