
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { cleanupAuthState } from './utils/authStateCleanup';

const SignUpForm = () => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    username: ''
  });
  const navigate = useNavigate();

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
          description: "Welcome! Redirecting you to dashboard...",
        });
        
        // Redirect to dashboard instead of homepage
        setTimeout(() => {
          navigate('/dashboard', { replace: true });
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

  return (
    <form onSubmit={handleSignUp} className="space-y-4">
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

      <Button 
        type="submit" 
        className="w-full bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold py-3"
        disabled={loading}
      >
        {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
        Create Account
      </Button>
    </form>
  );
};

export default SignUpForm;
