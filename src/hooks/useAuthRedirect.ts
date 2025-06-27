
import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { cleanupAuthState } from '@/utils/authCleanup';

export const useAuthRedirect = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const mode = searchParams.get('mode');
    const code = searchParams.get('code');
    
    const initializeAuth = async () => {
      try {
        // Check if we have an auth code from OAuth callback
        if (code) {
          console.log('OAuth callback detected with code, checking session...');
          // Wait a moment for Supabase to process the auth code
          setTimeout(async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (session) {
              console.log('OAuth login successful, redirecting to dashboard...');
              // Clear the URL parameters
              window.history.replaceState(null, '', window.location.pathname);
              // Redirect to dashboard
              navigate('/dashboard', { replace: true });
              return;
            }
          }, 1000);
          return;
        }

        // Check if we're coming back from OAuth (Google login)
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const accessToken = hashParams.get('access_token');
        
        if (accessToken) {
          console.log('OAuth tokens detected, setting session...');
          // Let Supabase handle the OAuth callback
          const { data, error } = await supabase.auth.getSession();
          if (data.session) {
            console.log('OAuth login successful, redirecting to dashboard...');
            // Clear the hash from URL
            window.history.replaceState(null, '', window.location.pathname);
            // Redirect to dashboard
            navigate('/dashboard', { replace: true });
            return;
          }
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          console.log('User already logged in, redirecting to dashboard...');
          navigate('/dashboard', { replace: true });
        }
      } catch (error) {
        console.error('Error checking session:', error);
        cleanupAuthState();
      }
    };

    initializeAuth();
  }, [navigate, searchParams]);
};
