import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, CheckCircle, XCircle, RefreshCw, Shield, User, Crown } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface AccessStatus {
  userAuthenticated: boolean;
  userInfo: any;
  ownerAccess: boolean;
  ownerConfig: any;
  adminPages: {
    previewLimits: boolean;
    analytics: boolean;
    billingPlans: boolean;
  };
}

export const AccessDiagnostic: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [accessStatus, setAccessStatus] = useState<AccessStatus | null>(null);

  const checkAccess = async () => {
    setLoading(true);
    try {
      const status: AccessStatus = {
        userAuthenticated: false,
        userInfo: null,
        ownerAccess: false,
        ownerConfig: null,
        adminPages: {
          previewLimits: false,
          analytics: false,
          billingPlans: false
        }
      };

      // Check user authentication
      if (user) {
        status.userAuthenticated = true;
        status.userInfo = {
          id: user.id,
          email: user.email,
          created_at: user.created_at
        };
      }

      // Check owner access
      if (user) {
        const { data: ownerData, error: ownerError } = await supabase
          .from('owner_config')
          .select('*')
          .eq('owner_user_id', user.id)
          .limit(1);

        if (!ownerError && ownerData && ownerData.length > 0) {
          status.ownerAccess = true;
          status.ownerConfig = ownerData[0];
          
          // If owner, all admin pages should be accessible
          status.adminPages = {
            previewLimits: true,
            analytics: true,
            billingPlans: true
          };
        }
      }

      setAccessStatus(status);
    } catch (error) {
      console.error('Error checking access:', error);
      toast.error('Failed to check access status');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAccess();
  }, [user]);

  const getAccessBadge = (hasAccess: boolean) => {
    return hasAccess ? (
      <Badge className="bg-green-600">
        <CheckCircle className="w-3 h-3 mr-1" />
        Access Granted
      </Badge>
    ) : (
      <Badge variant="destructive">
        <XCircle className="w-3 h-3 mr-1" />
        Access Denied
      </Badge>
    );
  };

  return (
    <Card className="w-full max-w-4xl mx-auto bg-gray-800/50 backdrop-blur-md border-gray-700">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Shield className="w-5 h-5" />
          Access Diagnostic
        </CardTitle>
        <CardDescription className="text-gray-300">
          Check your access status for admin pages and features
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* User Authentication Status */}
        <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg border border-gray-600">
          <div className="flex items-center gap-3">
            <User className="w-5 h-5 text-gray-300" />
            <div>
              <h3 className="font-semibold text-white">User Authentication</h3>
              <p className="text-sm text-gray-300">
                {accessStatus?.userAuthenticated ? 'User is authenticated' : 'No authenticated user'}
              </p>
            </div>
          </div>
          {getAccessBadge(accessStatus?.userAuthenticated || false)}
        </div>

        {/* Owner Access Status */}
        <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg border border-gray-600">
          <div className="flex items-center gap-3">
            <Crown className="w-5 h-5 text-gray-300" />
            <div>
              <h3 className="font-semibold text-white">Owner Access</h3>
              <p className="text-sm text-gray-300">
                {accessStatus?.ownerAccess ? 'You have owner privileges' : 'Owner access required for admin pages'}
              </p>
            </div>
          </div>
          {getAccessBadge(accessStatus?.ownerAccess || false)}
        </div>

        {/* Admin Pages Access */}
        {accessStatus && (
          <div className="space-y-3">
            <h3 className="font-semibold text-white">Admin Pages Access</h3>
            
            <div className="grid gap-3">
              <div className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg border border-gray-600">
                <div>
                  <h4 className="font-medium text-white">Preview Limits</h4>
                  <p className="text-sm text-gray-300">/admin/preview-limits</p>
                </div>
                {getAccessBadge(accessStatus.adminPages.previewLimits)}
              </div>

              <div className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg border border-gray-600">
                <div>
                  <h4 className="font-medium text-white">Analytics</h4>
                  <p className="text-sm text-gray-300">/admin/analytics</p>
                </div>
                {getAccessBadge(accessStatus.adminPages.analytics)}
              </div>

              <div className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg border border-gray-600">
                <div>
                  <h4 className="font-medium text-white">Billing Plans</h4>
                  <p className="text-sm text-gray-300">/admin/billing-plans</p>
                </div>
                {getAccessBadge(accessStatus.adminPages.billingPlans)}
              </div>
            </div>
          </div>
        )}

        {/* User Info */}
        {accessStatus?.userInfo && (
          <Card className="bg-blue-900/20 border-blue-700/30">
            <CardContent className="p-4">
              <h3 className="font-semibold text-blue-300 mb-2">User Information</h3>
              <div className="text-sm text-blue-200 space-y-1">
                <p><strong>ID:</strong> {accessStatus.userInfo.id}</p>
                <p><strong>Email:</strong> {accessStatus.userInfo.email}</p>
                <p><strong>Created:</strong> {new Date(accessStatus.userInfo.created_at).toLocaleDateString()}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Owner Config Info */}
        {accessStatus?.ownerConfig && (
          <Card className="bg-green-900/20 border-green-700/30">
            <CardContent className="p-4">
              <h3 className="font-semibold text-green-300 mb-2">Owner Configuration</h3>
              <div className="text-sm text-green-200 space-y-1">
                <p><strong>Owner ID:</strong> {accessStatus.ownerConfig.owner_user_id}</p>
                <p><strong>System Status:</strong> {accessStatus.ownerConfig.system_status}</p>
                <p><strong>Created:</strong> {new Date(accessStatus.ownerConfig.created_at).toLocaleDateString()}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Solutions */}
        {accessStatus && !accessStatus.ownerAccess && (
          <Card className="bg-orange-900/20 border-orange-700/30">
            <CardContent className="p-4">
              <h3 className="font-semibold text-orange-300 mb-2">Solutions</h3>
              <div className="text-sm text-orange-200 space-y-2">
                <p><strong>To get owner access:</strong></p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>Contact the system administrator</li>
                  <li>Add your user ID to the owner_config table</li>
                  <li>Use the database migration to grant access</li>
                </ul>
                <div className="mt-3 p-2 bg-orange-900/30 rounded text-xs border border-orange-700/30">
                  <strong>SQL Command:</strong><br/>
                  <code className="text-orange-200">INSERT INTO owner_config (owner_user_id, system_status, created_at, updated_at) VALUES ('your-user-id', 'active', NOW(), NOW());</code>
                </div>
                
                {/* Quick Add Owner Access Button */}
                {accessStatus.userInfo && (
                  <div className="mt-4">
                    <Button 
                      onClick={async () => {
                        try {
                          const { error } = await supabase
                            .from('owner_config')
                            .insert({
                              owner_user_id: accessStatus.userInfo.id,
                              system_status: 'active',
                              created_at: new Date().toISOString(),
                              updated_at: new Date().toISOString()
                            });
                          
                          if (error) {
                            toast.error('Failed to add owner access: ' + error.message);
                          } else {
                            toast.success('Owner access granted! Please refresh the page.');
                            setTimeout(() => window.location.reload(), 1000);
                          }
                        } catch (error) {
                          toast.error('Error adding owner access');
                        }
                      }}
                      className="bg-orange-600 hover:bg-orange-700 text-white"
                    >
                      <Crown className="w-4 h-4 mr-2" />
                      Add Owner Access (Test)
                    </Button>
                    <p className="text-xs text-orange-300 mt-2">
                      ⚠️ This is for testing only. Remove in production.
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        <Button onClick={checkAccess} disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white">
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh Access Status
        </Button>
      </CardContent>
    </Card>
  );
}; 