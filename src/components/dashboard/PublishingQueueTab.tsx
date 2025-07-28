import React, { useState, useEffect } from 'react';
import { MetricBox } from '@/components/ui/metric-box';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useArticlePublishing } from '@/hooks/useArticlePublishing.ts';
import { CalendarTab } from './publishing/CalendarTab';
import { AnalyticsTab } from './publishing/AnalyticsTab';
import { SettingsTab } from './publishing/SettingsTab';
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
  XCircle,
  List,
  Grid3X3,
  Search,
  ChevronDown,
  MoreHorizontal,
  Bot,
  UserCheck,
  Send,
  Sparkles,
  ArrowUpDown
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
  video_title?: string;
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
  const [filteredItems, setFilteredItems] = useState<PublishingQueueItem[]>([]);
  const [activeFilter, setActiveFilter] = useState<'all' | 'ready' | 'scheduled' | 'published'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'created_at' | 'title' | 'scheduled_date'>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [stats, setStats] = useState<PublishingStats>({
    total_ready: 0,
    total_scheduled: 0,
    published_today: 0,
    next_publication: null
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('queue');
  const [customerId, setCustomerId] = useState<string>('');
  const [hasWordPressCredentials, setHasWordPressCredentials] = useState(false);
  const { bulkApprove, bulkReject, bulkDelete } = useBulkActions('publishing');

  useEffect(() => {
    if (user) {
      fetchPublishingQueue();
      fetchStats();
      checkWordPressCredentials();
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
      setCustomerId(customerData.id);

      // Fetch articles that are in publishing queue (workflow_stage = 'publishing' or 'queued_for_publishing')
      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .eq('customer_id', customerData.id)
        .or('workflow_stage.eq.publishing,workflow_stage.eq.queued_for_publishing')
        .order('final_approval_at', { ascending: true });

      if (error) throw error;
      
      // Transform the data to match the expected structure
      const transformedItems = (data || []).map(article => ({
        id: article.id.toString(),
        article_id: article.id.toString(),
        customer_id: article.customer_id,
        user_id: user?.id || '',
        scheduled_date: article.scheduled_publish_date || article.final_approval_at || article.created_at,
        publish_method: article.auto_publish_enabled ? 'auto' : 'manual',
        status: 'pending',
        created_at: article.final_approval_at || article.created_at,
        updated_at: article.enhanced_at || article.created_at,
        wordpress_settings: {},
        article: {
          ...article,
          video_title: article.title || 'Unknown Video'
        }
      }));
      
      setQueueItems(transformedItems);
      setFilteredItems(transformedItems);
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

  const checkWordPressCredentials = async () => {
    try {
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('wordpress_url, wordpress_username, wordpress_password')
        .eq('user_id', user?.id)
        .single();

      if (customerError) throw customerError;

      const hasCredentials = !!(
        customerData.wordpress_url && 
        customerData.wordpress_username && 
        customerData.wordpress_password
      );
      
      setHasWordPressCredentials(hasCredentials);
    } catch (error) {
      console.error('Error checking WordPress credentials:', error);
      setHasWordPressCredentials(false);
    }
  };

  // Search and filter logic
  useEffect(() => {
    let filtered = queueItems;
    
    // Apply search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(item => 
        item.article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.article.video_title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.article.content?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    // Apply status filter
    if (activeFilter === 'ready') {
      filtered = filtered.filter(item => item.status === 'pending');
    } else if (activeFilter === 'scheduled') {
      filtered = filtered.filter(item => item.scheduled_date && new Date(item.scheduled_date) > new Date());
    } else if (activeFilter === 'published') {
      filtered = filtered.filter(item => item.article.workflow_stage === 'published');
    }
    
    // Apply sorting
    filtered.sort((a, b) => {
      let aValue, bValue;
      
      switch (sortBy) {
        case 'title':
          aValue = a.article.title.toLowerCase();
          bValue = b.article.title.toLowerCase();
          break;
        case 'scheduled_date':
          aValue = new Date(a.scheduled_date).getTime();
          bValue = new Date(b.scheduled_date).getTime();
          break;
        default:
          aValue = new Date(a.created_at).getTime();
          bValue = new Date(b.created_at).getTime();
      }
      
      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });
    
    setFilteredItems(filtered);
  }, [queueItems, searchQuery, activeFilter, sortBy, sortOrder]);

  const filterItems = (filter: typeof activeFilter) => {
    setActiveFilter(filter);
  };

  // Bulk selection handlers
  const handleSelectItem = (itemId: string, selected: boolean) => {
    if (selected) {
      setSelectedItems(prev => [...prev, itemId]);
    } else {
      setSelectedItems(prev => prev.filter(id => id !== itemId));
    }
  };

  const handleSelectAll = (selected: boolean) => {
    if (selected) {
      setSelectedItems(filteredItems.map(item => item.id));
    } else {
      setSelectedItems([]);
    }
  };

  const handleBulkPublish = async () => {
    if (selectedItems.length === 0) return;
    await handlePublishNow(selectedItems);
    setSelectedItems([]);
  };

  const handleBulkRemove = async () => {
    if (selectedItems.length === 0) return;
    await handleRemoveFromQueue(selectedItems);
    setSelectedItems([]);
  };

  const { publishArticle, bulkPublishArticles, isPublishing, isArticlePublishing } = useArticlePublishing();

  const handlePublishNow = async (itemIds: string[]) => {
    try {
      if (itemIds.length === 1) {
        // Single article publishing
        const result = await publishArticle(itemIds[0]);
        if (result.success) {
          await fetchPublishingQueue();
          await fetchStats();
        }
      } else {
        // Bulk publishing
        const results = await bulkPublishArticles(itemIds);
        if (results.some(r => r.success)) {
          await fetchPublishingQueue();
          await fetchStats();
        }
      }
    } catch (error) {
      console.error('Error publishing articles:', error);
      toast({
        title: "Error",
        description: "Failed to publish articles",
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
      {/* Compact KPI Header - Professional Dark */}
      <div className="grid grid-cols-4 gap-3">
        <div 
          onClick={() => filterItems('ready')} 
          className={`cursor-pointer p-3 rounded-lg bg-bg-secondary border border-border hover:border-accent-success/50 transition-all duration-200 ${
            activeFilter === 'ready' ? 'border-accent-success bg-accent-success/5' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-semibold text-text-primary">{stats.total_ready}</div>
              <div className="text-xs text-text-secondary uppercase tracking-wider">Ready</div>
            </div>
            <CheckCircle className="w-4 h-4 text-accent-success" />
          </div>
        </div>

        <div 
          onClick={() => filterItems('published')} 
          className={`cursor-pointer p-3 rounded-lg bg-bg-secondary border border-border hover:border-accent-info/50 transition-all duration-200 ${
            activeFilter === 'published' ? 'border-accent-info bg-accent-info/5' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-semibold text-text-primary">{stats.published_today}</div>
              <div className="text-xs text-text-secondary uppercase tracking-wider">Today</div>
            </div>
            <TrendingUp className="w-4 h-4 text-accent-info" />
          </div>
        </div>

        <div 
          onClick={() => filterItems('scheduled')} 
          className={`cursor-pointer p-3 rounded-lg bg-bg-secondary border border-border hover:border-accent-warning/50 transition-all duration-200 ${
            activeFilter === 'scheduled' ? 'border-accent-warning bg-accent-warning/5' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-semibold text-text-primary">{stats.total_scheduled}</div>
              <div className="text-xs text-text-secondary uppercase tracking-wider">Scheduled</div>
            </div>
            <Clock className="w-4 h-4 text-accent-warning" />
          </div>
        </div>

        <div className="p-3 rounded-lg bg-bg-secondary border border-border">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-text-primary truncate">
                {stats.next_publication ? formatDate(stats.next_publication) : 'None'}
              </div>
              <div className="text-xs text-text-secondary uppercase tracking-wider">Next</div>
            </div>
            <Calendar className="w-4 h-4 text-text-secondary" />
          </div>
        </div>
      </div>

      {/* Compact Professional Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        {/* WordPress Connection Status Indicator */}
        <div className="flex items-center justify-between">
          <TabsList className="bg-bg-secondary border border-border rounded-lg p-1 grid w-full grid-cols-4 gap-1 h-12">
            <TabsTrigger 
              value="queue" 
              className="flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-bg-tertiary data-[state=active]:text-text-primary text-text-secondary hover:text-text-primary"
            >
              <List className="w-4 h-4" />
              <span className="text-sm font-medium">Queue</span>
              <div className="ml-1 px-1.5 py-0.5 bg-bg-tertiary rounded text-xs font-medium">
                {filteredItems.length}
              </div>
            </TabsTrigger>
            <TabsTrigger 
              value="calendar" 
              className="flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-bg-tertiary data-[state=active]:text-text-primary text-text-secondary hover:text-text-primary"
            >
              <Calendar className="w-4 h-4" />
              <span className="text-sm font-medium">Calendar</span>
            </TabsTrigger>
            <TabsTrigger 
              value="analytics" 
              className="flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-bg-tertiary data-[state=active]:text-text-primary text-text-secondary hover:text-text-primary"
            >
              <BarChart3 className="w-4 h-4" />
              <span className="text-sm font-medium">Analytics</span>
            </TabsTrigger>
            <TabsTrigger 
              value="settings" 
              className="flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-bg-tertiary data-[state=active]:text-text-primary text-text-secondary hover:text-text-primary"
            >
              <Settings className="w-4 h-4" />
              <span className="text-sm font-medium">Settings</span>
            </TabsTrigger>
          </TabsList>
          
          {/* WordPress Connection Status Icon */}
          {hasWordPressCredentials ? (
            <div className="flex items-center gap-2 ml-4">
              <div className="flex items-center gap-1 px-2 py-1 bg-green-500/20 border border-green-500/30 rounded-md">
                <CheckCircle className="w-4 h-4 text-green-400" />
                <span className="text-xs text-green-300 font-medium">WordPress Connected</span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 ml-4">
              <div className="flex items-center gap-1 px-2 py-1 bg-red-500/20 border border-red-500/30 rounded-md">
                <XCircle className="w-4 h-4 text-red-400" />
                <span className="text-xs text-red-300 font-medium">WordPress Disconnected</span>
              </div>
            </div>
          )}
        </div>

        <TabsContent value="queue" className="space-y-4">
          {/* Compact Search and Controls */}
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-muted w-4 h-4" />
              <Input
                placeholder="Search articles..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-10 bg-bg-secondary border border-border rounded-lg text-text-primary placeholder:text-text-muted focus:border-accent-info"
              />
            </div>
            <Select value={sortBy} onValueChange={(value: 'created_at' | 'title' | 'scheduled_date') => setSortBy(value)}>
              <SelectTrigger className="w-36 h-10 bg-bg-secondary border border-border rounded-lg text-text-primary">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-bg-secondary border border-border rounded-lg">
                <SelectItem value="created_at">Date</SelectItem>
                <SelectItem value="title">Title</SelectItem>
                <SelectItem value="scheduled_date">Schedule</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="h-10 px-3 bg-bg-secondary border border-border text-text-secondary hover:text-text-primary hover:bg-bg-tertiary"
            >
              <ArrowUpDown className="w-4 h-4" />
            </Button>
          </div>

          {/* Compact Bulk Selection */}
          {filteredItems.length > 0 && (
            <div className="flex items-center justify-between p-3 bg-bg-secondary border border-border rounded-lg">
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={selectedItems.length === filteredItems.length}
                  onCheckedChange={handleSelectAll}
                  className="w-4 h-4"
                />
                <span className="text-sm text-text-secondary">
                  {selectedItems.length > 0 
                    ? `${selectedItems.length} of ${filteredItems.length} selected`
                    : `Select all ${filteredItems.length} articles`}
                </span>
              </div>
              {selectedItems.length > 0 && (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={handleBulkPublish}
                    disabled={!hasWordPressCredentials || isPublishing}
                    className="h-8 px-3 bg-accent-success text-white hover:bg-accent-success/90"
                  >
                    {isPublishing ? (
                      <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin mr-1" />
                    ) : (
                      <Send className="w-3 h-3 mr-1" />
                    )}
                    {isPublishing ? 'Publishing...' : `Publish (${selectedItems.length})`}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleBulkRemove}
                    className="h-8 px-3 border-red-500/50 text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-3 h-3 mr-1" />
                    Remove
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* WordPress Integration Warnings */}
          {!hasWordPressCredentials && (
            <div className="space-y-3">
              <Card className="bg-red-500/10 border-red-500/50">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-400 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-red-300 font-medium mb-1">WordPress Connection Missing</p>
                      <p className="text-red-200/80 text-sm mb-3">
                        Publishing is disabled. WordPress credentials are required for all publishing operations.
                      </p>
                      <div className="text-xs text-red-200/70 space-y-1">
                        <p>• Articles cannot be published to WordPress without proper authentication</p>
                        <p>• Bulk publishing operations are currently disabled</p>
                        <p>• Scheduled publishing will fail until credentials are configured</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" className="border-red-500 text-red-300 hover:bg-red-500/10">
                      <Globe className="w-4 h-4 mr-1" />
                      Configure WordPress
                    </Button>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-orange-500/10 border-orange-500/50">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-orange-400 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-orange-300 font-medium mb-1">Setup Requirements</p>
                      <div className="text-xs text-orange-200/80 space-y-1">
                        <p>Required WordPress configuration:</p>
                        <p>• Valid WordPress site URL</p>
                        <p>• Administrator username and password</p>
                        <p>• WordPress REST API enabled</p>
                        <p>• Application passwords configured (recommended)</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
          
          {filteredItems.length === 0 ? (
            <div className="text-center py-12">
              <Upload className="mx-auto h-12 w-12 text-slate-400 mb-4" />
              <h3 className="text-lg font-medium text-white mb-2">No articles found</h3>
              <p className="text-slate-400">
                {activeFilter === 'all' 
                  ? 'Articles approved for publishing will appear here.' 
                  : `No ${activeFilter} articles found.`}
              </p>
            </div>
          ) : (
            <div className="max-w-[1200px] mx-auto px-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredItems.map((item) => (
                  <div 
                    key={item.id} 
                    className="bg-zinc-900 rounded-xl p-4 min-h-[120px] flex flex-col justify-between shadow-md hover:ring-2 hover:ring-purple-400 transition"
                  >
                    {/* Top Row: Title + Status */}
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <Checkbox
                          checked={selectedItems.includes(item.id)}
                          onCheckedChange={(checked) => handleSelectItem(item.id, checked as boolean)}
                          className="w-4 h-4 flex-shrink-0"
                        />
                        <h3 className="text-base font-semibold text-white truncate">
                          {item.article.title}
                        </h3>
                      </div>
                      <div className="flex-shrink-0">
                        <span className="text-xs bg-purple-600 text-white px-2 py-1 rounded-full">
                          {item.status}
                        </span>
                      </div>
                    </div>

                    {/* Metadata Row */}
                    <div className="text-xs text-muted-foreground mt-1 space-y-1">
                      <div>Added: {formatDate(item.created_at)}</div>
                      <div>Sched: {formatDate(item.scheduled_date)}</div>
                    </div>

                    {/* Bottom Action Row */}
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center gap-1">
                        <Button 
                          size="sm" 
                          onClick={() => handlePublishNow([item.id])}
                          disabled={!hasWordPressCredentials || isArticlePublishing(item.id)}
                          className="text-sm px-3"
                        >
                          {isArticlePublishing(item.id) ? (
                            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin mr-1" />
                          ) : (
                            <Send className="w-3 h-3 mr-1" />
                          )}
                          {isArticlePublishing(item.id) ? 'Publishing...' : 'Publish'}
                        </Button>
                        
                        <Button 
                          size="sm" 
                          variant="ghost"
                          className="w-8 h-8 text-muted-foreground hover:text-white"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        
                        <Button 
                          size="sm" 
                          variant="ghost"
                          onClick={() => handleRemoveFromQueue([item.id])}
                          className="w-8 h-8 text-muted-foreground hover:text-red-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>

                        <Button 
                          size="sm" 
                          variant="ghost"
                          className="w-8 h-8 text-muted-foreground hover:text-white"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </div>

                      {/* Image Thumbnail */}
                      <div className="flex-shrink-0">
                        {item.article.featured_image_url && (
                          <img 
                            src={item.article.featured_image_url} 
                            alt="Article thumbnail" 
                            className="w-12 h-8 object-cover rounded border border-border"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="calendar" className="space-y-4">
          <CalendarTab 
            queueItems={queueItems}
            onReschedule={(itemId, newDate) => {
              // Handle rescheduling logic
              console.log('Reschedule:', itemId, newDate);
            }}
            onPublishNow={handlePublishNow}
          />
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <AnalyticsTab customerId={customerId} />
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <SettingsTab customerId={customerId} />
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