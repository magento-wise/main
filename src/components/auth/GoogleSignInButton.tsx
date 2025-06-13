
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Mail } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { cleanupAuthState } from '@/utils/authCleanup';

interface GoogleSignInButtonProps {
  disabled?: boolean;
}

const GoogleSignInButton = ({ disabled }: GoogleSignInButtonProps) => {
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    try {
      cleanupAuthState();
      
      // Force sign out first
      try {
        await supabase.auth.signOut({ scope: 'global' });
        // Wait a moment for cleanup
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (err) {
        console.log('Cleanup error (continuing):', err);
      }

      const redirectUrl = `${window.location.origin}/articles`;
      console.log('Google OAuth redirect URL:', redirectUrl);

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          }
        }
      });

      if (error) {
        console.error('Google OAuth error:', error);
        throw error;
      }
      
      console.log('Google OAuth initiated:', data);
      
    } catch (error: any) {
      console.error('Google sign in error:', error);
      toast({
        title: "Error signing in with Google",
        description: error.message || "Please check your Google OAuth configuration in Supabase",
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
        <Mail className="w-4 h-4 mr-2" />
      )}
      Continue with Google
    </Button>
  );
};

export default GoogleSignInButton;
