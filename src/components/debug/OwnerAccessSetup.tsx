import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, Crown, AlertTriangle, RefreshCw, User } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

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
  const [manualUserId, setManualUserId] = useState('');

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

      // Try to find the owner user by email in the customers table
      const { data: ownerCustomer, error: customerError } = await supabase
        .from('customers')
        .select('user_id, email')
        .eq('email', OWNER_EMAIL)
        .single();

      if (!customerError && ownerCustomer) {
        setupStatus.ownerUserId = ownerCustomer.user_id;
        
        // Check if owner config exists
        const { data: ownerConfig, error: configError } = await supabase
          .from('owner_config')
          .select('*')
          .eq('owner_user_id', ownerCustomer.user_id)
          .limit(1);

        if (!configError && ownerConfig && ownerConfig.length > 0) {
          setupStatus.ownerConfigExists = true;
          setupStatus.setupComplete = true;
        }
      } else {
        console.log('Owner user not found in customers table. You may need to create the user first.');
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
    const userIdToUse = status?.ownerUserId || manualUserId;
    
    if (!userIdToUse) {
      toast.error('Owner user not found. Please provide a user ID manually.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('owner_config')
        .insert({
          owner_user_id: userIdToUse,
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

  const setupManualOwnerAccess = async () => {
    if (!manualUserId.trim()) {
      toast.error('Please enter a valid user ID');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('owner_config')
        .insert({
          owner_user_id: manualUserId.trim(),
          system_status: 'active',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });

      if (error) {
        console.error('Error setting up manual owner access:', error);
        toast.error('Failed to set up owner access: ' + error.message);
      } else {
        toast.success('Manual owner access set up successfully');
        setManualUserId('');
        await checkOwnerStatus(); // Refresh status
      }
    } catch (error) {
      console.error('Error in manual setup:', error);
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

        {/* Manual Setup Section */}
        {status && !status.setupComplete && !status.ownerUserId && (
          <Card className="bg-yellow-900/20 border-yellow-700/30">
            <CardContent className="p-4">
              <h3 className="font-semibold text-yellow-300 mb-2">Manual Setup Required</h3>
              <div className="text-sm text-yellow-200 space-y-3">
                <p>yacov@ygl.co.il not found automatically. Please provide the user ID manually:</p>
                
                <div className="flex gap-3 items-end">
                  <div className="flex-1">
                    <Label htmlFor="manual-user-id" className="text-white text-xs">User ID for yacov@ygl.co.il</Label>
                    <Input
                      id="manual-user-id"
                      type="text"
                      placeholder="Enter user ID (e.g., 12345678-1234-1234-1234-123456789012)"
                      value={manualUserId}
                      onChange={(e) => setManualUserId(e.target.value)}
                      className="bg-gray-700/50 border-gray-600 text-white placeholder:text-gray-400 focus:border-blue-500"
                    />
                  </div>
                  <Button 
                    onClick={setupManualOwnerAccess}
                    disabled={loading || !manualUserId.trim()}
                    className="bg-yellow-600 hover:bg-yellow-700 text-white"
                  >
                    <Crown className="w-4 h-4 mr-2" />
                    Setup Manual Access
                  </Button>
                </div>
                
                <div className="mt-3 p-2 bg-yellow-900/30 rounded text-xs border border-yellow-700/30">
                  <strong>How to find the User ID:</strong><br/>
                  <ol className="list-decimal list-inside space-y-1 mt-1">
                    <li>Log in as yacov@ygl.co.il</li>
                    <li>Check the browser console or network tab</li>
                    <li>Look for user ID in API responses</li>
                    <li>Or check the database directly</li>
                  </ol>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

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