
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Play, 
  Pause, 
  Settings, 
  Key, 
  Youtube, 
  FileText, 
  BarChart3,
  AlertCircle,
  CheckCircle,
  Clock,
  RefreshCw
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

const YouTubeSystem = () => {
  const [newApiKey, setNewApiKey] = useState('');
  const queryClient = useQueryClient();

  // Fetch system status
  const { data: systemConfig, isLoading: configLoading } = useQuery({
    queryKey: ['system-config'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('system_config')
        .select('*')
        .single();
      
      if (error) throw error;
      return data;
    }
  });

  // Fetch API keys status
  const { data: apiKeys, isLoading: keysLoading } = useQuery({
    queryKey: ['youtube-api-keys'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('youtube_api_keys')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    }
  });

  // Fetch recent activity
  const { data: recentQueue, isLoading: queueLoading } = useQuery({
    queryKey: ['recent-content-queue'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('content_queue')
        .select(`
          *,
          customers!inner(full_name, email)
        `)
        .order('created_at', { ascending: false })
        .limit(10);
      
      if (error) throw error;
      return data;
    }
  });

  // Mutation to add API key
  const addApiKeyMutation = useMutation({
    mutationFn: async (apiKey: string) => {
      const { data, error } = await supabase
        .from('youtube_api_keys')
        .insert({ api_key: apiKey })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      setNewApiKey('');
      queryClient.invalidateQueries({ queryKey: ['youtube-api-keys'] });
      toast({
        title: "API Key Added",
        description: "YouTube API key has been added successfully."
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Mutation to trigger monitoring
  const triggerMonitoringMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/youtube-monitor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to trigger monitoring');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recent-content-queue'] });
      toast({
        title: "Monitoring Triggered",
        description: "YouTube channel monitoring has been started."
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Mutation to generate articles
  const generateArticlesMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/generate-articles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to generate articles');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recent-content-queue'] });
      toast({
        title: "Article Generation Started",
        description: "AI article generation process has been initiated."
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      case 'processing':
        return <Badge variant="default"><RefreshCw className="w-3 h-3 mr-1 animate-spin" />Processing</Badge>;
      case 'completed':
        return <Badge variant="default" className="bg-green-600"><CheckCircle className="w-3 h-3 mr-1" />Completed</Badge>;
      case 'error':
        return <Badge variant="destructive"><AlertCircle className="w-3 h-3 mr-1" />Error</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (configLoading || keysLoading || queueLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="w-6 h-6 animate-spin mr-2" />
        Loading YouTube system...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">YouTube Content System</h2>
          <p className="text-gray-300">Monitor channels and generate articles automatically</p>
        </div>
        
        <div className="flex gap-2">
          <Button
            onClick={() => triggerMonitoringMutation.mutate()}
            disabled={triggerMonitoringMutation.isPending}
            className="bg-red-600 hover:bg-red-700"
          >
            {triggerMonitoringMutation.isPending ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Youtube className="w-4 h-4 mr-2" />
            )}
            Monitor Channels
          </Button>
          
          <Button
            onClick={() => generateArticlesMutation.mutate()}
            disabled={generateArticlesMutation.isPending}
            className="bg-purple-600 hover:bg-purple-700"
          >
            {generateArticlesMutation.isPending ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <FileText className="w-4 h-4 mr-2" />
            )}
            Generate Articles
          </Button>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="bg-white/10">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="api-keys">API Keys</TabsTrigger>
          <TabsTrigger value="queue">Content Queue</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-white/5 border-white/10">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-300">System Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center">
                  {systemConfig?.enable_auto_monitoring ? (
                    <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-500 mr-2" />
                  )}
                  <span className="text-white">
                    {systemConfig?.enable_auto_monitoring ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white/5 border-white/10">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-300">Active API Keys</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">
                  {apiKeys?.filter(key => key.is_active).length || 0}
                </div>
                <p className="text-xs text-gray-400">
                  Total: {apiKeys?.length || 0}
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white/5 border-white/10">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-300">Pending Items</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">
                  {recentQueue?.filter(item => item.status === 'pending').length || 0}
                </div>
                <p className="text-xs text-gray-400">
                  In queue
                </p>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Recent Activity</CardTitle>
              <CardDescription className="text-gray-300">
                Latest content queue items
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentQueue?.slice(0, 5).map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                    <div className="flex-1">
                      <h4 className="text-white font-medium truncate">{item.video_title}</h4>
                      <p className="text-sm text-gray-400">{item.channel} • {item.customers?.full_name}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(item.status)}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="api-keys" className="space-y-4">
          <Card className="bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle className="text-white">YouTube API Keys</CardTitle>
              <CardDescription className="text-gray-300">
                Manage YouTube Data API keys for monitoring channels
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter YouTube API key"
                  value={newApiKey}
                  onChange={(e) => setNewApiKey(e.target.value)}
                  className="bg-white/10 border-white/20 text-white"
                />
                <Button
                  onClick={() => addApiKeyMutation.mutate(newApiKey)}
                  disabled={!newApiKey || addApiKeyMutation.isPending}
                >
                  <Key className="w-4 h-4 mr-2" />
                  Add Key
                </Button>
              </div>

              <div className="space-y-2">
                {apiKeys?.map((key) => (
                  <div key={key.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                    <div className="flex-1">
                      <p className="text-white font-mono">
                        {key.api_key.substring(0, 10)}...{key.api_key.substring(key.api_key.length - 4)}
                      </p>
                      <p className="text-sm text-gray-400">
                        Usage: {key.daily_quota_used}/{key.daily_quota_limit} • 
                        Errors: {key.error_count}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {key.is_active ? (
                        <Badge variant="default" className="bg-green-600">Active</Badge>
                      ) : (
                        <Badge variant="destructive">Inactive</Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="queue" className="space-y-4">
          <Card className="bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Content Processing Queue</CardTitle>
              <CardDescription className="text-gray-300">
                Monitor video processing and article generation
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentQueue?.map((item) => (
                  <div key={item.id} className="p-4 bg-white/5 rounded-lg">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="text-white font-medium">{item.video_title}</h4>
                        <p className="text-sm text-gray-400 mt-1">
                          {item.channel} • {item.customers?.full_name}
                        </p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                          <span>Priority: {item.priority}</span>
                          <span>Views: {item.video_views?.toLocaleString()}</span>
                          {item.transcript_quality_score && (
                            <span>Quality: {(item.transcript_quality_score * 100).toFixed(0)}%</span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        {getStatusBadge(item.status)}
                        <span className="text-xs text-gray-500">
                          {new Date(item.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    
                    {item.error_details && Object.keys(item.error_details).length > 0 && (
                      <Alert className="mt-3 bg-red-900/20 border-red-500/20">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription className="text-red-200">
                          {(item.error_details as any)?.message || 'Processing error occurred'}
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card className="bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle className="text-white">System Configuration</CardTitle>
              <CardDescription className="text-gray-300">
                Configure automated monitoring and processing settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-300">Monitoring Interval</label>
                  <p className="text-white">{systemConfig?.monitoring_interval_hours || 6} hours</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-300">Max Concurrent Processing</label>
                  <p className="text-white">{systemConfig?.max_concurrent_processing || 5} items</p>
                </div>
              </div>
              
              <Alert className="bg-blue-900/20 border-blue-500/20">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-blue-200">
                  The system automatically monitors YouTube channels every {systemConfig?.monitoring_interval_hours || 6} hours 
                  and processes content based on customer preferences and priority settings.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default YouTubeSystem;
