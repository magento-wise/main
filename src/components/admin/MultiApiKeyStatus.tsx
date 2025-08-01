import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { RefreshCw, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface YouTubeApiKey {
  id: string;
  api_key: string;
  is_active: boolean;
  daily_quota_limit: number;
  daily_quota_used: number;
  error_count: number;
  last_used_at?: string;
  last_error?: string;
  created_at: string;
}

const MultiApiKeyStatus = () => {
  const { data: apiKeys, isLoading, refetch } = useQuery({
    queryKey: ['youtubeApiKeysStatus'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('external_api_keys')
        .select('*')
        .eq('provider', 'youtube')
        .order('created_at', { ascending: true });
      
      if (error) throw error;
      
      // Transform external_api_keys data to match YouTubeApiKey interface
      const transformedData: YouTubeApiKey[] = (data || []).map(key => ({
        id: key.id.toString(),
        api_key: key.api_key,
        is_active: key.status === 'active',
        daily_quota_limit: key.daily_limit || 10000,
        daily_quota_used: key.daily_usage || 0,
        error_count: key.error_count || 0,
        last_used_at: key.last_used_at,
        last_error: (key.metadata as any)?.last_error || '',
        created_at: key.created_at
      }));
      
      return transformedData;
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const { data: systemHealth } = useQuery({
    queryKey: ['systemHealthMultiKey'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('system_health_checks')
        .select('*')
        .eq('check_type', 'youtube_quota_monitor_multi_key')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      
      if (error && error.code !== 'PGRST116') throw error;
      return data;
    },
    refetchInterval: 60000, // Refresh every minute
  });

  if (isLoading) {
    return (
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <RefreshCw className="h-5 w-5 animate-spin" />
            Multi-API Key Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-gray-400">Loading API key status...</div>
        </CardContent>
      </Card>
    );
  }

  const activeKeys = apiKeys?.filter(key => key.is_active) || [];
  const totalKeys = apiKeys?.length || 0;
  const validKeys = activeKeys.filter(key => key.error_count < 50);
  const averageUsage = activeKeys.length > 0 
    ? activeKeys.reduce((sum, key) => sum + ((key.daily_quota_used || 0) / key.daily_quota_limit * 100), 0) / activeKeys.length 
    : 0;

  const getHealthColor = () => {
    if (validKeys.length === 0) return 'bg-red-600';
    if (validKeys.length < 2) return 'bg-yellow-600';
    return 'bg-green-600';
  };

  const getHealthText = () => {
    if (validKeys.length === 0) return 'Critical';
    if (validKeys.length < 2) return 'Warning';
    return 'Healthy';
  };

  return (
    <Card className="bg-gray-900 border-gray-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <div className={`h-3 w-3 rounded-full ${getHealthColor()}`} />
          Multi-API Key System
          <Badge variant="outline" className="ml-auto">
            {getHealthText()}
          </Badge>
        </CardTitle>
        <CardDescription className="text-gray-300">
          Automated YouTube API key management with failover support
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Overview Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-white">{totalKeys}</div>
            <div className="text-sm text-gray-400">Total Keys</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-400">{validKeys.length}</div>
            <div className="text-sm text-gray-400">Valid Keys</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-400">{averageUsage.toFixed(1)}%</div>
            <div className="text-sm text-gray-400">Avg Usage</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-400">
              {(systemHealth?.details as any)?.actionTaken === 'reset_triggered' ? '🔄' : '✅'}
            </div>
            <div className="text-sm text-gray-400">Auto Reset</div>
          </div>
        </div>

        <Separator className="bg-gray-700" />

        {/* Individual Key Status */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-white font-medium">API Key Details</h4>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => refetch()}
              className="border-gray-600 text-gray-300 hover:bg-gray-800"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>

          {activeKeys.length === 0 ? (
            <div className="text-center py-8">
              <AlertTriangle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
              <p className="text-gray-400">No active YouTube API keys found</p>
              <p className="text-sm text-gray-500 mt-2">
                Add API keys in the AI Tools section to enable multi-key failover
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeKeys.map((key, index) => {
                const usagePercent = (key.daily_quota_used || 0) / key.daily_quota_limit * 100;
                const isHealthy = key.error_count < 10;
                const hoursAgo = key.last_used_at 
                  ? Math.floor((Date.now() - new Date(key.last_used_at).getTime()) / (1000 * 60 * 60))
                  : null;

                return (
                  <div key={key.id} className="p-4 bg-gray-800 rounded-lg border border-gray-700">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        {isHealthy ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-500" />
                        )}
                        <span className="text-white font-medium">
                          Key #{index + 1}
                        </span>
                        <Badge variant={isHealthy ? "default" : "destructive"} className="text-xs">
                          {isHealthy ? 'Healthy' : 'Issues'}
                        </Badge>
                      </div>
                      <div className="text-sm text-gray-400">
                        {hoursAgo !== null ? `Used ${hoursAgo}h ago` : 'Never used'}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-400">Quota Usage</span>
                        <span className="text-white">
                          {(key.daily_quota_used || 0).toLocaleString()} / {key.daily_quota_limit.toLocaleString()}
                        </span>
                      </div>
                      <Progress 
                        value={usagePercent} 
                        className="h-2"
                        style={{
                          '--progress-background': usagePercent > 80 ? '#DC2626' : usagePercent > 60 ? '#F59E0B' : '#10B981'
                        } as React.CSSProperties}
                      />
                      
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>Errors: {key.error_count}</span>
                        <span>{usagePercent.toFixed(1)}%</span>
                      </div>

                      {key.last_error && (
                        <div className="text-xs text-red-400 bg-red-900/20 p-2 rounded">
                          Last error: {key.last_error.substring(0, 100)}...
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* System Health Info */}
        {systemHealth && (
          <>
            <Separator className="bg-gray-700" />
            <div className="text-sm text-gray-400">
              <div className="flex justify-between">
                <span>Last Health Check:</span>
                <span>{new Date(systemHealth.created_at).toLocaleTimeString()}</span>
              </div>
              {(systemHealth.details as any)?.recommendations && (
                <div className="mt-2">
                  <div className="font-medium text-gray-300 mb-1">Recommendations:</div>
                  <ul className="list-disc list-inside space-y-1 text-xs">
                    {(systemHealth.details as any).recommendations.map((rec: string, index: number) => (
                      <li key={index}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default MultiApiKeyStatus;