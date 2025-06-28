
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { cleanupAuthState, performGlobalSignOut } from '@/utils/authCleanup';

interface GoogleSignInButtonProps {
  disabled?: boolean;
}

const GoogleSignInButton = ({ disabled }: GoogleSignInButtonProps) => {
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    try {
      console.log('🚀 STARTING GOOGLE OAUTH PROCESS');
      console.log('🧹 Step 1: Cleaning up existing auth state');
      
      // Clean up any existing auth state to prevent conflicts
      cleanupAuthState();
      await performGlobalSignOut();
      
      // Use dedicated callback route for OAuth
      const redirectUrl = `${window.location.origin}/auth/callback`;
      console.log('🔗 Step 2: Initiating Google OAuth', { 
        redirectUrl,
        currentUrl: window.location.href,
        timestamp: new Date().toISOString()
      });

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: 'offline',
            prompt: 'select_account',
          }
        }
      });

      if (error) {
        console.error('❌ Step 2: Google OAuth initiation failed');
        console.error('Google OAuth error details:', {
          message: error.message,
          name: error.name,
          status: error.status,
          code: error.code,
          stack: error.stack
        });
        throw error;
      }
      
      console.log('✅ Step 2: Google OAuth initiated successfully', data);
      
    } catch (error: any) {
      console.error('💥 GOOGLE SIGN IN FAILED');
      console.group('🔥 GOOGLE OAUTH ERROR DETAILS');
      console.error('Error object:', error);
      console.error('Error message:', error?.message);
      console.error('Error name:', error?.name);
      console.error('Error status:', error?.status);
      console.error('Error code:', error?.code);
      console.error('Error stack:', error?.stack);
      console.error('Full error JSON:', JSON.stringify(error, Object.getOwnPropertyNames(error), 2));
      console.groupEnd();
      
      let errorMessage = error.message || "Please check your Google OAuth configuration";
      
      if (error.message?.includes('Database error')) {
        errorMessage = "Authentication database error. Please try again or contact support.";
      } else if (error.message?.includes('Invalid redirect URL')) {
        errorMessage = "OAuth configuration error. Please check your redirect URLs in Supabase settings.";
      }
      
      toast({
        title: "Error signing in with Google",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <Button
      onClick={handleGoogleSignIn}
      variant="outline"
      className="w-full bg-white hover:bg-gray-50 text-gray-900 border-gray-300 font-semibold py-3"
      disabled={googleLoading || disabled}
    >
      {googleLoading ? (
        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
      ) : (
        <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
      )}
      Continue with Google
    </Button>
  );
};

export default GoogleSignInButton;
