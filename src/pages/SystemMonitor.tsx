import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/AppSidebar';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { 
  RefreshCw,
  Youtube,
  FileText,
  AlertTriangle
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';

// Import the new components
import { ApiKeyManagement } from '@/components/system-monitor/ApiKeyManagement';
import { StatsOverview } from '@/components/system-monitor/StatsOverview';
import { QueueTab } from '@/components/system-monitor/QueueTab';
import { ArticlesTab } from '@/components/system-monitor/ArticlesTab';
import { ChannelsTab } from '@/components/system-monitor/ChannelsTab';
import { SettingsTab } from '@/components/system-monitor/SettingsTab';

interface QueueItem {
  id: string;
  video_title: string | null;
  channel: string | null;
  status: string | null;
  priority: number | null;
  created_at: string;
  scheduled_for: string;
  retry_count: number | null;
  video_id: string | null;
  client_id: string | null;
  transcript: string;
  video_url: string | null;
  topic: string | null;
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
  const { user } = useAuth();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isTriggering, setIsTriggering] = useState({ youtube: false, articles: false });
  const [resettingWordPress, setResettingWordPress] = useState(false);

  // Check if current user is the owner
  const isOwner = user?.email === 'yacov@ygl.co.il';

  // Fetch content queue
  const { data: queueData, isLoading: queueLoading, refetch: refetchQueue, error: queueError } = useQuery({
    queryKey: ['contentQueue'],
    queryFn: async () => {
      console.log('=== Fetching content queue data ===');
      
      try {
        const { data, error, count } = await supabase
          .from('content_queue')
          .select('*', { count: 'exact' })
          .order('created_at', { ascending: false })
          .limit(50);
        
        console.log('Raw Supabase response:');
        console.log('- data:', data);
        console.log('- error:', error);
        console.log('- count:', count);
        console.log('- data type:', typeof data);
        console.log('- data is array:', Array.isArray(data));
        
        if (error) {
          console.error('❌ Content queue fetch error:', error);
          throw error;
        }
        
        if (data) {
          console.log('✅ Content queue data fetched successfully');
          console.log('- Items count:', data.length);
          if (data.length > 0) {
            console.log('- First item:', data[0]);
            console.log('- First item columns:', Object.keys(data[0]));
          }
        } else {
          console.log('⚠️ No data returned from content_queue');
        }
        
        return data as QueueItem[];
      } catch (fetchError) {
        console.error('❌ Exception during content queue fetch:', fetchError);
        throw fetchError;
      }
    },
    refetchInterval: 10000, // Refresh every 10 seconds
    retry: 3,
    retryDelay: 1000
  });

  // Log the final state
  console.log('=== Final SystemMonitor state ===');
  console.log('queueLoading:', queueLoading);
  console.log('queueData:', queueData);
  console.log('queueError:', queueError);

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

  const resetAllWordPressConnections = async () => {
    if (!isOwner) return;

    setResettingWordPress(true);
    try {
      // Reset all WordPress connections for all customers
      const { error } = await supabase
        .from('customers')
        .update({
          wordpress_url: null,
          wordpress_username: null,
          wordpress_password: null,
          wordpress_default_category: null,
          publishing_mode: 'manual',
          automation_status: 'inactive',
          updated_at: new Date().toISOString()
        })
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Update all customers

      if (error) throw error;

      toast({
        title: "All WordPress Connections Reset",
        description: "All customer WordPress connections have been cleared system-wide.",
      });

    } catch (error: any) {
      console.error('Error resetting all WordPress connections:', error);
      toast({
        title: "Error resetting connections",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setResettingWordPress(false);
    }
  };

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

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          <header className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-md flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-white hover:bg-white/10" />
              <div>
                <h1 className="text-2xl font-bold text-white">System Monitor</h1>
                <p className="text-sm text-gray-300">Monitor YouTube processing and article generation</p>
              </div>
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
          </header>

          <main className="flex-1 p-6">
            <div className="max-w-7xl mx-auto space-y-6">
              {/* YouTube API Key Setup */}
              <ApiKeyManagement />

              {/* Owner-only WordPress Reset Section */}
              {isOwner && (
                <Card className="bg-red-500/10 backdrop-blur-md border-red-500/20">
                  <CardHeader>
                    <CardTitle className="text-red-400 flex items-center">
                      <AlertTriangle className="w-5 h-5 mr-2" />
                      🔧 Owner Controls - WordPress Reset
                    </CardTitle>
                    <CardDescription className="text-red-300">
                      System-wide WordPress connection management (Owner Only)
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Alert className="bg-red-500/10 border-red-500/20 mb-4">
                      <AlertTriangle className="h-4 w-4 text-red-400" />
                      <AlertDescription className="text-red-300">
                        <div className="font-semibold">⚠️ Warning: System-wide Action</div>
                        <div className="text-sm mt-1">
                          This will reset ALL customer WordPress connections across the entire system. 
                          All customers will need to reconfigure their WordPress settings.
                        </div>
                      </AlertDescription>
                    </Alert>
                    
                    <Button
                      onClick={resetAllWordPressConnections}
                      disabled={resettingWordPress}
                      variant="destructive"
                      className="bg-red-600 hover:bg-red-700"
                    >
                      {resettingWordPress ? 'Resetting All Connections...' : 'Reset All WordPress Connections'}
                    </Button>
                  </CardContent>
                </Card>
              )}

              {/* Stats Overview */}
              <StatsOverview 
                queueData={queueData}
                channelsCount={channelsData?.length || 0}
              />

              {/* Main Content */}
              <Tabs defaultValue="queue" className="space-y-6">
                <TabsList className="grid w-full grid-cols-4 bg-white/10">
                  <TabsTrigger value="queue" className="text-white data-[state=active]:bg-purple-600">
                    Content Queue ({queueData?.length || 0})
                  </TabsTrigger>
                  <TabsTrigger value="articles" className="text-white data-[state=active]:bg-purple-600">
                    Recent Articles
                  </TabsTrigger>
                  <TabsTrigger value="channels" className="text-white data-[state=active]:bg-purple-600">
                    YouTube Channels
                  </TabsTrigger>
                  <TabsTrigger value="settings" className="text-white data-[state=active]:bg-purple-600">
                    Settings
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="queue">
                  <QueueTab 
                    queueData={queueData} 
                    queueLoading={queueLoading}
                    onRefresh={refetchQueue}
                  />
                </TabsContent>

                <TabsContent value="articles">
                  <ArticlesTab articlesData={articlesData} articlesLoading={articlesLoading} />
                </TabsContent>

                <TabsContent value="channels">
                  <ChannelsTab channelsData={channelsData} channelsLoading={channelsLoading} />
                </TabsContent>

                <TabsContent value="settings">
                  <SettingsTab />
                </TabsContent>
              </Tabs>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default SystemMonitor;
