import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, Crown, AlertTriangle, RefreshCw, User } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface OwnerSetupStatus {
  currentUser: any;
  ownerEmail: string;
  ownerUserId: string | null;
  ownerConfigExists: boolean;
  setupComplete: boolean;
}

export const OwnerAccessSetup: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<OwnerSetupStatus | null>(null);

  const OWNER_EMAIL = 'yacov@ygl.co.il';

  const checkOwnerStatus = async () => {
    setLoading(true);
    try {
      const setupStatus: OwnerSetupStatus = {
        currentUser: user,
        ownerEmail: OWNER_EMAIL,
        ownerUserId: null,
        ownerConfigExists: false,
        setupComplete: false
      };

      // Find the owner user by email from auth.users (if accessible) or use a different approach
      // For now, we'll check if the current user is the owner
      if (user && user.email === OWNER_EMAIL) {
        setupStatus.ownerUserId = user.id;
        
        // Check if owner config exists
        const { data: ownerConfig, error: configError } = await supabase
          .from('owner_config')
          .select('*')
          .eq('owner_user_id', user.id)
          .limit(1);

        if (!configError && ownerConfig && ownerConfig.length > 0) {
          setupStatus.ownerConfigExists = true;
          setupStatus.setupComplete = true;
        }
      } else {
        // If current user is not the owner, we'll need to find the owner user ID
        // This might require admin access or a different approach
        console.log('Current user is not the owner, need alternative approach');
      }

      setStatus(setupStatus);
    } catch (error) {
      console.error('Error checking owner status:', error);
      toast.error('Failed to check owner status');
    } finally {
      setLoading(false);
    }
  };

  const setupOwnerAccess = async () => {
    if (!status?.ownerUserId) {
      toast.error('Owner user not found');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('owner_config')
        .insert({
          owner_user_id: status.ownerUserId,
          system_status: 'active',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });

      if (error) {
        console.error('Error setting up owner access:', error);
        toast.error('Failed to set up owner access: ' + error.message);
      } else {
        toast.success('Owner access set up successfully for yacov@ygl.co.il');
        await checkOwnerStatus(); // Refresh status
      }
    } catch (error) {
      console.error('Error in setup:', error);
      toast.error('Error setting up owner access');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkOwnerStatus();
  }, [user]);

  const getStatusBadge = (condition: boolean) => {
    return condition ? (
      <Badge className="bg-green-600">
        <CheckCircle className="w-3 h-3 mr-1" />
        Complete
      </Badge>
    ) : (
      <Badge variant="destructive">
        <AlertTriangle className="w-3 h-3 mr-1" />
        Missing
      </Badge>
    );
  };

  return (
    <Card className="w-full max-w-4xl mx-auto bg-gray-800/50 backdrop-blur-md border-gray-700">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Crown className="w-5 h-5" />
          Owner Access Setup
        </CardTitle>
        <CardDescription className="text-gray-300">
          Ensure yacov@ygl.co.il has proper owner access
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Current User Info */}
        <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg border border-gray-600">
          <div className="flex items-center gap-3">
            <User className="w-5 h-5 text-gray-300" />
            <div>
              <h3 className="font-semibold text-white">Current User</h3>
              <p className="text-sm text-gray-300">
                {status?.currentUser ? `${status.currentUser.email} (${status.currentUser.id})` : 'Not authenticated'}
              </p>
            </div>
          </div>
          <Badge variant={status?.currentUser ? 'default' : 'destructive'}>
            {status?.currentUser ? 'Authenticated' : 'Not Authenticated'}
          </Badge>
        </div>

        {/* Owner User Status */}
        <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg border border-gray-600">
          <div>
            <h3 className="font-semibold text-white">Owner User</h3>
            <p className="text-sm text-gray-300">
              {status?.ownerEmail} {status?.ownerUserId ? `(${status.ownerUserId})` : ''}
            </p>
          </div>
          {getStatusBadge(!!status?.ownerUserId)}
        </div>

        {/* Owner Config Status */}
        <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg border border-gray-600">
          <div>
            <h3 className="font-semibold text-white">Owner Configuration</h3>
            <p className="text-sm text-gray-300">
              {status?.ownerConfigExists ? 'Owner config exists in database' : 'Owner config missing'}
            </p>
          </div>
          {getStatusBadge(status?.ownerConfigExists || false)}
        </div>

        {/* Setup Status */}
        <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg border border-gray-600">
          <div>
            <h3 className="font-semibold text-white">Setup Complete</h3>
            <p className="text-sm text-gray-300">
              {status?.setupComplete ? 'Owner access is properly configured' : 'Owner access needs setup'}
            </p>
          </div>
          {getStatusBadge(status?.setupComplete || false)}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <Button 
            onClick={checkOwnerStatus} 
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh Status
          </Button>

          {status && !status.setupComplete && status.ownerUserId && (
            <Button 
              onClick={setupOwnerAccess}
              disabled={loading}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              <Crown className="w-4 h-4 mr-2" />
              Setup Owner Access
            </Button>
          )}
        </div>

        {/* Instructions */}
        {status && !status.setupComplete && (
          <Card className="bg-orange-900/20 border-orange-700/30">
            <CardContent className="p-4">
              <h3 className="font-semibold text-orange-300 mb-2">Setup Instructions</h3>
              <div className="text-sm text-orange-200 space-y-2">
                <p><strong>To complete owner setup:</strong></p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>Ensure yacov@ygl.co.il exists in the profiles table</li>
                  <li>Click "Setup Owner Access" to add to owner_config</li>
                  <li>Verify the user can access admin pages</li>
                </ul>
                {status.ownerUserId && (
                  <div className="mt-3 p-2 bg-orange-900/30 rounded text-xs border border-orange-700/30">
                    <strong>SQL Command:</strong><br/>
                    <code className="text-orange-200">
                      INSERT INTO owner_config (owner_user_id, system_status, created_at, updated_at) 
                      VALUES ('{status.ownerUserId}', 'active', NOW(), NOW());
                    </code>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Success Message */}
        {status?.setupComplete && (
          <Card className="bg-green-900/20 border-green-700/30">
            <CardContent className="p-4">
              <h3 className="font-semibold text-green-300 mb-2">✅ Owner Access Configured</h3>
              <div className="text-sm text-green-200">
                <p>yacov@ygl.co.il now has full owner access and can:</p>
                <ul className="list-disc list-inside space-y-1 ml-4 mt-2">
                  <li>Access Preview Limits page</li>
                  <li>Access Analytics page</li>
                  <li>Access Billing Plans page</li>
                  <li>Manage YouTube API keys</li>
                  <li>Use all admin features</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        )}
      </CardContent>
    </Card>
  );
}; 