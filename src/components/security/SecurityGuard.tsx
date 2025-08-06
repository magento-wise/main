
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { logAuditAction } from '@/utils/securityUtils';

interface SecurityGuardProps {
  children: React.ReactNode;
  requireOwner?: boolean;
  requireCustomer?: boolean;
  redirectTo?: string;
}

const SecurityGuard = ({ 
  children, 
  requireOwner = false, 
  requireCustomer = false,
  redirectTo = '/'
}: SecurityGuardProps) => {
  const { user, loading } = useAuth();

  // Check owner status
  const { data: ownerConfig, isLoading: ownerLoading, error: ownerError } = useQuery({
    queryKey: ['ownerConfig', user?.id],
    queryFn: async () => {
      if (!user) return null;
      console.log('🔍 SecurityGuard: Checking owner status for user:', user.id, user.email);
      
      const { data, error } = await supabase
        .from('owner_config')
        .select('*')
        .eq('owner_user_id', user.id)
        .single();
      
      if (error) {
        console.log('❌ SecurityGuard: Owner check error:', error);
        if (error.code === 'PGRST116') {
          // No rows found
          console.log('❌ SecurityGuard: No owner config found for user:', user.id);
          return null;
        }
        throw error;
      }
      
      console.log('✅ SecurityGuard: Owner config found:', data);
      return data;
    },
    enabled: !!user && requireOwner,
    retry: 1
  });

  // Check customer status
  const { data: customerData, isLoading: customerLoading } = useQuery({
    queryKey: ['customer', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user && requireCustomer
  });

  // Log access attempts for audit purposes
  useEffect(() => {
    if (user && (requireOwner || requireCustomer)) {
      logAuditAction(
        `ACCESS_ATTEMPT_${requireOwner ? 'OWNER' : 'CUSTOMER'}_ROUTE`,
        undefined,
        user.id,
        undefined,
        { 
          timestamp: new Date().toISOString(),
          userAgent: navigator.userAgent,
          url: window.location.href
        }
      );
    }
  }, [user, requireOwner, requireCustomer]);

  // Show loading while checking authentication
  if (loading || (requireOwner && ownerLoading) || (requireCustomer && customerLoading)) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white">Verifying access...</div>
      </div>
    );
  }

  // Redirect if not authenticated
  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // Check owner access
  if (requireOwner && !ownerConfig) {
    console.log('❌ SecurityGuard: REDIRECTING - Owner access required but no owner config found');
    console.log('❌ SecurityGuard: User:', user?.email, user?.id);
    console.log('❌ SecurityGuard: ownerConfig:', ownerConfig);
    console.log('❌ SecurityGuard: Redirecting to:', redirectTo);
    
    // Log unauthorized access attempt
    logAuditAction(
      'UNAUTHORIZED_OWNER_ACCESS_ATTEMPT',
      undefined,
      user.id,
      undefined,
      { 
        timestamp: new Date().toISOString(),
        attemptedUrl: window.location.href
      }
    );
    return <Navigate to={redirectTo} replace />;
  }

  // Check customer access
  if (requireCustomer && !customerData) {
    console.log('❌ SecurityGuard: REDIRECTING - Customer access required but no customer data found');
    console.log('❌ SecurityGuard: User:', user?.email, user?.id);
    console.log('❌ SecurityGuard: customerData:', customerData);
    console.log('❌ SecurityGuard: Redirecting to:', redirectTo);
    
    // Log unauthorized access attempt
    logAuditAction(
      'UNAUTHORIZED_CUSTOMER_ACCESS_ATTEMPT',
      undefined,
      user.id,
      undefined,
      { 
        timestamp: new Date().toISOString(),
        attemptedUrl: window.location.href,
        userEmail: user.email
      }
    );
    return <Navigate to={redirectTo} replace />;
  }

  // Log successful access
  if (user && (requireOwner || requireCustomer)) {
    console.log('✅ SecurityGuard: ACCESS GRANTED');
    console.log('✅ SecurityGuard: User:', user.email, user.id);
    console.log('✅ SecurityGuard: requireOwner:', requireOwner, 'requireCustomer:', requireCustomer);
    console.log('✅ SecurityGuard: ownerConfig:', ownerConfig);
    console.log('✅ SecurityGuard: customerData:', customerData);
  }

  return <>{children}</>;
};

export default SecurityGuard;
