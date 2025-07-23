import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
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
  X,
  List,
  Grid3X3
} from 'lucide-react';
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
  video_title: string;
  featured_image_url?: string | null;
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

interface PublishingQueueTabProps {
  viewMode: 'list' | 'grid';
}

const PublishingQueueTabContent: React.FC<PublishingQueueTabProps> = ({ viewMode }) => {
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
  const { bulkApprove, bulkReject, bulkDelete } = useBulkActions('publishing');

  useEffect(() => {
    if (user) {
      fetchPublishingQueue();
      fetchStats();
    }
  }, [user]);

  const fetchPublishingQueue = async () => {
    try {
      // Get customer ID first
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user?.id)
        .single();

      if (customerError) throw customerError;

      // Fetch articles that are in publishing queue (workflow_stage = 'publishing' or 'queued_for_publishing')
      const { data, error } = await supabase
        .from('articles_with_video_info')
        .select('*')
        .eq('customer_id', customerData.id)
        .or('workflow_stage.eq.publishing,workflow_stage.eq.queued_for_publishing')
        .order('final_approval_at', { ascending: true });

      if (error) throw error;
      
      // Transform the data to match the expected structure
      const transformedItems = (data || []).map(article => ({
        id: article.id,
        article_id: article.id,
        customer_id: article.customer_id,
        user_id: user?.id,
        scheduled_date: article.scheduled_publish_date || article.final_approval_at || article.created_at,
        publish_method: article.auto_publish_enabled ? 'auto' : 'manual',
        status: 'pending',
        created_at: article.final_approval_at || article.created_at,
        updated_at: article.enhanced_at || article.created_at,
        wordpress_settings: {},
        article: article
      }));
      
      setQueueItems(transformedItems);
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
      // Get customer ID first
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user?.id)
        .single();

      if (customerError) throw customerError;

      // Get ready to publish count (articles in publishing or queued_for_publishing workflow stage)
      const { count: readyCount } = await supabase
        .from('articles')
        .select('*', { count: 'exact', head: true })
        .eq('customer_id', customerData.id)
        .or('workflow_stage.eq.publishing,workflow_stage.eq.queued_for_publishing');

      // Get scheduled count (same as ready for now)
      const scheduledCount = readyCount;

      // Get published today count
      const today = new Date().toISOString().split('T')[0];
      const { count: publishedToday } = await supabase
        .from('articles')
        .select('*', { count: 'exact', head: true })
        .eq('customer_id', customerData.id)
        .eq('workflow_stage', 'published')
        .gte('published_at', today);

      // Get next publication (find articles with scheduled dates)
      const { data: nextPub } = await supabase
        .from('articles')
        .select('scheduled_publish_date, final_approval_at')
        .eq('customer_id', customerData.id)
        .or('workflow_stage.eq.publishing,workflow_stage.eq.queued_for_publishing')
        .not('scheduled_publish_date', 'is', null)
        .order('scheduled_publish_date', { ascending: true })
        .limit(1);

      setStats({
        total_ready: readyCount || 0,
        total_scheduled: scheduledCount || 0,
        published_today: publishedToday || 0,
        next_publication: nextPub?.[0]?.scheduled_publish_date || null
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handlePublishNow = async (itemIds: string[]) => {
    try {
      const { error } = await supabase
        .from('articles')
        .update({ 
          workflow_stage: 'published',
          published_at: new Date().toISOString()
        })
        .in('id', itemIds);

      if (error) throw error;

      toast({
        title: "Publishing Started",
        description: `Started publishing ${itemIds.length} article(s).`
      });

      await fetchPublishingQueue();
      await fetchStats();
    } catch (error) {
      console.error('Error starting publish:', error);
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
        .from('articles')
        .update({ 
          workflow_stage: 'awaiting_final_approval',
          final_approval_at: null
        })
        .in('id', itemIds);

      if (error) throw error;

      toast({
        title: "Removed from Queue",
        description: `${itemIds.length} article(s) moved back to final approval stage.`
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
      <div className="flex items-center justify-center h-64">
        <div className="text-white">Loading publishing queue...</div>
      </div>
    );
  }

  const allQueueIds = queueItems.map(item => item.id);

  return (
    <div className="space-y-4">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Ready to Publish</p>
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
                <p className="text-sm text-gray-400">Total Scheduled</p>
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
                <p className="text-sm text-gray-400">Published Today</p>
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
                <p className="text-sm text-gray-400">Next Publication</p>
                <p className="text-sm font-medium text-white">
                  {stats.next_publication ? formatDate(stats.next_publication) : 'None scheduled'}
                </p>
              </div>
              <Calendar className="w-8 h-8 text-orange-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-white/10 grid w-full grid-cols-4">
          <TabsTrigger value="queue" className="flex items-center gap-2">
            <List className="w-4 h-4" />
            Queue ({queueItems.length})
          </TabsTrigger>
          <TabsTrigger value="calendar" className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Calendar
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            Analytics
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="queue" className="space-y-4">
          {queueItems.length === 0 ? (
            <div className="text-center py-12">
              <Upload className="mx-auto h-12 w-12 text-slate-400 mb-4" />
              <h3 className="text-lg font-medium text-white mb-2">No articles in publishing queue</h3>
              <p className="text-slate-400">Articles approved for publishing will appear here.</p>
            </div>
          ) : (
            <div className={`${viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-4'}`}>
              {queueItems.map((item) => (
                <Card key={item.id} className="w-full bg-gradient-to-br from-[#10182F] to-[#1C2A4A] p-4 rounded-2xl shadow-md border border-white/10 hover:border-white/30 transition">
                  <div className="flex items-start gap-4">
                    <img 
                      src={item.article.featured_image_url || '/placeholder.svg'} 
                      alt="Article Banner" 
                      className="w-24 h-24 rounded-lg object-cover border border-white/10" 
                    />
                    <div className="flex-1">
                      <h3 className="text-white font-semibold text-lg truncate">{item.article.title}</h3>
                      <p className="text-sm text-white/70 truncate">{item.article.video_title}</p>

                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-white/60">
                        <span>Added: {formatDate(item.created_at)}</span>
                        <span>Scheduled: {formatDate(item.scheduled_date)}</span>
                        {getStatusBadge(item.status)}
                      </div>

                      <div className="mt-3 flex gap-2">
                        <Button 
                          size="sm" 
                          variant="secondary"
                          onClick={() => handlePublishNow([item.id])}
                        >
                          Publish Now
                        </Button>
                        <Button size="sm" variant="outline">Reschedule</Button>
                        <Button size="sm" variant="ghost">Preview</Button>
                      </div>
                    </div>
                    <Button 
                      size="icon" 
                      variant="ghost"
                      onClick={() => handleRemoveFromQueue([item.id])}
                    >
                      <X className="w-4 h-4 text-white/50 hover:text-white" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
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

      {/* Bulk Action Bar */}
      {queueItems.length > 0 && (
        <BulkActionBar
          stage="Publishing Queue"
          onApprove={bulkApprove}
          onReject={bulkReject}
          onDelete={bulkDelete}
          showMoveToNext={false}
        />
      )}
    </div>
  );
};

const PublishingQueueTab: React.FC<PublishingQueueTabProps> = ({ viewMode }) => {
  return (
    <BulkSelectionProvider>
      <PublishingQueueTabContent viewMode={viewMode} />
    </BulkSelectionProvider>
  );
};

export default PublishingQueueTab;