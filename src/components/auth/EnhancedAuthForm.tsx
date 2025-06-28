
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { cleanupAuthState, performGlobalSignOut } from '@/utils/authCleanup';
import GoogleSignInButton from './GoogleSignInButton';
import AppleSignInButton from './AppleSignInButton';
import { useAuthDebugger } from '@/hooks/useAuthDebugger';

interface EnhancedAuthFormProps {
  isLogin: boolean;
  onToggleMode: () => void;
  onForgotPassword: () => void;
}

const EnhancedAuthForm = ({ isLogin, onToggleMode, onForgotPassword }: EnhancedAuthFormProps) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    username: ''
  });

  const { logInfo, logError, logWarn } = useAuthDebugger();

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    
    logInfo('Sign Up Process Started', { email: formData.email.trim() });
    
    if (!formData.email || !formData.password) {
      logWarn('Sign Up Validation Failed', { reason: 'Missing email or password' });
      toast({
        title: "Missing information",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      logInfo('Step 1: Cleaning up existing auth state', {});
      cleanupAuthState();
      await performGlobalSignOut();

      const redirectUrl = `${window.location.origin}/dashboard`;
      logInfo('Step 2: Initiating Supabase sign up', { 
        email: formData.email.trim(),
        redirectUrl,
        metadata: {
          full_name: formData.fullName.trim() || formData.email.split('@')[0],
          username: formData.username.trim() || formData.email.split('@')[0]
        }
      });

      const { data, error } = await supabase.auth.signUp({
        email: formData.email.trim(),
        password: formData.password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            full_name: formData.fullName.trim() || formData.email.split('@')[0],
            username: formData.username.trim() || formData.email.split('@')[0]
          }
        }
      });

      if (error) {
        logError('Step 2: Supabase sign up failed', { email: formData.email.trim() }, error);
        throw error;
      }

      logInfo('Step 2: Supabase sign up successful', { 
        userId: data.user?.id,
        emailConfirmed: data.user?.email_confirmed_at,
        needsConfirmation: !data.user?.email_confirmed_at
      });

      if (data.user && !data.user.email_confirmed_at) {
        logInfo('Step 3: Email confirmation required', { userId: data.user.id });
        toast({
          title: "Check your email",
          description: "We've sent you a confirmation link. Click it to complete your registration.",
        });
      } else if (data.user) {
        logInfo('Step 3: Sign up completed, redirecting', { userId: data.user.id });
        toast({
          title: "Account created successfully!",
          description: "Welcome! Redirecting you...",
        });
        
        setTimeout(() => {
          window.location.href = '/dashboard';
        }, 1500);
      }
    } catch (error: any) {
      logError('Sign up process failed', { email: formData.email.trim() }, error);
      
      let errorMessage = error.message;
      
      if (error.message?.includes('User already registered')) {
        errorMessage = 'An account with this email already exists. Try signing in instead.';
      } else if (error.message?.includes('Password should be at least')) {
        errorMessage = 'Password must be at least 6 characters long.';
      } else if (error.message?.includes('Invalid email')) {
        errorMessage = 'Please enter a valid email address.';
      } else if (error.message?.includes('Database error')) {
        errorMessage = 'Database error during signup. Please try again or contact support.';
      }
      
      toast({
        title: "Error creating account",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    
    logInfo('Sign In Process Started', { email: formData.email.trim() });
    
    if (!formData.email || !formData.password) {
      logWarn('Sign In Validation Failed', { reason: 'Missing email or password' });
      toast({
        title: "Missing information",
        description: "Please enter your email and password",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      logInfo('Step 1: Cleaning up existing auth state', {});
      cleanupAuthState();
      await performGlobalSignOut();

      logInfo('Step 2: Initiating Supabase sign in', { email: formData.email.trim() });

      const { data, error } = await supabase.auth.signInWithPassword({
        email: formData.email.trim(),
        password: formData.password,
      });

      if (error) {
        logError('Step 2: Supabase sign in failed', { email: formData.email.trim() }, error);
        throw error;
      }

      logInfo('Step 2: Supabase sign in successful', { 
        userId: data.user?.id,
        hasSession: !!data.session
      });

      if (data.user) {
        logInfo('Step 3: Checking user profile', { userId: data.user.id });
        
        // Check if profile exists
        try {
          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.user.id)
            .maybeSingle();

          if (profileError) {
            logError('Step 3: Profile lookup failed', { userId: data.user.id }, profileError);
          } else if (profile) {
            logInfo('Step 3: Profile found', { profile });
          } else {
            logWarn('Step 3: No profile found, will be created by trigger', { userId: data.user.id });
          }
        } catch (profileError) {
          logError('Step 3: Profile check exception', { userId: data.user.id }, profileError);
        }

        logInfo('Step 4: Sign in completed, redirecting', { userId: data.user.id });
        toast({
          title: "Welcome back!",
          description: "Redirecting you...",
        });
        
        setTimeout(() => {
          window.location.href = '/dashboard';
        }, 1000);
      }
    } catch (error: any) {
      logError('Sign in process failed', { email: formData.email.trim() }, error);
      
      let errorMessage = error.message;
      
      if (error.message?.includes('Invalid login credentials')) {
        errorMessage = 'Invalid email or password. Please check your credentials and try again.';
      } else if (error.message?.includes('Email not confirmed')) {
        errorMessage = 'Please check your email and click the confirmation link before signing in.';
      } else if (error.message?.includes('Too many requests')) {
        errorMessage = 'Too many login attempts. Please wait a moment and try again.';
      } else if (error.message?.includes('Database error')) {
        errorMessage = 'Database error during login. Please try again or contact support.';
      }
      
      toast({
        title: "Error signing in",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <GoogleSignInButton disabled={loading} />
        <AppleSignInButton disabled={loading} />
      </div>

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
            minLength={6}
          />
        </div>

        {isLogin && (
          <div className="text-right">
            <Button
              type="button"
              onClick={onForgotPassword}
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
          disabled={loading}
        >
          {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {isLogin ? 'Sign In' : 'Create Account'}
        </Button>
      </form>

      <Separator className="bg-white/20" />

      <div className="text-center">
        <div className="space-y-2">
          <p className="text-gray-400 text-sm">
            {isLogin ? "Don't have an account?" : "Already have an account?"}
          </p>
          <Button
            onClick={onToggleMode}
            variant="link"
            className="text-blue-400 hover:text-blue-300 p-0"
          >
            {isLogin ? 'Sign up here' : 'Sign in here'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default EnhancedAuthForm;
