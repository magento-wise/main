import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, CheckCircle, XCircle, AlertTriangle, Crown } from 'lucide-react';

interface AccessStatus {
  check_type: string;
  status: string;
  details: any;
}

export const YacovAccessManager: React.FC = () => {
  const { user } = useAuth();
  const [accessStatus, setAccessStatus] = useState<AccessStatus[]>([]);
  const [loading, setLoading] = useState(false);
  const [isYacov, setIsYacov] = useState(false);

  useEffect(() => {
    if (user?.email === 'yacov@ygl.co.il') {
      setIsYacov(true);
      checkAccessStatus();
    }
  }, [user]);

  const checkAccessStatus = async () => {
    setLoading(true);
    try {
      // Use the correct function name that exists in the database
      const { data, error } = await supabase.rpc('validate_owner_access' as any);
      
      if (error) {
        console.error('Error checking access status:', error);
        return;
      }
      
      // Since validate_owner_access returns a boolean, we need to adapt the response
      const accessStatus: AccessStatus[] = [
        {
          check_type: 'OWNER_ACCESS',
          status: data ? 'GRANTED' : 'DENIED',
          details: { has_access: data }
        }
      ];
      
      setAccessStatus(accessStatus);
    } catch (error) {
      console.error('Error checking access status:', error);
    } finally {
      setLoading(false);
    }
  };

  const grantFullAccess = async () => {
    setLoading(true);
    try {
      // Call the migration function to grant full access
      const { error } = await supabase.functions.invoke('preview-limits-admin', {
        body: {
          action: 'grant_full_access_yacov'
        }
      });
      
      if (error) {
        console.error('Error granting full access:', error);
        return;
      }
      
      // Refresh the access status
      await checkAccessStatus();
    } catch (error) {
      console.error('Error granting full access:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'GRANTED':
      case 'UNLIMITED':
      case 'NONE':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'DENIED':
      case 'FAILED':
      case 'LIMITED':
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'GRANTED':
      case 'UNLIMITED':
      case 'NONE':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'DENIED':
      case 'FAILED':
      case 'LIMITED':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    }
  };

  if (!isYacov) {
    return (
      <Card className="bg-gradient-to-br from-red-900/20 to-red-800/20 border-red-500/30">
        <CardHeader>
          <CardTitle className="text-red-400 flex items-center">
            <Shield className="w-5 h-5 mr-2" />
            Access Restricted
          </CardTitle>
          <CardDescription className="text-red-300">
            This component is only available to yacov@ygl.co.il
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-br from-purple-900/20 to-blue-900/20 border-purple-500/30">
        <CardHeader>
          <CardTitle className="text-purple-400 flex items-center">
            <Crown className="w-5 h-5 mr-2" />
            Yacov Access Manager
          </CardTitle>
          <CardDescription className="text-purple-300">
            Manage full system access for yacov@ygl.co.il
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 mb-4">
            <Button 
              onClick={checkAccessStatus} 
              disabled={loading}
              variant="outline"
              className="border-purple-500 text-purple-400 hover:bg-purple-500/20"
            >
              {loading ? 'Checking...' : 'Check Access Status'}
            </Button>
            <Button 
              onClick={grantFullAccess} 
              disabled={loading}
              className="bg-purple-600 hover:bg-purple-700"
            >
              {loading ? 'Granting...' : 'Grant Full Access'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {accessStatus.length > 0 && (
        <Card className="bg-gradient-to-br from-gray-900/20 to-gray-800/20 border-gray-500/30">
          <CardHeader>
            <CardTitle className="text-white">Access Status</CardTitle>
            <CardDescription className="text-gray-300">
              Current access configuration for yacov@ygl.co.il
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {accessStatus.map((status, index) => (
                <div key={index} className="flex items-center justify-between p-4 rounded-lg border">
                  <div className="flex items-center space-x-3">
                    {getStatusIcon(status.status)}
                    <div>
                      <h4 className="font-medium text-white">{status.check_type}</h4>
                      <p className="text-sm text-gray-400">
                        {status.details?.user_id && `User ID: ${status.details.user_id}`}
                        {status.details?.owner_records && `Owner Records: ${status.details.owner_records}`}
                        {status.details?.active_privileges && `Active Privileges: ${status.details.active_privileges}`}
                        {status.details?.plan && `Plan: ${status.details.plan}`}
                        {status.details?.message && status.details.message}
                      </p>
                    </div>
                  </div>
                  <Badge className={getStatusColor(status.status)}>
                    {status.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Alert className="bg-blue-900/20 border-blue-500/30">
        <AlertTriangle className="h-4 w-4 text-blue-400" />
        <AlertDescription className="text-blue-300">
          This component ensures yacov@ygl.co.il has complete access to all system features, 
          including admin pages, API management, and unlimited usage.
        </AlertDescription>
      </Alert>
    </div>
  );
}; 