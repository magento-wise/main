import React, { useEffect, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Shield, AlertTriangle, Lock } from 'lucide-react';
import { hasPermission, getCurrentUser, getCurrentUserOrganizations } from '@/lib/auth';

interface PermissionGuardProps {
  permission?: string;
  role?: string | string[];
  organizationId?: string;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

export const PermissionGuard: React.FC<PermissionGuardProps> = ({
  permission,
  role,
  organizationId,
  fallback,
  children
}) => {
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    checkAccess();
  }, [permission, role, organizationId]);

  const checkAccess = async () => {
    try {
      setLoading(true);
      
      const user = await getCurrentUser();
      if (!user) {
        setHasAccess(false);
        return;
      }
      
      setCurrentUser(user);

      // If no permission or role specified, allow access
      if (!permission && !role) {
        setHasAccess(true);
        return;
      }

      // Check role-based access
      if (role) {
        const roles = Array.isArray(role) ? role : [role];
        if (roles.includes(user.role)) {
          setHasAccess(true);
          return;
        }
      }

      // Check permission-based access
      if (permission && organizationId) {
        const hasPermissionAccess = await hasPermission(organizationId, permission);
        setHasAccess(hasPermissionAccess);
        return;
      }

      // If we have permission but no organizationId, check user's organizations
      if (permission && !organizationId) {
        const userOrgs = await getCurrentUserOrganizations();
        if (userOrgs.length > 0) {
          // Check permission in the first organization (or you could check all)
          const hasPermissionAccess = await hasPermission(userOrgs[0].organization_id, permission);
          setHasAccess(hasPermissionAccess);
          return;
        }
      }

      setHasAccess(false);
    } catch (error) {
      console.error('Error checking access:', error);
      setHasAccess(false);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!hasAccess) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <div className="p-8">
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <div>
              <p className="font-medium mb-2">אין לך הרשאה לצפות בתוכן זה</p>
              <p className="text-sm">
                {permission && `נדרשת הרשאה: ${permission}`}
                {role && ` | תפקיד נדרש: ${Array.isArray(role) ? role.join(', ') : role}`}
              </p>
              {currentUser && (
                <p className="text-xs mt-2 text-gray-600">
                  התחברת כ: {currentUser.full_name} ({currentUser.role})
                </p>
              )}
            </div>
            <Lock className="h-8 w-8 text-red-500" />
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return <>{children}</>;
};

// Hook for checking permissions in components
export const usePermissions = (organizationId?: string) => {
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPermissions();
  }, [organizationId]);

  const loadPermissions = async () => {
    try {
      setLoading(true);
      
      if (!organizationId) {
        const userOrgs = await getCurrentUserOrganizations();
        if (userOrgs.length === 0) {
          setPermissions([]);
          return;
        }
        organizationId = userOrgs[0].organization_id;
      }

      // This would need to be implemented to get all user permissions
      // For now, we'll use a simplified approach
      const user = await getCurrentUser();
      if (user?.role === 'admin') {
        setPermissions(['*']); // Admin has all permissions
      } else {
        // Load specific permissions based on role
        const rolePermissions = getRolePermissions(user?.role || 'salesperson');
        setPermissions(rolePermissions);
      }
    } catch (error) {
      console.error('Error loading permissions:', error);
      setPermissions([]);
    } finally {
      setLoading(false);
    }
  };

  const checkPermission = (permission: string): boolean => {
    if (permissions.includes('*')) return true;
    return permissions.includes(permission);
  };

  return {
    permissions,
    loading,
    checkPermission,
    hasPermission: checkPermission,
  };
};

// Helper function to get role-based permissions
const getRolePermissions = (role: string): string[] => {
  const rolePermissionMap: Record<string, string[]> = {
    admin: ['*'], // All permissions
    manager: [
      'calls.read',
      'calls.write',
      'reports.read',
      'reports.write',
      'analytics.read',
      'users.read',
    ],
    salesperson: [
      'calls.read',
      'calls.write',
      'reports.read',
    ],
  };

  return rolePermissionMap[role] || [];
};

// Higher-order component for protecting routes
export const withPermission = (
  Component: React.ComponentType<any>,
  permission?: string,
  role?: string | string[]
) => {
  return (props: any) => (
    <PermissionGuard permission={permission} role={role}>
      <Component {...props} />
    </PermissionGuard>
  );
};

// Component for inline permission checks
interface PermissionCheckProps {
  permission?: string;
  role?: string | string[];
  organizationId?: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export const PermissionCheck: React.FC<PermissionCheckProps> = ({
  permission,
  role,
  organizationId,
  children,
  fallback = null
}) => {
  return (
    <PermissionGuard
      permission={permission}
      role={role}
      organizationId={organizationId}
      fallback={fallback}
    >
      {children}
    </PermissionGuard>
  );
};