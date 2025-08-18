
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Activity, 
  Database, 
  Cpu, 
  HardDrive, 
  Network, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  DollarSign,
  BarChart3,
  RefreshCw,
  Play,
  Pause,
  Settings,
  FileText,
  Youtube,
  Zap,
  Users,
  TrendingUp,
  TrendingDown
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface SystemStats {
  totalVideos: number;
  pendingVideos: number;
  processedVideos: number;
  errorVideos: number;
  domesticTranscripts: number;
  thirdPartyTranscripts: number;
  totalCost: number;
  successRate: number;
}

interface TranscriptUsage {
  video_id: string;
  service: string;
  success: boolean;
  cost: number;
  used_at: string;
  processing_time?: number;
}

interface ApiKeyStatus {
  id: string;
  status: string;
  daily_quota_used: number;
  last_used: string;
  key_status: string;
}

const SystemMonitor: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [recentUsage, setRecentUsage] = useState<TranscriptUsage[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKeyStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  // Only allow admin access
  const isAdmin = user?.email === 'yacov@ygl.co.il';

  useEffect(() => {
    if (isAdmin) {
      loadSystemData();
    }
  }, [isAdmin]);

  const loadSystemData = async () => {
    setIsLoading(true);
    try {
      await Promise.all([
        loadSystemStats(),
        loadRecentUsage(),
        loadApiKeyStatus()
      ]);
    } catch (error) {
      console.error('Error loading system data:', error);
    } finally {
      setIsLoading(false);
      setLastRefresh(new Date());
    }
  };

  const loadSystemStats = async () => {
    try {
      // Get video statistics
      const { data: videoStats } = await supabase
        .from('youtube_org_videos')
        .select('status')
        .eq('created_by_user_id', user?.id);

      const totalVideos = videoStats?.length || 0;
      const pendingVideos = videoStats?.filter(v => v.status === 'pending').length || 0;
      const processedVideos = videoStats?.filter(v => v.status === 'completed').length || 0;
      const errorVideos = videoStats?.filter(v => v.status === 'error').length || 0;

      // Get transcript statistics
      const { data: transcriptStats } = await supabase
        .from('youtube_transcript_master')
        .select('source');

      const domesticTranscripts = transcriptStats?.filter(t => t.source === 'youtube_api').length || 0;
      const thirdPartyTranscripts = transcriptStats?.filter(t => t.source !== 'youtube_api').length || 0;

      // Get third-party usage costs
      const { data: usageData } = await supabase
        .from('third_party_transcript_usage')
        .select('cost, success');

      const totalCost = usageData?.reduce((sum, usage) => sum + (usage.cost || 0), 0) || 0;
      const successCount = usageData?.filter(u => u.success).length || 0;
      const totalUsage = usageData?.length || 0;
      const successRate = totalUsage > 0 ? (successCount / totalUsage) * 100 : 0;

      setStats({
        totalVideos,
        pendingVideos,
        processedVideos,
        errorVideos,
        domesticTranscripts,
        thirdPartyTranscripts,
        totalCost,
        successRate
      });
    } catch (error) {
      console.error('Error loading system stats:', error);
    }
  };

  const loadRecentUsage = async () => {
    try {
      const { data, error } = await supabase
        .from('third_party_transcript_usage')
        .select('*')
        .order('used_at', { ascending: false })
        .limit(20);

      if (!error && data) {
        setRecentUsage(data);
      }
    } catch (error) {
      console.error('Error loading recent usage:', error);
    }
  };

  const loadApiKeyStatus = async () => {
    try {
      const { data, error } = await supabase
        .from('youtube_api_keys')
        .select('id, status, daily_quota_used, updated_at')
        .order('updated_at', { ascending: false });

      if (!error && data) {
        const apiKeyStatus = data.map(key => ({
          id: key.id,
          status: key.status,
          daily_quota_used: key.daily_quota_used || 0,
          last_used: key.updated_at,
          key_status: key.daily_quota_used > 8000 ? 'High Usage' : 'Normal'
        }));
        setApiKeys(apiKeyStatus);
      }
    } catch (error) {
      console.error('Error loading API key status:', error);
    }
  };

  const getServiceIcon = (service: string) => {
    switch (service.toLowerCase()) {
      case 'assemblyai':
        return <Zap className="h-4 w-4 text-blue-500" />;
      case 'openai whisper':
        return <FileText className="h-4 w-4 text-green-500" />;
      case 'youtube_api':
        return <Youtube className="h-4 w-4 text-red-500" />;
      default:
        return <Settings className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-500';
      case 'inactive':
        return 'bg-gray-500';
      case 'error':
        return 'bg-red-500';
      default:
        return 'bg-yellow-500';
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <Card className="bg-red-900/20 border-red-500 max-w-md">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-6 h-6 text-red-400" />
              <div>
                <h3 className="text-lg font-semibold text-red-400">Access Denied</h3>
                <p className="text-red-300">System Monitor is only available to administrators.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
        <div className="max-w-7xl mx-auto">
          <Card className="bg-slate-800/80 backdrop-blur border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <RefreshCw className="w-6 h-6 text-purple-400 animate-spin" />
                <div>
                  <h3 className="text-lg font-semibold text-white">Loading System Monitor...</h3>
                  <p className="text-purple-200">Fetching system statistics and performance data</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">System Monitor Dashboard</h1>
            <p className="text-purple-200">Real-time monitoring of transcript processing and system performance</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-sm text-slate-400">
              Last updated: {lastRefresh.toLocaleTimeString()}
            </div>
            <Button
              onClick={loadSystemData}
              disabled={isLoading}
              variant="outline"
              size="sm"
              className="border-purple-400 text-purple-400 hover:bg-purple-400 hover:text-white"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* System Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-slate-800/80 backdrop-blur border-slate-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-300">Total Videos</CardTitle>
              <Youtube className="h-4 w-4 text-red-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{stats?.totalVideos || 0}</div>
              <p className="text-xs text-slate-400">
                {stats?.pendingVideos || 0} pending, {stats?.processedVideos || 0} processed
              </p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/80 backdrop-blur border-slate-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-300">Transcripts Generated</CardTitle>
              <FileText className="h-4 w-4 text-blue-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {(stats?.domesticTranscripts || 0) + (stats?.thirdPartyTranscripts || 0)}
              </div>
              <p className="text-xs text-slate-400">
                {stats?.domesticTranscripts || 0} domestic, {stats?.thirdPartyTranscripts || 0} third-party
              </p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/80 backdrop-blur border-slate-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-300">Success Rate</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{stats?.successRate.toFixed(1) || 0}%</div>
              <p className="text-xs text-slate-400">
                Third-party transcript success rate
              </p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/80 backdrop-blur border-slate-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-300">Total Cost</CardTitle>
              <DollarSign className="h-4 w-4 text-green-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">${stats?.totalCost.toFixed(4) || '0.0000'}</div>
              <p className="text-xs text-slate-400">
                Third-party service costs
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Detailed Tabs */}
        <Tabs defaultValue="usage" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 bg-slate-800/50">
            <TabsTrigger value="usage" className="text-slate-300">Recent Usage</TabsTrigger>
            <TabsTrigger value="apikeys" className="text-slate-300">API Keys</TabsTrigger>
            <TabsTrigger value="performance" className="text-slate-300">Performance</TabsTrigger>
            <TabsTrigger value="alerts" className="text-slate-300">Alerts</TabsTrigger>
          </TabsList>

          <TabsContent value="usage" className="space-y-4">
            <Card className="bg-slate-800/80 backdrop-blur border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Recent Transcript Usage</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {recentUsage.map((usage, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
                      <div className="flex items-center gap-3">
                        {getServiceIcon(usage.service)}
                        <div>
                          <div className="text-sm font-medium text-white">
                            {usage.video_id.substring(0, 8)}...
                          </div>
                          <div className="text-xs text-slate-400">
                            {new Date(usage.used_at).toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={usage.success ? "default" : "destructive"}>
                          {usage.success ? "Success" : "Failed"}
                        </Badge>
                        <span className="text-sm text-slate-300">
                          ${usage.cost?.toFixed(4) || '0.0000'}
                        </span>
                      </div>
                    </div>
                  ))}
                  {recentUsage.length === 0 && (
                    <div className="text-center py-8 text-slate-400">
                      No recent usage data available
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="apikeys" className="space-y-4">
            <Card className="bg-slate-800/80 backdrop-blur border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">API Key Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {apiKeys.map((key, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${getStatusColor(key.status)}`}></div>
                        <div>
                          <div className="text-sm font-medium text-white">
                            API Key {key.id.substring(0, 8)}...
                          </div>
                          <div className="text-xs text-slate-400">
                            Status: {key.status} • {key.key_status}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-white">
                          {key.daily_quota_used.toLocaleString()}/10,000
                        </div>
                        <div className="text-xs text-slate-400">
                          {Math.round((key.daily_quota_used / 10000) * 100)}% used
                        </div>
                      </div>
                    </div>
                  ))}
                  {apiKeys.length === 0 && (
                    <div className="text-center py-8 text-slate-400">
                      No API keys configured
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="performance" className="space-y-4">
            <Card className="bg-slate-800/80 backdrop-blur border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">System Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="text-lg font-semibold text-white">Processing Pipeline</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-300">Videos Pending:</span>
                        <span className="text-white font-medium">{stats?.pendingVideos || 0}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-300">Videos Processed:</span>
                        <span className="text-white font-medium">{stats?.processedVideos || 0}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-300">Videos with Errors:</span>
                        <span className="text-white font-medium">{stats?.errorVideos || 0}</span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h4 className="text-lg font-semibold text-white">Transcript Services</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-300">Domestic (YouTube API):</span>
                        <span className="text-white font-medium">{stats?.domesticTranscripts || 0}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-300">Third-Party Services:</span>
                        <span className="text-white font-medium">{stats?.thirdPartyTranscripts || 0}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-300">Success Rate:</span>
                        <span className="text-white font-medium">{stats?.successRate.toFixed(1) || 0}%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="alerts" className="space-y-4">
            <Card className="bg-slate-800/80 backdrop-blur border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">System Alerts</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats && stats.errorVideos > 0 && (
                    <div className="flex items-center gap-3 p-3 bg-red-900/20 border border-red-500 rounded-lg">
                      <AlertTriangle className="h-5 w-5 text-red-400" />
                      <div>
                        <div className="text-sm font-medium text-red-400">
                          {stats.errorVideos} videos failed processing
                        </div>
                        <div className="text-xs text-red-300">
                          Check error logs for details
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {apiKeys.some(key => key.daily_quota_used > 8000) && (
                    <div className="flex items-center gap-3 p-3 bg-yellow-900/20 border border-yellow-500 rounded-lg">
                      <AlertTriangle className="h-5 w-5 text-yellow-400" />
                      <div>
                        <div className="text-sm font-medium text-yellow-400">
                          API quota usage high
                        </div>
                        <div className="text-xs text-yellow-300">
                          Consider adding more API keys
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {stats && stats.totalCost > 1 && (
                    <div className="flex items-center gap-3 p-3 bg-blue-900/20 border border-blue-500 rounded-lg">
                      <DollarSign className="h-5 w-5 text-blue-400" />
                      <div>
                        <div className="text-sm font-medium text-blue-400">
                          Third-party costs: ${stats.totalCost.toFixed(4)}
                        </div>
                        <div className="text-xs text-blue-300">
                          Monitor usage to control costs
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {(!stats || stats.totalVideos === 0) && (
                    <div className="text-center py-8 text-slate-400">
                      No active alerts
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default SystemMonitor;
