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
    <div className="space-y-8">
      {/* Glass Stats Cards with Apple-style design */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div 
          onClick={() => filterItems('ready')} 
          className={`group cursor-pointer transform transition-all duration-300 hover:scale-105 ${
            activeFilter === 'ready' ? 'ring-2 ring-emerald-400/50 shadow-lg shadow-emerald-400/20' : ''
          }`}
        >
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-xl border border-white/20 p-6 hover:from-white/15 hover:to-white/10 transition-all duration-300">
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-400/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-xl bg-emerald-400/20 backdrop-blur-sm">
                  <CheckCircle className="w-6 h-6 text-emerald-400" />
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-white">{stats.total_ready}</div>
                  <div className="text-xs text-white/60 uppercase tracking-wider">Ready</div>
                </div>
              </div>
              <div className="text-sm font-medium text-white/90">Ready to Publish</div>
            </div>
          </div>
        </div>

        <div 
          onClick={() => filterItems('published')} 
          className={`group cursor-pointer transform transition-all duration-300 hover:scale-105 ${
            activeFilter === 'published' ? 'ring-2 ring-violet-400/50 shadow-lg shadow-violet-400/20' : ''
          }`}
        >
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-xl border border-white/20 p-6 hover:from-white/15 hover:to-white/10 transition-all duration-300">
            <div className="absolute inset-0 bg-gradient-to-br from-violet-400/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-xl bg-violet-400/20 backdrop-blur-sm">
                  <TrendingUp className="w-6 h-6 text-violet-400" />
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-white">{stats.published_today}</div>
                  <div className="text-xs text-white/60 uppercase tracking-wider">Today</div>
                </div>
              </div>
              <div className="text-sm font-medium text-white/90">Published Today</div>
            </div>
          </div>
        </div>

        <div 
          onClick={() => filterItems('scheduled')} 
          className={`group cursor-pointer transform transition-all duration-300 hover:scale-105 ${
            activeFilter === 'scheduled' ? 'ring-2 ring-amber-400/50 shadow-lg shadow-amber-400/20' : ''
          }`}
        >
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-xl border border-white/20 p-6 hover:from-white/15 hover:to-white/10 transition-all duration-300">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-400/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-xl bg-amber-400/20 backdrop-blur-sm">
                  <Calendar className="w-6 h-6 text-amber-400" />
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold text-white truncate max-w-20">
                    {stats.next_publication ? formatDate(stats.next_publication) : 'None'}
                  </div>
                  <div className="text-xs text-white/60 uppercase tracking-wider">Next</div>
                </div>
              </div>
              <div className="text-sm font-medium text-white/90">Next Publication</div>
            </div>
          </div>
        </div>

        <div 
          onClick={() => filterItems('scheduled')} 
          className={`group cursor-pointer transform transition-all duration-300 hover:scale-105 ${
            activeFilter === 'scheduled' ? 'ring-2 ring-cyan-400/50 shadow-lg shadow-cyan-400/20' : ''
          }`}
        >
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-xl border border-white/20 p-6 hover:from-white/15 hover:to-white/10 transition-all duration-300">
            <div className="absolute inset-0 bg-gradient-to-br from-cyan-400/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-xl bg-cyan-400/20 backdrop-blur-sm">
                  <Clock className="w-6 h-6 text-cyan-400" />
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-white">{stats.total_scheduled}</div>
                  <div className="text-xs text-white/60 uppercase tracking-wider">Total</div>
                </div>
              </div>
              <div className="text-sm font-medium text-white/90">Total Scheduled</div>
            </div>
          </div>
        </div>
      </div>

      {/* Glass Tabs with Apple-style design */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="relative">
          <TabsList className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-1 grid w-full grid-cols-4 gap-1">
            <TabsTrigger 
              value="queue" 
              className="relative flex items-center gap-2 px-6 py-3 rounded-xl transition-all duration-300 data-[state=active]:bg-white/20 data-[state=active]:text-white data-[state=active]:shadow-lg text-white/70 hover:text-white/90 hover:bg-white/10"
            >
              <List className="w-4 h-4" />
              <span className="font-medium">Queue</span>
              <div className="ml-1 px-2 py-0.5 bg-white/20 rounded-full text-xs font-medium">
                {filteredItems.length}
              </div>
              {activeTab === 'queue' && !hasWordPressCredentials && (
                <div className="ml-2 w-2 h-2 bg-amber-400 rounded-full animate-pulse" title="WordPress connection required" />
              )}
            </TabsTrigger>
            <TabsTrigger 
              value="calendar" 
              className="relative flex items-center gap-2 px-6 py-3 rounded-xl transition-all duration-300 data-[state=active]:bg-white/20 data-[state=active]:text-white data-[state=active]:shadow-lg text-white/70 hover:text-white/90 hover:bg-white/10"
            >
              <Calendar className="w-4 h-4" />
              <span className="font-medium">Calendar</span>
            </TabsTrigger>
            <TabsTrigger 
              value="analytics" 
              className="relative flex items-center gap-2 px-6 py-3 rounded-xl transition-all duration-300 data-[state=active]:bg-white/20 data-[state=active]:text-white data-[state=active]:shadow-lg text-white/70 hover:text-white/90 hover:bg-white/10"
            >
              <BarChart3 className="w-4 h-4" />
              <span className="font-medium">Analytics</span>
            </TabsTrigger>
            <TabsTrigger 
              value="settings" 
              className="relative flex items-center gap-2 px-6 py-3 rounded-xl transition-all duration-300 data-[state=active]:bg-white/20 data-[state=active]:text-white data-[state=active]:shadow-lg text-white/70 hover:text-white/90 hover:bg-white/10"
            >
              <Settings className="w-4 h-4" />
              <span className="font-medium">Settings</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="queue" className="space-y-6">
          {/* Glass Search and Filter Controls */}
          <div className="flex flex-col lg:flex-row gap-4 mb-8">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/40 w-5 h-5 z-10" />
              <Input
                placeholder="Search articles, titles, or content..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 pr-4 py-3 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl text-white placeholder:text-white/50 focus:bg-white/15 focus:border-white/30 transition-all duration-300 text-base"
              />
            </div>
            <div className="flex gap-3">
              <Select value={sortBy} onValueChange={(value: 'created_at' | 'title' | 'scheduled_date') => setSortBy(value)}>
                <SelectTrigger className="w-44 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl text-white px-4 py-3 hover:bg-white/15 transition-all duration-300">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800/95 backdrop-blur-xl border border-white/20 rounded-xl">
                  <SelectItem value="created_at">Sort by Date</SelectItem>
                  <SelectItem value="title">Sort by Title</SelectItem>
                  <SelectItem value="scheduled_date">Sort by Schedule</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl text-white hover:bg-white/15 transition-all duration-300 p-3"
              >
                <ArrowUpDown className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Glass Bulk Selection Controls */}
          {filteredItems.length > 0 && (
            <div className="relative overflow-hidden rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 p-6 mb-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Checkbox
                    checked={selectedItems.length === filteredItems.length}
                    onCheckedChange={handleSelectAll}
                    className="border-white/40 data-[state=checked]:bg-white/20 data-[state=checked]:border-white/60 w-5 h-5"
                  />
                  <span className="text-white font-medium">
                    {selectedItems.length > 0 
                      ? `${selectedItems.length} of ${filteredItems.length} selected`
                      : `Select all ${filteredItems.length} articles`}
                  </span>
                </div>
                {selectedItems.length > 0 && (
                  <div className="flex gap-3">
                    <Button
                      size="sm"
                      onClick={handleBulkPublish}
                      disabled={!hasWordPressCredentials}
                      className="bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white border-0 rounded-xl px-4 py-2 font-medium transition-all duration-300 transform hover:scale-105 shadow-lg"
                    >
                      <Send className="w-4 h-4 mr-2" />
                      Publish Selected ({selectedItems.length})
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleBulkRemove}
                      className="bg-white/10 backdrop-blur-xl border border-red-400/50 text-red-400 hover:bg-red-500/10 hover:border-red-400 rounded-xl px-4 py-2 font-medium transition-all duration-300"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Remove Selected
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* WordPress Integration Warnings */}
          {!hasWordPressCredentials ? (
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
          ) : (
            <Card className="bg-green-500/10 border-green-500/50 mb-4">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                  <div className="flex-1">
                    <p className="text-green-300 font-medium">WordPress Connected</p>
                    <p className="text-green-200/80 text-sm">Ready to publish articles to your WordPress site.</p>
                  </div>
                  <div className="text-xs text-green-200/70">
                    Last verified: Just now
                  </div>
                </div>
              </CardContent>
            </Card>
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
            <div className={viewMode === 'grid' 
              ? 'grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6' 
              : 'space-y-6'
            }>
              {filteredItems.map((item) => (
                <div 
                  key={item.id} 
                  className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-2xl border border-white/20 hover:border-white/40 transition-all duration-500 transform hover:scale-[1.02] hover:shadow-2xl hover:shadow-white/10"
                >
                  {/* Glassmorphism overlay */}
                  <div className="absolute inset-0 bg-gradient-to-br from-white/5 via-transparent to-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  
                  {/* Content */}
                  <div className="relative z-10 p-6">
                    {/* Header with image and checkbox */}
                    <div className="flex items-start gap-4 mb-4">
                      <div className="relative">
                        <Checkbox
                          checked={selectedItems.includes(item.id)}
                          onCheckedChange={(checked) => handleSelectItem(item.id, checked as boolean)}
                          className="absolute -top-2 -left-2 z-20 border-white/40 data-[state=checked]:bg-white/20 data-[state=checked]:border-white/60 w-5 h-5 backdrop-blur-sm"
                        />
                        <div className="relative overflow-hidden rounded-2xl ring-1 ring-white/20 group-hover:ring-white/40 transition-all duration-300">
                          <img 
                            src={item.article.featured_image_url || '/placeholder.svg'} 
                            alt="Article Banner" 
                            className="w-20 h-20 object-cover transition-transform duration-500 group-hover:scale-110" 
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                        </div>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <h3 className="text-white font-semibold text-lg leading-tight mb-1 line-clamp-2 group-hover:text-white/90 transition-colors">
                              {item.article.title}
                            </h3>
                            <p className="text-white/60 text-sm truncate">
                              Source: {item.article.video_title}
                            </p>
                          </div>
                          <div className="flex-shrink-0">
                            {getStatusBadge(item.status)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Metadata with glass design */}
                    <div className="flex flex-wrap items-center gap-4 mb-4 p-3 rounded-xl bg-white/5 backdrop-blur-sm border border-white/10">
                      <div className="flex items-center gap-2 text-xs text-white/70">
                        <Calendar className="w-3 h-3" />
                        <span>Added: {formatDate(item.created_at)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-white/70">
                        <Clock className="w-3 h-3" />
                        <span>Scheduled: {formatDate(item.scheduled_date)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-white/70">
                        {item.publish_method === 'auto' ? (
                          <>
                            <Bot className="w-3 h-3 text-emerald-400" />
                            <span className="text-emerald-400 font-medium">Auto</span>
                          </>
                        ) : (
                          <>
                            <UserCheck className="w-3 h-3 text-cyan-400" />
                            <span className="text-cyan-400 font-medium">Manual</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Action buttons with liquid glass design */}
                    <div className="flex gap-2 flex-wrap">
                      <Button 
                        size="sm" 
                        onClick={() => handlePublishNow([item.id])}
                        disabled={!hasWordPressCredentials}
                        className="flex-1 bg-gradient-to-r from-emerald-500/80 to-emerald-600/80 hover:from-emerald-600/90 hover:to-emerald-700/90 text-white border-0 rounded-xl backdrop-blur-sm font-medium transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-emerald-500/25"
                      >
                        <Send className="w-3 h-3 mr-1" />
                        {hasWordPressCredentials ? 'Publish' : 'Setup Required'}
                      </Button>
                      
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="bg-white/10 backdrop-blur-sm border border-cyan-400/50 text-cyan-400 hover:bg-cyan-500/10 hover:border-cyan-400 rounded-xl font-medium transition-all duration-300"
                      >
                        <Clock className="w-3 h-3 mr-1" />
                        Reschedule
                      </Button>
                      
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="bg-white/10 backdrop-blur-sm border border-violet-400/50 text-violet-400 hover:bg-violet-500/10 hover:border-violet-400 rounded-xl font-medium transition-all duration-300"
                      >
                        <Eye className="w-3 h-3 mr-1" />
                        Preview
                      </Button>
                      
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => handleRemoveFromQueue([item.id])}
                        className="bg-white/10 backdrop-blur-sm border border-red-400/50 text-red-400 hover:bg-red-500/10 hover:border-red-400 rounded-xl font-medium transition-all duration-300"
                      >
                        <X className="w-3 h-3 mr-1" />
                        Remove
                      </Button>
                    </div>
                  </div>
                  
                  {/* Subtle animated border effect */}
                  <div className="absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                    <div className="absolute inset-0 rounded-3xl border border-gradient-to-r from-white/20 via-white/10 to-white/20 animate-pulse" />
                  </div>
                </div>
              ))}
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