import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { 
  Calendar,
  Clock,
  Settings,
  Eye,
  Edit,
  Trash2,
  Upload,
  Play,
  Pause,
  BarChart3,
  CheckSquare,
  Square,
  Filter,
  Download,
  Globe,
  User,
  Folder,
  Tag,
  AlertCircle,
  CheckCircle,
  RotateCcw,
  Zap,
  Target,
  TrendingUp,
  X
} from 'lucide-react';
import PublishingCalendar from './PublishingCalendar';
import PublishingTimeline from './PublishingTimeline';
import FrequencyScheduler from './FrequencyScheduler';
import PublishingAnalytics from './PublishingAnalytics';
import SmartScheduler from './SmartScheduler';

interface PublishingQueueArticle {
  id: string;
  title: string;
  content: string;
  customer_id: string;
  status: string;
  workflow_stage: string;
  created_at: string;
  final_approval_at: string;
  scheduled_publish_date: string | null;
  auto_publish_enabled: boolean;
  video_title: string; // Updated to use video_title from view
  featured_image_url?: string | null; // Made optional
}

interface PublishingQueueItem {
  id: string;
  article_id: string;
  customer_id: string;
  user_id: string;
  scheduled_date: string;
  publish_method: string;
  status: string;
  created_at: string;
  updated_at: string;
  wordpress_settings: any;
  article: PublishingQueueArticle;
}

interface PublishingStats {
  total_ready: number;
  total_scheduled: number;
  published_today: number;
  next_publication: string | null;
}

