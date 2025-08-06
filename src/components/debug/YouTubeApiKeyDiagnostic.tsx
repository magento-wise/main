import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, CheckCircle, XCircle, RefreshCw, Plus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface ApiKeyStatus {
  id: string;
  provider: string;
  status: string;
  daily_quota_used: number;
  daily_quota_limit: number;
  error_count: number;
  last_used_at: string | null;
  is_active?: boolean;
  is_fallback?: boolean;
  last_error?: string;
  notes?: string;
  source_module?: string;
}

export const YouTubeApiKeyDiagnostic: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [apiKeys, setApiKeys] = useState<ApiKeyStatus[]>([]);
  const [ownerAccess, setOwnerAccess] = useState(false);

  const checkOwnerAccess = async () => {
    if (!user) return false;
    
    const { data, error } = await supabase
      .from('owner_config')
      .select('*')
      .eq('owner_user_id', user.id)
      .limit(1);
    
    return !error && data && data.length > 0;
  };

  const fetchApiKeys = async () => {
    setLoading(true);
    try {
      // Check owner access
      const isOwner = await checkOwnerAccess();
      setOwnerAccess(isOwner);

      if (!isOwner) {
        toast.error('Owner access required to view API key diagnostics');
        return;
      }

      // Fetch YouTube API keys from platform_api_keys
      const { data, error } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('provider', 'youtube')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching API keys:', error);
        toast.error('Failed to fetch API keys');
        return;
      }

      setApiKeys(data?.map(key => ({
        id: key.id,
        provider: key.provider,
        status: key.status,
        daily_quota_used: key.daily_quota_used || 0,
        daily_quota_limit: key.daily_quota_limit || 10000,
        error_count: key.error_count || 0,
        last_used_at: key.last_used_at,
        is_active: key.status === 'active',
        is_fallback: key.is_fallback,
        last_error: key.last_error,
        notes: key.notes,
        source_module: key.source_module
      })) || []);
    } catch (error) {
      console.error('Error in diagnostic:', error);
      toast.error('Diagnostic failed');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (key: ApiKeyStatus) => {
    const usagePercent = (key.daily_quota_used / key.daily_quota_limit) * 100;
    
    if (usagePercent >= 90) {
      return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Quota Exceeded</Badge>;
    } else if (usagePercent >= 70) {
      return <Badge className="bg-orange-600"><AlertTriangle className="w-3 h-3 mr-1" />High Usage</Badge>;
    } else if (key.is_active) {
      return <Badge className="bg-green-600"><CheckCircle className="w-3 h-3 mr-1" />Active</Badge>;
    } else {
      return <Badge variant="secondary">Inactive</Badge>;
    }
  };

  const getUsagePercentage = (key: ApiKeyStatus) => {
    return Math.round((key.daily_quota_used / key.daily_quota_limit) * 100);
  };

  useEffect(() => {
    fetchApiKeys();
  }, [user]);

  return (
    <Card className="w-full max-w-4xl mx-auto bg-gray-800/50 backdrop-blur-md border-gray-700">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <RefreshCw className="w-5 h-5" />
          YouTube API Key Diagnostic
        </CardTitle>
        <CardDescription className="text-gray-300">
          Check the status and usage of your YouTube API keys
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Owner Access Status */}
        <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg border border-gray-600">
          <div>
            <h3 className="font-semibold text-white">Owner Access</h3>
            <p className="text-sm text-gray-300">
              {ownerAccess ? 'You have owner access' : 'Owner access required'}
            </p>
          </div>
          <Badge variant={ownerAccess ? 'default' : 'destructive'}>
            {ownerAccess ? 'Granted' : 'Required'}
          </Badge>
        </div>

        {/* API Keys List */}
        {ownerAccess && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">YouTube API Keys ({apiKeys.length})</h3>
              <Button onClick={fetchApiKeys} disabled={loading} size="sm" className="bg-blue-600 hover:bg-blue-700 text-white">
                <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>

            {apiKeys.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-orange-500" />
                <h3 className="text-lg font-semibold mb-2 text-white">No YouTube API Keys Found</h3>
                <p className="text-sm text-gray-300">Add YouTube API keys to continue using the system</p>
                <Button className="mt-4 bg-blue-600 hover:bg-blue-700 text-white" onClick={() => window.location.href = '/admin'}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add API Keys
                </Button>
              </div>
            ) : (
              <div className="grid gap-4">
                {apiKeys.map((key) => (
                  <Card key={key.id} className="p-4 bg-gray-700/50 border-gray-600">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          {getStatusBadge(key)}
                          <span className="text-sm text-gray-400">
                            ID: {key.id.substring(0, 8)}...
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <span className="font-medium text-white">Daily Usage:</span>
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-gray-600 rounded-full h-2">
                                <div 
                                  className={`h-2 rounded-full ${
                                    getUsagePercentage(key) >= 90 ? 'bg-red-500' :
                                    getUsagePercentage(key) >= 70 ? 'bg-orange-500' : 'bg-green-500'
                                  }`}
                                  style={{ width: `${Math.min(getUsagePercentage(key), 100)}%` }}
                                />
                              </div>
                              <span className="text-xs text-gray-300">
                                {key.daily_quota_used}/{key.daily_quota_limit}
                              </span>
                            </div>
                          </div>
                          
                          <div>
                            <span className="font-medium text-white">Error Count:</span>
                            <div className="text-sm text-gray-300">{key.error_count}</div>
                          </div>
                          
                          <div>
                            <span className="font-medium text-white">Last Used:</span>
                            <div className="text-sm text-gray-300">
                              {key.last_used_at ? new Date(key.last_used_at).toLocaleDateString() : 'Never'}
                            </div>
                          </div>
                          
                          <div>
                            <span className="font-medium text-white">Status:</span>
                            <div className="text-sm text-gray-300">{key.status}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Recommendations */}
        {ownerAccess && apiKeys.length > 0 && (
          <Card className="bg-blue-900/20 border-blue-700/30">
            <CardContent className="p-4">
              <h3 className="font-semibold text-blue-300 mb-2">Recommendations</h3>
              <ul className="text-sm text-blue-200 space-y-1">
                {apiKeys.filter(k => (k.daily_quota_used / k.daily_quota_limit) > 0.7).length > 0 && (
                  <li>• Add more YouTube API keys to handle high usage</li>
                )}
                {apiKeys.filter(k => k.error_count > 5).length > 0 && (
                  <li>• Check API keys with high error counts</li>
                )}
                {apiKeys.filter(k => k.is_active).length < 2 && (
                  <li>• Consider adding backup API keys for redundancy</li>
                )}
              </ul>
            </CardContent>
          </Card>
        )}
      </CardContent>
    </Card>
  );
}; 