
import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { cleanupAuthState } from '@/utils/authCleanup';

export const useAuthRedirect = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        const code = searchParams.get('code');
        const error = searchParams.get('error');
        const errorDescription = searchParams.get('error_description');
        
        console.log('🔄 Auth Redirect: Starting callback handling', { 
          hasCode: !!code,
          hasError: !!error,
          currentUrl: window.location.href,
          searchParams: Object.fromEntries(searchParams.entries())
        });

        // Handle OAuth error
        if (error) {
          console.error('🔄 OAuth Error:', { error, errorDescription });
          navigate('/auth?error=' + encodeURIComponent(errorDescription || error));
          return;
        }

        // Handle OAuth callback with authorization code
        if (code) {
          console.log('🔄 Step 1: Processing OAuth authorization code...');
          
          try {
            // Exchange code for session
            const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
            
            if (exchangeError) {
              console.error('🔄 Step 1 Failed: Code exchange error:', exchangeError);
              navigate('/auth?error=' + encodeURIComponent(exchangeError.message));
              return;
            }

            if (data.session) {
              console.log('🔄 Step 1 Success: Session established via code exchange', {
                userId: data.session.user.id,
                email: data.session.user.email,
                provider: data.session.user.app_metadata?.provider
              });

              // Clear URL parameters
              window.history.replaceState(null, '', window.location.pathname);

              // Wait a moment for the session to be fully established
              setTimeout(() => {
                console.log('🔄 Step 2: Redirecting to dashboard');
                navigate('/dashboard', { replace: true });
              }, 100);
              return;
            }
          } catch (codeExchangeError) {
            console.error('🔄 Code exchange exception:', codeExchangeError);
            navigate('/auth?error=' + encodeURIComponent('Failed to process login callback'));
            return;
          }
        }

        // Handle direct OAuth tokens in URL hash (fallback)
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const accessToken = hashParams.get('access_token');
        
        if (accessToken) {
          console.log('🔄 Processing OAuth tokens from URL hash');
          
          // Wait for Supabase to process the tokens
          setTimeout(async () => {
            try {
              const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
              
              if (sessionError) {
                console.error('🔄 Hash token session error:', sessionError);
                return;
              }
              
              if (sessionData.session) {
                console.log('🔄 Hash token session established, redirecting');
                // Clear the hash from URL
                window.history.replaceState(null, '', window.location.pathname);
                navigate('/dashboard', { replace: true });
              }
            } catch (error) {
              console.error('🔄 Hash token processing error:', error);
            }
          }, 500);
          return;
        }

        // Check for existing session (normal page load)
        console.log('🔄 Checking for existing session...');
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          console.error('🔄 Session check error:', sessionError);
          return;
        }
        
        if (session) {
          console.log('🔄 Existing session found, redirecting to dashboard');
          navigate('/dashboard', { replace: true });
        } else {
          console.log('🔄 No existing session found');
        }
        
      } catch (error) {
        console.error('🔄 Auth redirect handler error:', error);
        cleanupAuthState();
      }
    };

    handleAuthCallback();
  }, [navigate, searchParams]);
};
