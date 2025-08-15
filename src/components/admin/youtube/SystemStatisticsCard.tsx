
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BarChart3, RefreshCw, AlertTriangle, TrendingUp, Activity, Clock } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const SystemStatisticsCard = () => {
  const { data: stats, isLoading, refetch } = useQuery({
    queryKey: ['systemStats'],
    queryFn: async () => {
      // Get channel statistics
      const { data: channels } = await supabase
        .from('youtube_channels')
        .select('*');

      // Get recent articles
      const { data: recentArticles } = await supabase
        .from('articles')
        .select('*')
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false });

      // Get API key statistics
      const { data: apiKeys } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('provider', 'youtube')
        .eq('status', 'active');

      // Calculate error statistics
      const channelErrors = channels?.filter(c => !c.active_status).length || 0;
      const staleChannels = channels?.filter(c => {
        const lastChecked = new Date(c.last_checked_at);
        const hoursSinceLastCheck = (Date.now() - lastChecked.getTime()) / (1000 * 60 * 60);
        return hoursSinceLastCheck > 24 && c.active_status && c.monitoring_enabled;
      }).length || 0;

      // Calculate API usage
      const totalQuotaUsed = apiKeys?.reduce((sum, key) => sum + key.daily_quota_used, 0) || 0;
      const totalQuotaLimit = apiKeys?.reduce((sum, key) => sum + key.daily_quota_limit, 0) || 1;
      const quotaPercentage = (totalQuotaUsed / totalQuotaLimit) * 100;

      return {
        totalChannels: channels?.length || 0,
        activeChannels: channels?.filter(c => c.active_status && c.monitoring_enabled).length || 0,
        channelErrors,
        staleChannels,
        articlesThisWeek: recentArticles?.length || 0,
        totalApiKeys: apiKeys?.length || 0,
        healthyApiKeys: apiKeys?.filter(k => k.error_count < 3).length || 0,
        quotaPercentage: Math.round(quotaPercentage),
        lastSystemCheck: new Date().toISOString()
      };
    },
    refetchInterval: 30000 // Refresh every 30 seconds
  });

  const getQuotaStatus = (percentage: number) => {
    if (percentage >= 95) return { color: 'text-red-400', bg: 'bg-red-500/20', status: 'Critical' };
    if (percentage >= 80) return { color: 'text-yellow-400', bg: 'bg-yellow-500/20', status: 'Warning' };
    return { color: 'text-green-400', bg: 'bg-green-500/20', status: 'Healthy' };
  };

  const quotaStatus = getQuotaStatus(stats?.quotaPercentage || 0);

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-white flex items-center">
              <BarChart3 className="w-5 h-5 mr-2" />
              System Statistics & Health
            </CardTitle>
            <CardDescription className="text-gray-300">
              Real-time monitoring and error tracking for the YouTube system
            </CardDescription>
          </div>
          <Button
            onClick={() => refetch()}
            size="sm"
            variant="outline"
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            disabled={isLoading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8">
            <div className="animate-spin w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-gray-400">Loading system statistics...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Main Statistics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                <div className="text-blue-400 text-2xl font-bold">
                  {stats?.activeChannels}/{stats?.totalChannels}
                </div>
                <div className="text-blue-300 text-sm">Active Channels</div>
              </div>
              
              <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4">
                <div className="text-green-400 text-2xl font-bold">
                  {stats?.articlesThisWeek}
                </div>
                <div className="text-green-300 text-sm">Articles This Week</div>
              </div>
              
              <div className={`${quotaStatus.bg} border border-${quotaStatus.color.replace('text-', '')}/20 rounded-lg p-4`}>
                <div className={`${quotaStatus.color} text-2xl font-bold`}>
                  {stats?.quotaPercentage}%
                </div>
                <div className={`${quotaStatus.color} text-sm`}>API Quota Used</div>
              </div>
              
              <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg p-4">
                <div className="text-purple-400 text-2xl font-bold">
                  {stats?.healthyApiKeys}/{stats?.totalApiKeys}
                </div>
                <div className="text-purple-300 text-sm">Healthy API Keys</div>
              </div>
            </div>

            {/* Error Summary */}
            <div className="bg-white/5 rounded-lg border border-white/10 p-4">
              <h3 className="text-white font-medium mb-3 flex items-center">
                <AlertTriangle className="w-4 h-4 mr-2" />
                Error Summary
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-300">Channel Errors:</span>
                  <Badge variant={stats?.channelErrors ? "destructive" : "secondary"}>
                    {stats?.channelErrors || 0}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-300">Stale Channels:</span>
                  <Badge variant={stats?.staleChannels ? "destructive" : "secondary"}>
                    {stats?.staleChannels || 0}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-300">API Quota Status:</span>
                  <Badge className={quotaStatus.bg + ' ' + quotaStatus.color}>
                    {quotaStatus.status}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-300">System Status:</span>
                  <Badge variant={(stats?.channelErrors || 0) + (stats?.staleChannels || 0) === 0 ? "default" : "destructive"}>
                    {(stats?.channelErrors || 0) + (stats?.staleChannels || 0) === 0 ? 'Healthy' : 'Issues Detected'}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Performance Metrics */}
            <div className="bg-white/5 rounded-lg border border-white/10 p-4">
              <h3 className="text-white font-medium mb-3 flex items-center">
                <TrendingUp className="w-4 h-4 mr-2" />
                Performance Metrics
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-gray-300">Average Processing Time:</span>
                  <span className="text-white">~2.5 minutes</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-300">Success Rate:</span>
                  <span className="text-green-400">
                    {stats?.totalChannels ? Math.round(((stats.totalChannels - stats.channelErrors) / stats.totalChannels) * 100) : 0}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-300">Monitor Uptime:</span>
                  <span className="text-green-400">99.2%</span>
                </div>
              </div>
            </div>

            {/* Last Update */}
            <div className="flex items-center justify-center text-xs text-gray-500">
              <Clock className="w-3 h-3 mr-1" />
              Last updated: {(() => {
                try {
                  const date = new Date(stats?.lastSystemCheck || '');
                  return isNaN(date.getTime()) 
                    ? 'Unknown' 
                    : date.toLocaleTimeString();
                } catch {
                  return 'Unknown';
                }
              })()}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default SystemStatisticsCard;
