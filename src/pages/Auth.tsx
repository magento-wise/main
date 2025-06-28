
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AuthContainer from '@/components/auth/AuthContainer';
import AuthCard from '@/components/auth/AuthCard';
import EnhancedAuthForm from '@/components/auth/EnhancedAuthForm';
import ForgotPasswordForm from '@/components/auth/ForgotPasswordForm';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [searchParams] = useSearchParams();

  // Check for OAuth errors in URL
  const authError = searchParams.get('error');

  const getTitle = () => {
    if (isForgotPassword) return 'Reset Password';
    return isLogin ? 'Sign In' : 'Create Account';
  };

  const getDescription = () => {
    if (isForgotPassword) {
      return 'Enter your email to receive password reset instructions';
    }
    return isLogin 
      ? 'Sign in to your MagazineCraft account' 
      : 'Join MagazineCraft and start building authority';
  };

  const handleToggleMode = () => {
    setIsLogin(!isLogin);
    setIsForgotPassword(false);
  };

  const handleForgotPassword = () => {
    setIsForgotPassword(true);
  };

  const handleBackToSignIn = () => {
    setIsForgotPassword(false);
    setIsLogin(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 gap-8 max-w-2xl mx-auto">
          {/* Authentication Form */}
          <div className="flex items-center justify-center">
            <AuthContainer>
              {/* Display OAuth Error */}
              {authError && (
                <Alert variant="destructive" className="mb-6">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Authentication failed: {decodeURIComponent(authError)}
                  </AlertDescription>
                </Alert>
              )}

              <AuthCard title={getTitle()} description={getDescription()}>
                {isForgotPassword ? (
                  <ForgotPasswordForm onBackToSignIn={handleBackToSignIn} />
                ) : (
                  <EnhancedAuthForm
                    isLogin={isLogin}
                    onToggleMode={handleToggleMode}
                    onForgotPassword={handleForgotPassword}
                  />
                )}
                
                <div className="mt-6 text-center space-y-2">
                  <Link to="/">
                    <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white">
                      ← Back to Home
                    </Button>
                  </Link>
                </div>
              </AuthCard>
            </AuthContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
