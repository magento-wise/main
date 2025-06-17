
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface AppleSignInButtonProps {
  disabled?: boolean;
}

const AppleSignInButton = ({ disabled }: AppleSignInButtonProps) => {
  const [appleLoading, setAppleLoading] = useState(false);

  const handleAppleSignIn = async () => {
    setAppleLoading(true);
    try {
      console.log('Starting Apple OAuth...');
      
      const redirectUrl = `${window.location.origin}/dashboard`;
      console.log('Apple OAuth redirect URL:', redirectUrl);

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'apple',
        options: {
          redirectTo: redirectUrl,
        }
      });

      if (error) {
        console.error('Apple OAuth error:', error);
        throw error;
      }
      
      console.log('Apple OAuth initiated successfully:', data);
      
    } catch (error: any) {
      console.error('Apple sign in error:', error);
      toast({
        title: "Error signing in with Apple",
        description: error.message || "Please check your Apple OAuth configuration",
        variant: "destructive"
      });
    } finally {
      setAppleLoading(false);
    }
  };

  return (
    <Button
      onClick={handleAppleSignIn}
      variant="outline"
      className="w-full bg-black hover:bg-gray-800 text-white border-gray-700 font-semibold py-3"
      disabled={appleLoading || disabled}
    >
      {appleLoading ? (
        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
      ) : (
        <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24" fill="currentColor">
          <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
        </svg>
      )}
      Continue with Apple
    </Button>
  );
};

export default AppleSignInButton;
