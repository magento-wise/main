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
import { BulkSelectionProvider } from '@/contexts/BulkSelectionContext';
import { BulkActionBar } from '@/components/bulk/BulkActionBar';
import { BulkSelectionCheckbox, BulkSelectAllCheckbox } from '@/components/bulk/BulkSelectionCheckbox';
import { useBulkActions } from '@/hooks/useBulkActions';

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

const PublishingQueueContent = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [queueItems, setQueueItems] = useState<PublishingQueueItem[]>([]);
  const [stats, setStats] = useState<PublishingStats>({
    total_ready: 0,
    total_scheduled: 0,
    published_today: 0,
    next_publication: null
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('queue');
  const [publishingMode, setPublishingMode] = useState('manual');
  const { bulkApprove, bulkReject, bulkDelete } = useBulkActions('publishing');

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
          article:articles(id, title, content, customer_id, status, workflow_stage, created_at, final_approval_at, scheduled_publish_date, auto_publish_enabled, featured_image_url)
        `)
        .eq('user_id', user?.id)
        .order('scheduled_date', { ascending: true });

      if (error) throw error;
      setQueueItems((data || []).map(item => ({
        ...item,
        article: {
          ...item.article,
          video_title: item.article.title // Use title as fallback for video_title
        }
      })));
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
    } catch (error) {
      console.error('Error publishing articles:', error);
      toast({
        title: "Error",
        description: "Failed to start publishing",
        variant: "destructive"
      });
    }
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
    } catch (error) {
      console.error('Error removing from queue:', error);
      toast({
        title: "Error",
        description: "Failed to remove from queue",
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
      <div className="min-h-screen bg-background p-4">
        <div className="flex items-center justify-center h-32">
          <div className="text-muted-foreground text-sm">Loading publishing queue...</div>
        </div>
      </div>
    );
  }

  const allQueueIds = queueItems.map(item => item.id);

  return (
    <div className="min-h-screen bg-background p-4">
      {/* Header Section */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-normal text-gray-200">
              Publishing Queue ({queueItems.length})
            </h1>
            {queueItems.length > 0 && (
              <BulkSelectAllCheckbox allIds={allQueueIds} />
            )}
          </div>
          
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" className="text-gray-400 hover:text-gray-200 h-8 px-3">
              <Settings className="w-3 h-3 mr-1" />
              Settings
            </Button>
            <Button variant="ghost" size="sm" className="text-gray-400 hover:text-gray-200 h-8 px-3">
              <Calendar className="w-3 h-3 mr-1" />
              Schedule
            </Button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-4 gap-3 mb-4">
          <div className="bg-card border border-border rounded p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Ready</p>
                <p className="text-sm font-medium text-foreground">{stats.total_ready}</p>
              </div>
              <CheckCircle className="w-4 h-4 text-muted-foreground" />
            </div>
          </div>
          
          <div className="bg-card border border-border rounded p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Scheduled</p>
                <p className="text-sm font-medium text-foreground">{stats.total_scheduled}</p>
              </div>
              <Clock className="w-4 h-4 text-muted-foreground" />
            </div>
          </div>
          
          <div className="bg-card border border-border rounded p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Today</p>
                <p className="text-sm font-medium text-foreground">{stats.published_today}</p>
              </div>
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
            </div>
          </div>

          <div className="bg-card border border-border rounded p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Next</p>
                <p className="text-xs text-foreground">
                  {stats.next_publication ? formatDate(stats.next_publication) : 'None'}
                </p>
              </div>
              <Target className="w-4 h-4 text-muted-foreground" />
            </div>
          </div>
        </div>
      </div>


      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-3">
        <TabsList className="bg-muted h-8">
          <TabsTrigger value="queue" className="text-xs h-6 px-3">
            Queue
          </TabsTrigger>
          <TabsTrigger value="smart-scheduler" className="text-xs h-6 px-3">
            Smart
          </TabsTrigger>
          <TabsTrigger value="calendar" className="text-xs h-6 px-3">
            Calendar
          </TabsTrigger>
          <TabsTrigger value="timeline" className="text-xs h-6 px-3">
            Timeline
          </TabsTrigger>
          <TabsTrigger value="frequency" className="text-xs h-6 px-3">
            Rules
          </TabsTrigger>
          <TabsTrigger value="analytics" className="text-xs h-6 px-3">
            Analytics
          </TabsTrigger>
          <TabsTrigger value="settings" className="text-xs h-6 px-3">
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="queue" className="space-y-2">
          {queueItems.length === 0 ? (
            <div className="bg-card border border-border rounded p-6 text-center">
              <div className="text-muted-foreground">
                <Upload className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">No articles in queue</p>
                <p className="text-xs mt-1">Articles appear here after final approval.</p>
              </div>
            </div>
          ) : (
            queueItems.map((item) => (
              <div key={item.id} className="bg-card border border-border rounded p-3 hover:bg-muted/50">
                <div className="flex items-start gap-3">
                  <BulkSelectionCheckbox 
                    itemId={item.id} 
                    variant="list"
                    className="flex-shrink-0 mt-0.5"
                  />
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-normal text-foreground mb-1 line-clamp-1">
                          {item.article.title}
                        </h3>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span>Source: {item.article.video_title}</span>
                          <span>Added: {formatDate(item.created_at)}</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 ml-2">
                        {getStatusBadge(item.status)}
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          className="text-muted-foreground hover:text-destructive h-6 w-6 p-0"
                          onClick={() => handleRemoveFromQueue([item.id])}
                          title="Remove from queue"
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>Scheduled: {formatDate(item.scheduled_date)}</span>
                        <span>Method: {item.publish_method}</span>
                      </div>
                      
                      <div className="flex items-center gap-1">
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="h-6 px-2 text-xs"
                          onClick={() => handlePublishNow([item.id])}
                        >
                          <Upload className="w-3 h-3 mr-1" />
                          Publish
                        </Button>
                        <Button size="sm" variant="ghost" className="h-6 px-2 text-xs text-muted-foreground">
                          <Clock className="w-3 h-3 mr-1" />
                          Schedule
                        </Button>
                        <Button size="sm" variant="ghost" className="h-6 px-2 text-xs text-muted-foreground">
                          <Edit className="w-3 h-3 mr-1" />
                          Edit
                        </Button>
                        <Button size="sm" variant="ghost" className="h-6 px-2 text-xs text-muted-foreground">
                          <Eye className="w-3 h-3 mr-1" />
                          Preview
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </TabsContent>

        {/* Bulk Action Bar */}
        <BulkActionBar
          stage="Publishing Queue"
          onApprove={bulkApprove} // This will publish now
          onReject={bulkReject}   // This will cancel from queue
          onDelete={bulkDelete}   // This will delete from queue
          showMoveToNext={false}
        />

        <TabsContent value="smart-scheduler">
          <SmartScheduler 
            selectedArticles={[]}
            onScheduleComplete={() => {
              fetchPublishingQueue();
              fetchStats();
              setActiveTab('queue');
            }}
            userId={user?.id || ''}
          />
        </TabsContent>

        <TabsContent value="calendar">
          <div className="bg-card border border-border rounded p-6 text-center">
            <Calendar className="w-8 h-8 mx-auto mb-2 text-muted-foreground opacity-40" />
            <p className="text-sm font-normal text-foreground mb-1">Calendar View</p>
            <p className="text-xs text-muted-foreground">Publishing calendar will be implemented here.</p>
          </div>
        </TabsContent>

        <TabsContent value="analytics">
          <div className="bg-card border border-border rounded p-6 text-center">
            <BarChart3 className="w-8 h-8 mx-auto mb-2 text-muted-foreground opacity-40" />
            <p className="text-sm font-normal text-foreground mb-1">Publishing Analytics</p>
            <p className="text-xs text-muted-foreground">Analytics and performance metrics will be shown here.</p>
          </div>
        </TabsContent>

        <TabsContent value="settings">
          <div className="bg-card border border-border rounded p-6 text-center">
            <Settings className="w-8 h-8 mx-auto mb-2 text-muted-foreground opacity-40" />
            <p className="text-sm font-normal text-foreground mb-1">Publishing Settings</p>
            <p className="text-xs text-muted-foreground">WordPress configuration and publishing rules.</p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

const PublishingQueue = () => {
  return (
    <BulkSelectionProvider>
      <PublishingQueueContent />
    </BulkSelectionProvider>
  );
};

export default PublishingQueue;