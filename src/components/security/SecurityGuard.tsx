
import { ReactNode } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Navigate } from 'react-router-dom';

interface SecurityGuardProps {
  children: ReactNode;
  requireOwner?: boolean;
  redirectTo?: string;
}

const SecurityGuard = ({ children, requireOwner = false, redirectTo = "/auth" }: SecurityGuardProps) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to={redirectTo} replace />;
  }

  if (requireOwner && user.email !== 'yacov@ygl.co.il') {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

export default SecurityGuard;
