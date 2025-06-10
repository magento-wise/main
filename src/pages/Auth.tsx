import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Loader2, ArrowLeft, Mail } from 'lucide-react';
import { cleanupAuthState } from '@/utils/authCleanup';

const Auth = () => {
  const [searchParams] = useSearchParams();
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    username: ''
  });
  const navigate = useNavigate();

  useEffect(() => {
    // Check URL parameters to determine initial mode
    const mode = searchParams.get('mode');
    if (mode === 'signup') {
      setIsLogin(false);
    }

    // Clean up any existing auth state when component mounts
    const initializeAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          console.log('User already logged in, redirecting...');
          await redirectBasedOnChannels(session.user.id);
        }
      } catch (error) {
        console.error('Error checking session:', error);
        cleanupAuthState();
      }
    };

    initializeAuth();
  }, [navigate, searchParams]);

  const redirectBasedOnChannels = async (userId: string) => {
    try {
      // Get customer data
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (customer) {
        // Check if customer has any YouTube channels
        const { data: channels } = await supabase
          .from('youtube_channels')
          .select('id')
          .eq('customer_id', customer.id)
          .limit(1);

        if (channels && channels.length > 0) {
          // User has at least one YouTube channel, redirect to articles
          navigate('/articles');
        } else {
          // No channels, redirect to customer dashboard
          navigate('/customer-dashboard');
        }
      } else {
        // No customer record, redirect to setup
        navigate('/setup');
      }
    } catch (error) {
      console.error('Error checking channels:', error);
      // Fallback to customer dashboard
      navigate('/customer-dashboard');
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    try {
      cleanupAuthState();
      
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/`
        }
      });

      if (error) throw error;
      
      // OAuth redirect will handle the rest
    } catch (error: any) {
      console.error('Google sign in error:', error);
      toast({
        title: "Error signing in with Google",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(formData.email, {
        redirectTo: `${window.location.origin}/auth?mode=reset`,
      });

      if (error) throw error;

      toast({
        title: "Password reset email sent!",
        description: "Check your email for password reset instructions.",
      });
      
      setIsForgotPassword(false);
      setIsLogin(true);
    } catch (error: any) {
      console.error('Password reset error:', error);
      toast({
        title: "Error sending reset email",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Clean up existing state before signing up
      cleanupAuthState();
      
      // Attempt to sign out any existing session
      try {
        await supabase.auth.signOut({ scope: 'global' });
      } catch (err) {
        // Continue even if this fails
      }

      const { data, error } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          emailRedirectTo: `${window.location.origin}/welcome`,
          data: {
            full_name: formData.fullName,
            username: formData.username
          }
        }
      });

      if (error) throw error;

      if (data.user) {
        toast({
          title: "Account created successfully!",
          description: "Welcome to AuthorityRank! Redirecting you to get started...",
        });
        
        // Redirect to welcome page for new signups
        window.location.href = '/welcome';
      }
    } catch (error: any) {
      console.error('Sign up error:', error);
      toast({
        title: "Error creating account",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Clean up existing state before signing in
      cleanupAuthState();
      
      // Attempt to sign out any existing session
      try {
        await supabase.auth.signOut({ scope: 'global' });
      } catch (err) {
        // Continue even if this fails
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      });

      if (error) throw error;

      if (data.user) {
        toast({
          title: "Welcome back!",
          description: "Redirecting you...",
        });
        
        // Check if user has YouTube channels and redirect accordingly
        await redirectBasedOnChannels(data.user.id);
      }
    } catch (error: any) {
      console.error('Sign in error:', error);
      toast({
        title: "Error signing in",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const renderForgotPasswordForm = () => (
    <form onSubmit={handleForgotPassword} className="space-y-4">
      <div>
        <Label htmlFor="email" className="text-white">Email</Label>
        <Input
          id="email"
          type="email"
          value={formData.email}
          onChange={(e) => handleInputChange('email', e.target.value)}
          className="bg-white/10 border-white/20 text-white placeholder-gray-400"
          placeholder="Enter your email"
          required
        />
      </div>

      <Button 
        type="submit" 
        className="w-full bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold py-3"
        disabled={loading}
      >
        {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
        Send Reset Email
      </Button>
    </form>
  );

  const renderAuthForm = () => (
    <div className="space-y-4">
      {/* Google Sign In Button */}
      <Button
        onClick={handleGoogleSignIn}
        variant="outline"
        className="w-full bg-white hover:bg-gray-50 text-gray-900 border-gray-300 font-semibold py-3"
        disabled={googleLoading || loading}
      >
        {googleLoading ? (
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
        ) : (
          <Mail className="w-4 h-4 mr-2" />
        )}
        Continue with Google
      </Button>

      <div className="relative">
        <Separator className="bg-white/20" />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="bg-slate-900 px-2 text-gray-400 text-sm">or</span>
        </div>
      </div>

      <form onSubmit={isLogin ? handleSignIn : handleSignUp} className="space-y-4">
        {!isLogin && (
          <>
            <div>
              <Label htmlFor="fullName" className="text-white">Full Name</Label>
              <Input
                id="fullName"
                value={formData.fullName}
                onChange={(e) => handleInputChange('fullName', e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                placeholder="Enter your full name"
                required
              />
            </div>
            <div>
              <Label htmlFor="username" className="text-white">Username</Label>
              <Input
                id="username"
                value={formData.username}
                onChange={(e) => handleInputChange('username', e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                placeholder="Choose a username"
                required
              />
            </div>
          </>
        )}
        
        <div>
          <Label htmlFor="email" className="text-white">Email</Label>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => handleInputChange('email', e.target.value)}
            className="bg-white/10 border-white/20 text-white placeholder-gray-400"
            placeholder="Enter your email"
            required
          />
        </div>
        
        <div>
          <Label htmlFor="password" className="text-white">Password</Label>
          <Input
            id="password"
            type="password"
            value={formData.password}
            onChange={(e) => handleInputChange('password', e.target.value)}
            className="bg-white/10 border-white/20 text-white placeholder-gray-400"
            placeholder="Enter your password"
            required
          />
        </div>

        {isLogin && (
          <div className="text-right">
            <Button
              type="button"
              onClick={() => setIsForgotPassword(true)}
              variant="link"
              className="text-blue-400 hover:text-blue-300 p-0 h-auto text-sm"
            >
              Forgot password?
            </Button>
          </div>
        )}

        <Button 
          type="submit" 
          className="w-full bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold py-3"
          disabled={loading || googleLoading}
        >
          {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {isLogin ? 'Sign In' : 'Create Account'}
        </Button>
      </form>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="mb-6">
          <Button
            onClick={() => navigate('/')}
            variant="ghost"
            className="text-white hover:bg-white/10 mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
        </div>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-white">
              {isForgotPassword ? 'Reset Password' : (isLogin ? 'Sign In' : 'Create Account')}
            </CardTitle>
            <CardDescription className="text-gray-300">
              {isForgotPassword 
                ? 'Enter your email to receive password reset instructions'
                : (isLogin 
                  ? 'Sign in to your MagazineCraft account' 
                  : 'Join MagazineCraft and start building authority'
                )
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isForgotPassword ? renderForgotPasswordForm() : renderAuthForm()}

            <Separator className="bg-white/20" />

            <div className="text-center">
              {isForgotPassword ? (
                <div className="space-y-2">
                  <p className="text-gray-400 text-sm">Remember your password?</p>
                  <Button
                    onClick={() => setIsForgotPassword(false)}
                    variant="link"
                    className="text-blue-400 hover:text-blue-300 p-0"
                  >
                    Back to sign in
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-gray-400 text-sm">
                    {isLogin ? "Don't have an account?" : "Already have an account?"}
                  </p>
                  <Button
                    onClick={() => setIsLogin(!isLogin)}
                    variant="link"
                    className="text-blue-400 hover:text-blue-300 p-0"
                  >
                    {isLogin ? 'Sign up here' : 'Sign in here'}
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Auth;
