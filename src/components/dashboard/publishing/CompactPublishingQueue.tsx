import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { 
  Search, 
  Filter, 
  ArrowUpDown, 
  CheckCircle, 
  Clock, 
  TrendingUp, 
  Calendar,
  Send,
  Eye,
  Trash2,
  MoreHorizontal,
  List,
  Grid3X3,
  Settings,
  BarChart3,
  AlertCircle,
  CheckSquare,
  Square
} from 'lucide-react';
import { CompactArticleCard } from './CompactArticleCard';
import { CalendarTab } from './CalendarTab';
import { useArticlePublishing } from '@/hooks/useArticlePublishing';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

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

export const CompactPublishingQueue: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [queueItems, setQueueItems] = useState<PublishingQueueItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<PublishingQueueItem[]>([]);
  const [activeFilter, setActiveFilter] = useState<'all' | 'ready' | 'scheduled' | 'published'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'created_at' | 'title' | 'scheduled_date'>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [stats, setStats] = useState<PublishingStats>({
    total_ready: 0,
    total_scheduled: 0,
    published_today: 0,
    next_publication: null
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('queue');
  const [hasWordPressCredentials, setHasWordPressCredentials] = useState(false);
  const { publishArticle, isPublishing, isArticlePublishing } = useArticlePublishing();

  useEffect(() => {
    if (user) {
      fetchPublishingQueue();
      fetchStats();
      checkWordPressCredentials();
    }
  }, [user]);

  const fetchPublishingQueue = async () => {
    try {
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user?.id)
        .single();

      if (customerError) throw customerError;

      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .eq('customer_id', customerData.id)
        .or('workflow_stage.eq.publishing,workflow_stage.eq.queued_for_publishing')
        .order('final_approval_at', { ascending: true });

      if (error) throw error;
      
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
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user?.id)
        .single();

      if (customerError) throw customerError;

      const { count: readyCount } = await supabase
        .from('articles')
        .select('*', { count: 'exact', head: true })
        .eq('customer_id', customerData.id)
        .or('workflow_stage.eq.publishing,workflow_stage.eq.queued_for_publishing');

      const scheduledCount = readyCount;

      const today = new Date().toISOString().split('T')[0];
      const { count: publishedToday } = await supabase
        .from('articles')
        .select('*', { count: 'exact', head: true })
        .eq('customer_id', customerData.id)
        .eq('workflow_stage', 'published')
        .gte('published_at', today);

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
    
    if (searchQuery.trim()) {
      filtered = filtered.filter(item => 
        item.article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.article.video_title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.article.content?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    if (activeFilter === 'ready') {
      filtered = filtered.filter(item => item.status === 'pending');
    } else if (activeFilter === 'scheduled') {
      filtered = filtered.filter(item => item.scheduled_date && new Date(item.scheduled_date) > new Date());
    } else if (activeFilter === 'published') {
      filtered = filtered.filter(item => item.article.workflow_stage === 'published');
    }
    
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

  const handlePublishNow = async (itemIds: string[]) => {
    try {
      for (const itemId of itemIds) {
        await publishArticle(itemId);
      }
      await fetchPublishingQueue();
      await fetchStats();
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

  const handleReschedule = async (itemId: string, newDate: string) => {
    try {
      const { error } = await supabase
        .from('articles')
        .update({ scheduled_publish_date: newDate })
        .eq('id', itemId);

      if (error) throw error;

      toast({
        title: "Article Rescheduled",
        description: "Article has been rescheduled successfully."
      });

      await fetchPublishingQueue();
      await fetchStats();
    } catch (error) {
      console.error('Error rescheduling:', error);
      toast({
        title: "Error",
        description: "Failed to reschedule article",
        variant: "destructive"
      });
    }
  };

  const handlePreview = (itemId: string) => {
    // TODO: Implement preview functionality
    console.log('Preview article:', itemId);
  };

  const handleMore = (itemId: string) => {
    // TODO: Implement more options menu
    console.log('More options for article:', itemId);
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

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0F0F0F] to-[#1A1A1A] p-4">
      {/* Header Section - Total Height: 108px */}
      <div className="space-y-4">
        {/* KPI Stats Row - 60px */}
        <div className="grid grid-cols-4 gap-3">
          <div 
            onClick={() => setActiveFilter('ready')} 
            className={`cursor-pointer p-3 rounded-lg bg-[#1A1A1A] border border-[#333] hover:border-green-500/50 transition-all duration-200 ${
              activeFilter === 'ready' ? 'border-green-500 bg-green-500/5' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-lg font-bold text-white">{stats.total_ready}</div>
                <div className="text-xs text-gray-400 uppercase tracking-wider">Ready</div>
              </div>
              <CheckCircle className="w-4 h-4 text-green-500" />
            </div>
          </div>

          <div 
            onClick={() => setActiveFilter('published')} 
            className={`cursor-pointer p-3 rounded-lg bg-[#1A1A1A] border border-[#333] hover:border-blue-500/50 transition-all duration-200 ${
              activeFilter === 'published' ? 'border-blue-500 bg-blue-500/5' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-lg font-bold text-white">{stats.published_today}</div>
                <div className="text-xs text-gray-400 uppercase tracking-wider">Published</div>
              </div>
              <TrendingUp className="w-4 h-4 text-blue-500" />
            </div>
          </div>

          <div 
            onClick={() => setActiveFilter('scheduled')} 
            className={`cursor-pointer p-3 rounded-lg bg-[#1A1A1A] border border-[#333] hover:border-yellow-500/50 transition-all duration-200 ${
              activeFilter === 'scheduled' ? 'border-yellow-500 bg-yellow-500/5' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-lg font-bold text-white">{stats.total_scheduled}</div>
                <div className="text-xs text-gray-400 uppercase tracking-wider">Next</div>
              </div>
              <Clock className="w-4 h-4 text-yellow-500" />
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#1A1A1A] border border-[#333]">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-medium text-white truncate">
                  {stats.next_publication ? formatDate(stats.next_publication) : 'None'}
                </div>
                <div className="text-xs text-gray-400 uppercase tracking-wider">Total</div>
              </div>
              <Calendar className="w-4 h-4 text-gray-400" />
            </div>
          </div>
        </div>

        {/* Navigation Tabs - 48px */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 bg-[#1A1A1A] border border-[#333] rounded-lg p-1 h-12">
            <button
              onClick={() => setActiveTab('queue')}
              className={`flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 ${
                activeTab === 'queue' 
                  ? 'bg-[#262626] text-white' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <List className="w-4 h-4" />
              <span className="text-sm font-medium">Queue</span>
              <Badge variant="secondary" className="ml-1 px-1.5 py-0.5 text-xs">
                {filteredItems.length}
              </Badge>
            </button>
            <button
              onClick={() => setActiveTab('calendar')}
              className={`flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 ${
                activeTab === 'calendar' 
                  ? 'bg-[#262626] text-white' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span className="text-sm font-medium">Calendar</span>
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 ${
                activeTab === 'analytics' 
                  ? 'bg-[#262626] text-white' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span className="text-sm font-medium">Analytics</span>
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 ${
                activeTab === 'settings' 
                  ? 'bg-[#262626] text-white' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span className="text-sm font-medium">Settings</span>
            </button>
          </div>
          
          {/* WordPress Connection Status */}
          {hasWordPressCredentials ? (
            <div className="flex items-center gap-1 px-2 py-1 bg-green-500/20 border border-green-500/30 rounded-md">
              <CheckCircle className="w-4 h-4 text-green-400" />
              <span className="text-xs text-green-300 font-medium">WordPress Connected</span>
            </div>
          ) : (
            <div className="flex items-center gap-1 px-2 py-1 bg-red-500/20 border border-red-500/30 rounded-md">
              <AlertCircle className="w-4 h-4 text-red-400" />
              <span className="text-xs text-red-300 font-medium">WordPress Disconnected</span>
            </div>
          )}
        </div>
      </div>

      {/* Content Area */}
      {activeTab === 'queue' && (
        <div className="space-y-4 mt-4">
          {/* Filter Bar - 40px */}
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search articles..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-10 bg-[#1A1A1A] border border-[#333] rounded-lg text-white placeholder:text-gray-400 focus:border-blue-500"
              />
            </div>
            <Select value={sortBy} onValueChange={(value: 'created_at' | 'title' | 'scheduled_date') => setSortBy(value)}>
              <SelectTrigger className="w-36 h-10 bg-[#1A1A1A] border border-[#333] rounded-lg text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#1A1A1A] border border-[#333] rounded-lg">
                <SelectItem value="created_at">Date</SelectItem>
                <SelectItem value="title">Title</SelectItem>
                <SelectItem value="scheduled_date">Schedule</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="h-10 px-3 bg-[#1A1A1A] border border-[#333] text-gray-400 hover:text-white hover:bg-[#262626]"
            >
              <ArrowUpDown className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              className="h-10 px-3 bg-[#1A1A1A] border border-[#333] text-gray-400 hover:text-white hover:bg-[#262626]"
            >
              {viewMode === 'grid' ? <List className="w-4 h-4" /> : <Grid3X3 className="w-4 h-4" />}
            </Button>
          </div>

          {/* Bulk Selection Bar */}
          {filteredItems.length > 0 && (
            <div className="flex items-center justify-between p-3 bg-[#1A1A1A] border border-[#333] rounded-lg">
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={selectedItems.length === filteredItems.length}
                  onCheckedChange={handleSelectAll}
                  className="w-4 h-4"
                />
                <span className="text-sm text-gray-400">
                  {selectedItems.length > 0 
                    ? `${selectedItems.length} of ${filteredItems.length} selected`
                    : `Select all ${filteredItems.length} articles`}
                </span>
              </div>
              {selectedItems.length > 0 && (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => handlePublishNow(selectedItems)}
                    disabled={!hasWordPressCredentials}
                    className="h-8 px-3 bg-green-500 text-white hover:bg-green-600"
                  >
                    <Send className="w-3 h-3 mr-1" />
                    Publish ({selectedItems.length})
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleRemoveFromQueue(selectedItems)}
                    className="h-8 px-3 border-red-500/50 text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-3 h-3 mr-1" />
                    Remove
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Article Grid */}
          {filteredItems.length === 0 ? (
            <div className="text-center py-12">
              <div className="mx-auto h-12 w-12 text-gray-400 mb-4">
                <List className="h-12 w-12" />
              </div>
              <h3 className="text-lg font-medium text-white mb-2">No articles found</h3>
              <p className="text-gray-400">
                {activeFilter === 'all' 
                  ? 'Articles approved for publishing will appear here.' 
                  : `No ${activeFilter} articles found.`}
              </p>
            </div>
          ) : (
            <div className={`grid gap-3 ${
              viewMode === 'grid' 
                ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' 
                : 'grid-cols-1'
            }`}>
              {filteredItems.map((item) => (
                <CompactArticleCard
                  key={item.id}
                  id={item.id}
                  title={item.article.title}
                  thumbnail={item.article.featured_image_url || undefined}
                  channelName={item.article.video_title || 'Unknown Channel'}
                  status={item.status === 'pending' ? 'ready' : item.status as any}
                  addedAt={new Date(item.created_at)}
                  scheduledAt={item.scheduled_date ? new Date(item.scheduled_date) : undefined}
                  isSelected={selectedItems.includes(item.id)}
                  isPublishing={isArticlePublishing(item.id)}
                  onSelect={(id) => handleSelectItem(id, !selectedItems.includes(id))}
                  onPublish={(id) => handlePublishNow([id])}
                  onPreview={handlePreview}
                  onRemove={(id) => handleRemoveFromQueue([id])}
                  onMore={handleMore}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Other Tab Content */}
      {activeTab === 'calendar' && (
        <div className="mt-4">
          <CalendarTab 
            queueItems={filteredItems}
            onReschedule={handleReschedule}
            onPublishNow={handlePublishNow}
          />
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="mt-4 p-4 bg-[#1A1A1A] border border-[#333] rounded-lg">
          <p className="text-white">Analytics view coming soon...</p>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="mt-4 p-4 bg-[#1A1A1A] border border-[#333] rounded-lg">
          <p className="text-white">Settings view coming soon...</p>
        </div>
      )}
    </div>
  );
}; 