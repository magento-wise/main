
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AuthContainer from '@/components/auth/AuthContainer';
import AuthCard from '@/components/auth/AuthCard';
import AuthForm from '@/components/auth/AuthForm';
import ForgotPasswordForm from '@/components/auth/ForgotPasswordForm';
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
      ? 'Sign in to your account' 
      : 'Create your new account';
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
          <AuthForm
            isLogin={isLogin}
            onToggleMode={handleToggleMode}
            onForgotPassword={handleForgotPassword}
          />
        )}
      </AuthCard>
    </AuthContainer>
  );
};

export default Auth;
