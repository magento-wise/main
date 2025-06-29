
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Loader2, LogIn } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import GoogleSignInButton from './GoogleSignInButton';
import AppleSignInButton from './AppleSignInButton';

interface AuthFormProps {
  isLogin: boolean;
  onToggleMode: () => void;
  onForgotPassword: () => void;
}

// Cleanup auth state before new operations
const cleanupAuthState = () => {
  console.log('🧹 Cleaning up auth state before new operation...');
  
  Object.keys(localStorage).forEach((key) => {
    if (key.startsWith('supabase.auth.') || key.includes('sb-')) {
      localStorage.removeItem(key);
    }
  });
  
  if (typeof sessionStorage !== 'undefined') {
    Object.keys(sessionStorage).forEach((key) => {
      if (key.startsWith('supabase.auth.') || key.includes('sb-')) {
        sessionStorage.removeItem(key);
      }
    });
  }
};

const AuthForm = ({ isLogin, onToggleMode, onForgotPassword }: AuthFormProps) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    username: ''
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.email || !formData.password) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    console.log('📝 Starting sign up process...');

    try {
      // Clean up any existing auth state
      cleanupAuthState();
      
      // Attempt global sign out first
      try {
        await supabase.auth.signOut({ scope: 'global' });
        console.log('✅ Pre-signup cleanup completed');
      } catch (err) {
        console.warn('⚠️ Pre-signup cleanup warning:', err);
      }

      console.log('📧 Attempting sign up with email:', formData.email.trim());

      const { data, error } = await supabase.auth.signUp({
        email: formData.email.trim(),
        password: formData.password,
        options: {
          data: {
            full_name: formData.fullName.trim() || formData.email.split('@')[0],
            username: formData.username.trim() || formData.email.split('@')[0]
          }
        }
      });

      if (error) {
        console.error('❌ Sign up error details:', {
          message: error.message,
          status: error.status,
          code: error.code
        });
        throw error;
      }

      console.log('✅ Sign up response:', {
        user: data.user ? 'Present' : 'None',
        session: data.session ? 'Present' : 'None',
        emailConfirmed: data.user?.email_confirmed_at ? 'Yes' : 'No'
      });

      if (data.user && !data.user.email_confirmed_at) {
        toast({
          title: "Check your email",
          description: "We've sent you a confirmation link. Click it to complete your registration.",
        });
      } else if (data.user) {
        toast({
          title: "Account created successfully!",
          description: "Welcome! Redirecting you...",
        });
        
        setTimeout(() => {
          window.location.href = '/';
        }, 1500);
      }
    } catch (error: any) {
      console.error('💥 Sign up failed:', {
        error: error,
        message: error.message,
        status: error.status,
        code: error.code
      });
      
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
    
    if (!formData.email || !formData.password) {
      toast({
        title: "Missing information",
        description: "Please enter your email and password",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    console.log('🔐 Starting sign in process...');

    try {
      // Clean up any existing auth state
      cleanupAuthState();
      
      // Attempt global sign out first
      try {
        await supabase.auth.signOut({ scope: 'global' });
        console.log('✅ Pre-signin cleanup completed');
      } catch (err) {
        console.warn('⚠️ Pre-signin cleanup warning:', err);
      }

      console.log('📧 Attempting sign in with email:', formData.email.trim());

      const { data, error } = await supabase.auth.signInWithPassword({
        email: formData.email.trim(),
        password: formData.password,
      });

      if (error) {
        console.error('❌ Sign in error details:', {
          message: error.message,
          status: error.status,
          code: error.code
        });
        throw error;
      }

      if (data.user) {
        console.log('✅ Sign in successful:', {
          userId: data.user.id,
          email: data.user.email,
          emailConfirmed: data.user.email_confirmed_at ? 'Yes' : 'No'
        });
        
        toast({
          title: "Welcome back!",
          description: "Redirecting you...",
        });
        
        setTimeout(() => {
          window.location.href = '/';
        }, 1000);
      }
    } catch (error: any) {
      console.error('💥 Sign in failed:', {
        error: error,
        message: error.message,
        status: error.status,
        code: error.code
      });
      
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
          {loading ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            isLogin && <LogIn className="w-4 h-4 mr-2" />
          )}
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

export default AuthForm;
