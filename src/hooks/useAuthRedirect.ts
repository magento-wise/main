
import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

export const useAuthRedirect = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const handleAuthRedirect = async () => {
      try {
        // Only handle error display on the auth page
        const error = searchParams.get('error');
        
        if (error) {
          console.log('🔄 Auth page displaying error:', error);
          return; // Let the Auth page handle error display
        }

        // Check for existing session and redirect if authenticated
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
      }
    };

    handleAuthRedirect();
  }, [navigate, searchParams]);
};
