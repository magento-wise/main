
import { useState } from 'react';
import { useAuthRedirect } from '@/hooks/useAuthRedirect';
import AuthContainer from '@/components/auth/AuthContainer';
import AuthCard from '@/components/auth/AuthCard';
import AuthForm from '@/components/auth/AuthForm';
import ForgotPasswordForm from '@/components/auth/ForgotPasswordForm';

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);

  useAuthRedirect();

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
    <AuthContainer>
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
