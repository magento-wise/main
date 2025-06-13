
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { 
  Activity, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Play, 
  RefreshCw,
  Youtube,
  FileText,
  Database
} from 'lucide-react';

interface QueueItem {
  id: string;
  video_title: string;
  channel: string;
  status: string;
  priority: number;
  created_at: string;
  scheduled_for: string;
  retry_count: number;
}

interface Article {
  id: string;
  title: string;
  status: string;
  created_at: string;
  customer_id: string;
  channel_name: string;
}

const SystemMonitor = () => {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isTriggering, setIsTriggering] = useState({ youtube: false, articles: false });

  // Fetch content queue
  const { data: queueData, isLoading: queueLoading, refetch: refetchQueue } = useQuery({
    queryKey: ['contentQueue'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('content_queue')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      
      if (error) throw error;
      return data as QueueItem[];
    },
    refetchInterval: 10000 // Refresh every 10 seconds
  });

  // Fetch recent articles
  const { data: articlesData, isLoading: articlesLoading, refetch: refetchArticles } = useQuery({
    queryKey: ['recentArticles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);
      
      if (error) throw error;
      return data as Article[];
    },
    refetchInterval: 15000 // Refresh every 15 seconds
  });

  // Fetch YouTube channels
  const { data: channelsData, isLoading: channelsLoading } = useQuery({
    queryKey: ['youtubeChannels'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('youtube_channels')
        .select('*')
        .eq('active_status', true);
      
      if (error) throw error;
      return data;
    }
  });

  const handleRefreshAll = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([refetchQueue(), refetchArticles()]);
      toast({
        title: "Refreshed",
        description: "All data has been refreshed"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to refresh data",
        variant: "destructive"
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const triggerYouTubeMonitoring = async () => {
    setIsTriggering(prev => ({ ...prev, youtube: true }));
    
    try {
      console.log('🎬 Triggering YouTube monitoring...');
      
      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: { timestamp: new Date().toISOString() }
      });

      if (error) {
        console.error('YouTube monitoring error:', error);
        throw error;
      }

      console.log('YouTube monitoring response:', data);

      toast({
        title: "Success",
        description: data?.message || "YouTube monitoring triggered successfully"
      });
      
      // Refresh the queue data to show new items
      refetchQueue();
    } catch (error: any) {
      console.error('Failed to trigger YouTube monitoring:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to trigger YouTube monitoring",
        variant: "destructive"
      });
    } finally {
      setIsTriggering(prev => ({ ...prev, youtube: false }));
    }
  };

  const triggerArticleGeneration = async () => {
    setIsTriggering(prev => ({ ...prev, articles: true }));
    
    try {
      console.log('📝 Triggering article generation...');
      
      const { data, error } = await supabase.functions.invoke('generate-articles', {
        body: { timestamp: new Date().toISOString() }
      });

      if (error) {
        console.error('Article generation error:', error);
        throw error;
      }

      console.log('Article generation response:', data);

      toast({
        title: "Success",
        description: data?.message || "Article generation triggered successfully"
      });
      
      // Refresh both queue and articles data
      refetchQueue();
      refetchArticles();
    } catch (error: any) {
      console.error('Failed to trigger article generation:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to trigger article generation",
        variant: "destructive"
      });
    } finally {
      setIsTriggering(prev => ({ ...prev, articles: false }));
    }
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      'pending': 'bg-yellow-500/20 text-yellow-400',
      'processing': 'bg-blue-500/20 text-blue-400',
      'completed': 'bg-green-500/20 text-green-400',
      'error': 'bg-red-500/20 text-red-400',
      'draft': 'bg-purple-500/20 text-purple-400',
      'published': 'bg-green-500/20 text-green-400'
    };
    return colors[status] || 'bg-gray-500/20 text-gray-400';
  };

  const queueStats = queueData ? {
    pending: queueData.filter(item => item.status === 'pending').length,
    processing: queueData.filter(item => item.status === 'processing').length,
    completed: queueData.filter(item => item.status === 'completed').length,
    error: queueData.filter(item => item.status === 'error').length,
    total: queueData.length
  } : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">System Monitor</h1>
            <p className="text-gray-300">Monitor YouTube processing and article generation</p>
          </div>
          <div className="flex space-x-3">
            <Button
              onClick={triggerYouTubeMonitoring}
              disabled={isTriggering.youtube}
              className="bg-red-600 hover:bg-red-700 disabled:opacity-50"
            >
              {isTriggering.youtube ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Youtube className="w-4 h-4 mr-2" />
              )}
              {isTriggering.youtube ? 'Triggering...' : 'Trigger YouTube Monitor'}
            </Button>
            <Button
              onClick={triggerArticleGeneration}
              disabled={isTriggering.articles}
              className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50"
            >
              {isTriggering.articles ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <FileText className="w-4 h-4 mr-2" />
              )}
              {isTriggering.articles ? 'Generating...' : 'Generate Articles'}
            </Button>
            <Button
              onClick={handleRefreshAll}
              disabled={isRefreshing}
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Pending</CardTitle>
              <Clock className="h-4 w-4 text-yellow-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {queueStats?.pending || 0}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Processing</CardTitle>
              <Activity className="h-4 w-4 text-blue-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {queueStats?.processing || 0}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Completed</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {queueStats?.completed || 0}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Errors</CardTitle>
              <AlertCircle className="h-4 w-4 text-red-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {queueStats?.error || 0}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Channels</CardTitle>
              <Database className="h-4 w-4 text-purple-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {channelsData?.length || 0}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="queue" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 bg-white/10">
            <TabsTrigger value="queue" className="text-white data-[state=active]:bg-purple-600">
              Content Queue
            </TabsTrigger>
            <TabsTrigger value="articles" className="text-white data-[state=active]:bg-purple-600">
              Recent Articles
            </TabsTrigger>
            <TabsTrigger value="channels" className="text-white data-[state=active]:bg-purple-600">
              YouTube Channels
            </TabsTrigger>
          </TabsList>

          <TabsContent value="queue">
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Content Processing Queue</CardTitle>
                <CardDescription className="text-gray-300">
                  Videos being processed for article generation
                </CardDescription>
              </CardHeader>
              <CardContent>
                {queueLoading ? (
                  <div className="text-center py-8 text-gray-400">Loading queue...</div>
                ) : queueData && queueData.length > 0 ? (
                  <div className="space-y-3">
                    {queueData.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <Badge className={getStatusBadge(item.status)}>
                              {item.status}
                            </Badge>
                            <div>
                              <p className="text-white font-medium">
                                {item.video_title || 'Untitled'}
                              </p>
                              <p className="text-gray-400 text-sm">
                                {item.channel} • Priority: {item.priority}
                                {item.retry_count > 0 && ` • Retries: ${item.retry_count}`}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="text-right text-sm text-gray-400">
                          <p>Created: {new Date(item.created_at).toLocaleString()}</p>
                          <p>Scheduled: {new Date(item.scheduled_for).toLocaleString()}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-400">No items in queue</div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="articles">
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Recent Articles</CardTitle>
                <CardDescription className="text-gray-300">
                  Latest generated articles
                </CardDescription>
              </CardHeader>
              <CardContent>
                {articlesLoading ? (
                  <div className="text-center py-8 text-gray-400">Loading articles...</div>
                ) : articlesData && articlesData.length > 0 ? (
                  <div className="space-y-3">
                    {articlesData.map((article) => (
                      <div
                        key={article.id}
                        className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <Badge className={getStatusBadge(article.status)}>
                              {article.status}
                            </Badge>
                            <div>
                              <p className="text-white font-medium">{article.title}</p>
                              <p className="text-gray-400 text-sm">
                                {article.channel_name || 'Unknown Channel'}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="text-right text-sm text-gray-400">
                          <p>{new Date(article.created_at).toLocaleString()}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-400">No articles found</div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="channels">
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Active YouTube Channels</CardTitle>
                <CardDescription className="text-gray-300">
                  Channels being monitored for new content
                </CardDescription>
              </CardHeader>
              <CardContent>
                {channelsLoading ? (
                  <div className="text-center py-8 text-gray-400">Loading channels...</div>
                ) : channelsData && channelsData.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {channelsData.map((channel) => (
                      <div
                        key={channel.id}
                        className="p-4 bg-white/5 rounded-lg border border-white/10"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="text-white font-medium">{channel.channel_name}</h3>
                          <Badge variant={channel.monitoring_enabled ? "default" : "secondary"}>
                            {channel.monitoring_enabled ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                        <p className="text-gray-400 text-sm mb-2">
                          Subscribers: {channel.subscriber_count?.toLocaleString() || 'Unknown'}
                        </p>
                        <p className="text-gray-400 text-sm">
                          Articles Generated: {channel.articles_generated || 0}
                        </p>
                        <p className="text-gray-400 text-sm">
                          Last Checked: {new Date(channel.last_checked_at).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-400">No active channels</div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default SystemMonitor;
