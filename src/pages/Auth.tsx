
import { useState } from 'react';
import { useAuthRedirect } from '@/hooks/useAuthRedirect';
import AuthContainer from '@/components/auth/AuthContainer';
import AuthCard from '@/components/auth/AuthCard';
import EnhancedAuthForm from '@/components/auth/EnhancedAuthForm';
import ForgotPasswordForm from '@/components/auth/ForgotPasswordForm';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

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
          <EnhancedAuthForm
            isLogin={isLogin}
            onToggleMode={handleToggleMode}
            onForgotPassword={handleForgotPassword}
          />
        )}
        
        <div className="mt-6 text-center">
          <Link to="/auth-debug">
            <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white">
              🔍 Debug Authentication
            </Button>
          </Link>
        </div>
      </AuthCard>
    </AuthContainer>
  );
};

export default Auth;
