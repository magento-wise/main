
import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';

const AuthCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        const code = searchParams.get('code');
        const error = searchParams.get('error');
        const errorDescription = searchParams.get('error_description');
        
        console.log('🔄 OAuth Callback: Processing', { 
          hasCode: !!code,
          hasError: !!error,
          url: window.location.href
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
              console.log('🔄 Step 1 Success: Session established', {
                userId: data.session.user.id,
                email: data.session.user.email,
                provider: data.session.user.app_metadata?.provider
              });

              // Clear URL parameters
              window.history.replaceState(null, '', window.location.pathname);

              // Wait for session to be fully established
              setTimeout(() => {
                console.log('🔄 Step 2: Redirecting to dashboard');
                navigate('/dashboard', { replace: true });
              }, 500);
              return;
            }
          } catch (codeExchangeError) {
            console.error('🔄 Code exchange exception:', codeExchangeError);
            navigate('/auth?error=' + encodeURIComponent('Failed to process login callback'));
            return;
          }
        }

        // If no code, check for existing session
        console.log('🔄 Checking for existing session...');
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          console.error('🔄 Session check error:', sessionError);
          navigate('/auth?error=' + encodeURIComponent('Session validation failed'));
          return;
        }
        
        if (session) {
          console.log('🔄 Existing session found, redirecting to dashboard');
          navigate('/dashboard', { replace: true });
        } else {
          console.log('🔄 No session found, redirecting to auth');
          navigate('/auth', { replace: true });
        }
        
      } catch (error) {
        console.error('🔄 Auth callback handler error:', error);
        navigate('/auth?error=' + encodeURIComponent('Authentication callback failed'));
      }
    };

    handleAuthCallback();
  }, [navigate, searchParams]);

  try {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-slate-800/50 border-slate-700">
          <CardHeader className="text-center">
            <CardTitle className="text-white">Processing Login...</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center space-y-4">
            <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
            <p className="text-gray-300 text-center">
              Please wait while we complete your authentication...
            </p>
          </CardContent>
        </Card>
      </div>
    );
  } catch (error) {
    console.error('🔄 AuthCallback render error:', error);
    throw error;
  }
};

export default AuthCallback;