const PublishingQueue = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [queueItems, setQueueItems] = useState<PublishingQueueItem[]>([]);
  const [stats, setStats] = useState<PublishingStats>({
    total_ready: 0,
    total_scheduled: 0,
    published_today: 0,
    next_publication: null
  });
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('queue');
  const [publishingMode, setPublishingMode] = useState('manual');

  useEffect(() => {
    if (user) {
      fetchPublishingQueue();
      fetchStats();
    }
  }, [user]);

  const fetchPublishingQueue = async () => {
    try {
      const { data, error } = await supabase
        .from('publishing_queue')
        .select(`
          *,
          article:articles_with_video_info(*)
        `)
        .eq('user_id', user?.id)
        .order('scheduled_date', { ascending: true });

      if (error) throw error;
      setQueueItems(data || []);
    } catch (error) {
      console.error('Error fetching publishing queue:', error);
      toast({
        title: "Error",
        description: "Failed to load publishing queue",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      // Get ready to publish count
      const { count: readyCount } = await supabase
        .from('publishing_queue')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user?.id)
        .eq('status', 'pending');

      // Get scheduled count
      const { count: scheduledCount } = await supabase
        .from('publishing_queue')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user?.id)
        .in('status', ['pending', 'scheduled']);

      // Get published today count
      const today = new Date().toISOString().split('T')[0];
      const { count: publishedToday } = await supabase
        .from('publishing_queue')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user?.id)
        .eq('status', 'published')
        .gte('published_at', today);

      // Get next publication
      const { data: nextPub } = await supabase
        .from('publishing_queue')
        .select('scheduled_date')
        .eq('user_id', user?.id)
        .eq('status', 'pending')
        .order('scheduled_date', { ascending: true })
        .limit(1)
        .single();

      setStats({
        total_ready: readyCount || 0,
        total_scheduled: scheduledCount || 0,
        published_today: publishedToday || 0,
        next_publication: nextPub?.scheduled_date || null
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleSelectAll = () => {
    if (selectedItems.length === queueItems.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(queueItems.map(item => item.id));
    }
  };

  const handleSelectItem = (itemId: string) => {
    setSelectedItems(prev => 
      prev.includes(itemId) 
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  const handlePublishNow = async (itemIds: string[]) => {
    try {
      const { error } = await supabase
        .from('publishing_queue')
        .update({ 
          status: 'publishing',
          updated_at: new Date().toISOString()
        })
        .in('id', itemIds);

      if (error) throw error;

      toast({
        title: "Publishing Started",
        description: `${itemIds.length} article(s) are being published now.`
      });

      await fetchPublishingQueue();
      await fetchStats();
      setSelectedItems([]);
    } catch (error) {
      console.error('Error publishing articles:', error);
      toast({
        title: "Error",
        description: "Failed to start publishing",
        variant: "destructive"
      });
    }
  };

  const handleScheduleSelected = async () => {
    // Switch to smart scheduler tab
    setActiveTab('smart-scheduler');
  };

  const handleRemoveFromQueue = async (itemIds: string[]) => {
    try {
      const { error } = await supabase
        .from('publishing_queue')
        .delete()
        .in('id', itemIds);

      if (error) throw error;

      toast({
        title: "Removed from Queue",
        description: `${itemIds.length} article(s) removed from publishing queue.`
      });

      await fetchPublishingQueue();
      await fetchStats();
      setSelectedItems([]);
    } catch (error) {
      console.error('Error removing from queue:', error);
      toast({
        title: "Error",
        description: "Failed to remove from queue",
        variant: "destructive"
      });
    }
  };

  const handleRemoveIndividualItem = async (itemId: string, articleTitle: string) => {
    try {
      const { error } = await supabase
        .from('publishing_queue')
        .delete()
        .eq('id', itemId);

      if (error) throw error;

      toast({
        title: "Article Removed",
        description: `"${articleTitle}" has been removed from the publishing queue.`
      });

      await fetchPublishingQueue();
      await fetchStats();
    } catch (error) {
      console.error('Error removing article from queue:', error);
      toast({
        title: "Error",
        description: "Failed to remove article from queue",
        variant: "destructive"
      });
    }
  };

  const handleBatchAction = async (action: 'approve' | 'reject' | 'priority_high' | 'priority_low') => {
    if (selectedItems.length === 0) return;
    
    try {
      const updateData: any = { updated_at: new Date().toISOString() };
      
      switch (action) {
        case 'approve':
          updateData.status = 'approved';
          break;
        case 'reject':
          updateData.status = 'rejected';
          updateData.workflow_stage = 'rejected';
          break;
        case 'priority_high':
          updateData.priority = 'high';
          break;
        case 'priority_low':
          updateData.priority = 'low';
          break;
      }

      const { error } = await supabase
        .from('publishing_queue')
        .update(updateData)
        .in('id', selectedItems);

      if (error) throw error;

      toast({
        title: `Batch ${action.charAt(0).toUpperCase() + action.slice(1)} Complete`,
        description: `Successfully ${action}d ${selectedItems.length} articles.`
      });

      await fetchPublishingQueue();
      await fetchStats();
      setSelectedItems([]);
    } catch (error) {
      console.error(`Batch ${action} error:`, error);
      toast({
        title: "Batch Operation Failed",
        description: `Failed to ${action} selected articles.`,
        variant: "destructive"
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { label: 'Ready', variant: 'default' as const, icon: CheckCircle },
      scheduled: { label: 'Scheduled', variant: 'secondary' as const, icon: Clock },
      publishing: { label: 'Publishing', variant: 'default' as const, icon: Upload },
      published: { label: 'Published', variant: 'default' as const, icon: CheckCircle },
      failed: { label: 'Failed', variant: 'destructive' as const, icon: AlertCircle }
    };

    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-white">Loading publishing queue...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      {/* Header Section */}
      <div className="mb-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2 flex items-center gap-3">
              📊 Publishing Queue ({queueItems.length})
            </h1>
            <p className="text-gray-300 text-lg">Manage and control your content publication</p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3">
            <Button variant="outline" className="border-white/20 text-white hover:bg-white/10">
              <Settings className="w-4 h-4 mr-2" />
              Publishing Settings
            </Button>
            <Button variant="outline" className="border-white/20 text-white hover:bg-white/10">
              <Calendar className="w-4 h-4 mr-2" />
              Schedule View
            </Button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Ready to Publish</p>
                  <p className="text-2xl font-bold text-white">{stats.total_ready}</p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-400" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Scheduled</p>
                  <p className="text-2xl font-bold text-white">{stats.total_scheduled}</p>
                </div>
                <Clock className="w-8 h-8 text-blue-400" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Published Today</p>
                  <p className="text-2xl font-bold text-white">{stats.published_today}</p>
                </div>
                <TrendingUp className="w-8 h-8 text-purple-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Next Publication</p>
                  <p className="text-sm font-medium text-white">
                    {stats.next_publication ? formatDate(stats.next_publication) : 'None scheduled'}
                  </p>
                </div>
                <Target className="w-8 h-8 text-orange-400" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Bulk Actions Toolbar */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10 mb-6">
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleSelectAll}
                className="text-white hover:bg-white/10"
              >
                {selectedItems.length === queueItems.length ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                <span className="ml-2">Select All</span>
              </Button>
              
              {selectedItems.length > 0 && (
                <>
                  <Button 
                    size="sm"
                    onClick={() => handlePublishNow(selectedItems)}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Publish Now ({selectedItems.length})
                  </Button>
                  
                  <Button 
                    size="sm"
                    onClick={handleScheduleSelected}
                    className="bg-purple-600 hover:bg-purple-700 border-purple-500"
                  >
                    <Zap className="w-4 h-4 mr-2" />
                    🧠 Smart Schedule ({selectedItems.length})
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleBatchAction('approve')}
                    className="border-green-500 text-green-400 hover:bg-green-500/10"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Batch Approve ({selectedItems.length})
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleBatchAction('reject')}
                    className="border-red-500 text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Batch Reject ({selectedItems.length})
                  </Button>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-gray-400 text-sm">Publishing Mode:</span>
              <Select value={publishingMode} onValueChange={setPublishingMode}>
                <SelectTrigger className="w-40 bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">🔄 Auto-Publish</SelectItem>
                  <SelectItem value="manual">⏸️ Manual Review</SelectItem>
                  <SelectItem value="scheduled">⏰ Scheduled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-white/5 border-white/10">
          <TabsTrigger value="queue" className="data-[state=active]:bg-white/10 data-[state=active]:text-white">
            📋 Queue List
          </TabsTrigger>
          <TabsTrigger value="smart-scheduler" className="data-[state=active]:bg-white/10 data-[state=active]:text-white">
            🧠 Smart Scheduler
          </TabsTrigger>
          <TabsTrigger value="calendar" className="data-[state=active]:bg-white/10 data-[state=active]:text-white">
            📅 Calendar View
          </TabsTrigger>
          <TabsTrigger value="timeline" className="data-[state=active]:bg-white/10 data-[state=active]:text-white">
            ⏱️ Timeline
          </TabsTrigger>
          <TabsTrigger value="frequency" className="data-[state=active]:bg-white/10 data-[state=active]:text-white">
            🔄 Frequency Rules
          </TabsTrigger>
          <TabsTrigger value="analytics" className="data-[state=active]:bg-white/10 data-[state=active]:text-white">
            📊 Analytics
          </TabsTrigger>
          <TabsTrigger value="settings" className="data-[state=active]:bg-white/10 data-[state=active]:text-white">
            ⚙️ Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="queue" className="space-y-4">
          {queueItems.length === 0 ? (
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardContent className="p-8 text-center">
                <div className="text-gray-400 mb-4">
                  <Upload className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <h3 className="text-xl font-semibold text-white mb-2">No Articles in Queue</h3>
                  <p>Articles will appear here after final approval and banner generation.</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            queueItems.map((item) => (
              <Card key={item.id} className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <Checkbox
                      checked={selectedItems.includes(item.id)}
                      onCheckedChange={() => handleSelectItem(item.id)}
                      className="mt-1"
                    />
                    
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-white mb-1 line-clamp-2">
                            📄 {item.article.title}
                          </h3>
                          <div className="flex items-center gap-4 text-sm text-gray-400 mb-2">
                            <span>🎬 Source: {item.article.video_title}</span>
                            <span>⏱️ Added: {formatDate(item.created_at)}</span>
                            <span>📝 Status: {item.article.workflow_stage}</span>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          {getStatusBadge(item.status)}
                          
                          {/* Individual Remove Button */}
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="text-red-400 hover:text-red-300 hover:bg-red-500/10 p-1"
                            onClick={() => handleRemoveIndividualItem(item.id, item.article.title)}
                            title="Remove from queue"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4 text-sm text-gray-300">
                          <span>⏰ Scheduled: {formatDate(item.scheduled_date)}</span>
                          <span>🎯 Method: {item.publish_method}</span>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Button size="sm" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                            <Upload className="w-4 h-4 mr-1" />
                            Publish Now
                          </Button>
                          <Button size="sm" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                            <Clock className="w-4 h-4 mr-1" />
                            Schedule
                          </Button>
                          <Button size="sm" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                            <Edit className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                          <Button size="sm" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                            <Eye className="w-4 h-4 mr-1" />
                            Preview
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="smart-scheduler">
          <SmartScheduler 
            selectedArticles={selectedItems}
            onScheduleComplete={() => {
              fetchPublishingQueue();
              fetchStats();
              setSelectedItems([]);
              setActiveTab('queue');
            }}
            userId={user?.id || ''}
          />
        </TabsContent>

        <TabsContent value="calendar">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-8 text-center">
              <Calendar className="w-16 h-16 mx-auto mb-4 text-blue-400" />
              <h3 className="text-xl font-semibold text-white mb-2">Calendar View</h3>
              <p className="text-gray-400">Publishing calendar will be implemented here.</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-8 text-center">
              <BarChart3 className="w-16 h-16 mx-auto mb-4 text-purple-400" />
              <h3 className="text-xl font-semibold text-white mb-2">Publishing Analytics</h3>
              <p className="text-gray-400">Detailed analytics and performance metrics will be shown here.</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-8 text-center">
              <Settings className="w-16 h-16 mx-auto mb-4 text-orange-400" />
              <h3 className="text-xl font-semibold text-white mb-2">Publishing Settings</h3>
              <p className="text-gray-400">WordPress configuration and publishing rules will be configured here.</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PublishingQueue;