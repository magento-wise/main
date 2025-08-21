import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Shield, CheckCircle, AlertTriangle, Loader2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface AccessCheckResult {
  hasOwnerConfig: boolean;
  hasPrivileges: boolean;
  customerPlan: string;
  userEmail: string;
  userId: string;
}

export const AdminAccessFixer: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [accessStatus, setAccessStatus] = useState<AccessCheckResult | null>(null);

  const checkCurrentAccess = async () => {
    if (!user) return;
    
    setChecking(true);
    try {
      // Check owner_config
      const { data: ownerConfig } = await supabase
        .from('owner_config')
        .select('*')
        .eq('owner_user_id', user.id)
        .single();

      // Check user_privileges
      const { data: privileges } = await supabase
        .from('user_privileges')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true);

      // Check customer plan
      const { data: customer } = await supabase
        .from('customers')
        .select('plan')
        .eq('user_id', user.id)
        .single();

      setAccessStatus({
        hasOwnerConfig: !!ownerConfig,
        hasPrivileges: (privileges?.length || 0) > 0,
        customerPlan: customer?.plan || 'unknown',
        userEmail: user.email || 'unknown',
        userId: user.id
      });

    } catch (error) {
      console.error('Error checking access:', error);
      toast({
        title: "Error",
        description: "Failed to check current access status",
        variant: "destructive"
      });
    } finally {
      setChecking(false);
    }
  };

  const fixAdminAccess = async () => {
    if (!user) {
      toast({
        title: "Error",
        description: "No authenticated user found",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      console.log('🔧 Fixing admin access for user:', user.id, user.email);

      // Step 1: Add to owner_config
      const { error: ownerError } = await supabase
        .from('owner_config')
        .upsert({
          owner_user_id: user.id,
          system_status: 'active',
          global_settings: { admin_access: true, full_permissions: true },
          updated_at: new Date().toISOString()
        });

      if (ownerError) {
        console.error('Owner config error:', ownerError);
        throw ownerError;
      }

      // Step 2: Add privileges
      const privileges = [
        'admin_full_access',
        'view_all_users',
        'manage_users',
        'view_content',
        'manage_content',
        'view_analytics',
        'manage_system_settings',
        'manage_api_keys',
        'view_audit_logs',
        'view_financial_data',
        'system_monitor_access',
        'reports_access'
      ];

      const privilegeRecords = privileges.map(privilege => ({
        user_id: user.id,
        privilege,
        granted_at: new Date().toISOString(),
        is_active: true,
        notes: 'Full admin access granted'
      }));

      const { error: privilegesError } = await supabase
        .from('user_privileges')
        .upsert(privilegeRecords as any[], { 
          onConflict: 'user_id,privilege',
          ignoreDuplicates: false 
        });

      if (privilegesError) {
        console.error('Privileges error:', privilegesError);
        throw privilegesError;
      }

      // Step 3: Update customer plan
      const { error: customerError } = await supabase
        .from('customers')
        .update({
          plan: 'premium' as 'free' | 'premium' | 'ltd',
          automation_status: 'active',
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);

      if (customerError) {
        console.error('Customer update error:', customerError);
        // Don't throw here as this is less critical
      }

      toast({
        title: "Success!",
        description: "Admin access has been granted. Please refresh the page.",
      });

      // Refresh access status
      await checkCurrentAccess();

    } catch (error: any) {
      console.error('Failed to fix admin access:', error);
      toast({
        title: "Error",
        description: `Failed to fix admin access: ${error.message}`,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const refreshPage = () => {
    window.location.reload();
  };

  if (!user) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Admin Access Fixer</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-300">Please log in to check admin access.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Shield className="w-5 h-5 mr-2 text-blue-400" />
          Admin Access Fixer
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-sm text-gray-300">
          <p><strong>User:</strong> {user.email}</p>
          <p><strong>ID:</strong> {user.id}</p>
        </div>

        {accessStatus && (
          <div className="space-y-2 p-4 bg-white/5 rounded-lg">
            <h4 className="text-white font-medium">Current Access Status:</h4>
            <div className="space-y-1 text-sm">
              <div className="flex items-center">
                {accessStatus.hasOwnerConfig ? (
                  <CheckCircle className="w-4 h-4 text-green-400 mr-2" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-red-400 mr-2" />
                )}
                <span className="text-gray-300">
                  Owner Config: {accessStatus.hasOwnerConfig ? 'Present' : 'Missing'}
                </span>
              </div>
              <div className="flex items-center">
                {accessStatus.hasPrivileges ? (
                  <CheckCircle className="w-4 h-4 text-green-400 mr-2" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-red-400 mr-2" />
                )}
                <span className="text-gray-300">
                  User Privileges: {accessStatus.hasPrivileges ? 'Present' : 'Missing'}
                </span>
              </div>
              <div className="flex items-center">
                <CheckCircle className="w-4 h-4 text-blue-400 mr-2" />
                <span className="text-gray-300">
                  Customer Plan: {accessStatus.customerPlan}
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="flex space-x-2">
          <Button
            onClick={checkCurrentAccess}
            disabled={checking}
            variant="outline"
            className="text-white border-white/20 hover:bg-white/10"
          >
            {checking ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Checking...
              </>
            ) : (
              'Check Access Status'
            )}
          </Button>

          <Button
            onClick={fixAdminAccess}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Fixing...
              </>
            ) : (
              <>
                <Shield className="w-4 h-4 mr-2" />
                Fix Admin Access
              </>
            )}
          </Button>

          <Button
            onClick={refreshPage}
            variant="outline"
            className="text-white border-white/20 hover:bg-white/10"
          >
            Refresh Page
          </Button>
        </div>

        <div className="text-xs text-gray-400 space-y-1">
          <p><strong>What this does:</strong></p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Adds you to the owner_config table</li>
            <li>Grants all admin privileges</li>
            <li>Updates your customer plan to unlimited</li>
            <li>Enables access to all admin menu items</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};