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
import { EmergencyStopButton } from './EmergencyStopButton';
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



export const CompactPublishingQueue: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [queueItems, setQueueItems] = useState<PublishingQueueItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<PublishingQueueItem[]>([]);
  const [activeFilter, setActiveFilter] = useState<'all' | 'ready' | 'scheduled' | 'published'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'created_at' | 'title' | 'scheduled_date'>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('queue');
  const [hasWordPressCredentials, setHasWordPressCredentials] = useState(false);
  const [isPublishingPaused, setIsPublishingPaused] = useState(false);
  const { publishArticle, isPublishing, isArticlePublishing } = useArticlePublishing();

  useEffect(() => {
    console.log('useEffect triggered, user:', user);
    if (user) {
      console.log('User authenticated, starting to fetch data');
      fetchPublishingQueue();
      checkWordPressCredentials();
    } else {
      console.log('No user found, not fetching data');
    }
  }, [user]);

  const fetchPublishingQueue = async () => {
    try {
      console.log('Fetching publishing queue for user:', user?.id);
      
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user?.id)
        .single();

      if (customerError) {
        console.error('Customer error:', customerError);
        throw customerError;
      }

      console.log('Customer data:', customerData);

      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .eq('customer_id', customerData.id)
        .or('workflow_stage.eq.publishing,workflow_stage.eq.queued_for_publishing,workflow_stage.eq.paused')
        .order('final_approval_at', { ascending: true });

      if (error) {
        console.error('Articles error:', error);
        throw error;
      }

      console.log('Articles data:', data);
      
      const transformedItems = (data || []).map(article => ({
        id: article.id.toString(),
        article_id: article.id.toString(),
        customer_id: article.customer_id,
        user_id: user?.id || '',
        scheduled_date: article.scheduled_publish_date || null, // Only use scheduled_publish_date, not fallback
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
      console.error('Error details:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint
      });
      toast({
        title: "Error",
        description: "Failed to load publishing queue",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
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



  console.log('Rendering CompactPublishingQueue, loading:', loading, 'authLoading:', authLoading, 'user:', user);
  
  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-white">Loading authentication...</div>
      </div>
    );
  }
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-white">Loading publishing queue...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0F0F0F] to-[#1A1A1A] p-4">
      {/* Header Section - Simplified */}
      <div className="space-y-4">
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
            {/* Publish All Button */}
            <Button
              size="sm"
              onClick={() => handlePublishNow(filteredItems.map(item => item.id))}
              disabled={!hasWordPressCredentials || filteredItems.length === 0}
              className="h-10 px-4 bg-green-500 text-white hover:bg-green-600 disabled:opacity-50"
            >
              <Send className="w-4 h-4 mr-2" />
              Publish All ({filteredItems.length})
            </Button>
            {/* Individual Publish Button */}
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                if (filteredItems.length > 0) {
                  handlePublishNow([filteredItems[0].id]);
                }
              }}
              disabled={!hasWordPressCredentials || filteredItems.length === 0}
              className="h-10 px-4 border-green-500 text-green-400 hover:bg-green-500/10"
            >
              <Send className="w-4 h-4 mr-2" />
              Publish First
            </Button>
            
            {/* Emergency Stop Button */}
            <EmergencyStopButton
              isPaused={isPublishingPaused}
              onTogglePause={setIsPublishingPaused}
              disabled={filteredItems.length === 0}
            />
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
            <div className={`grid gap-4 ${
              viewMode === 'grid' 
                ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 content-dashboard-grid' 
                : 'grid-cols-1'
            }`}>
              {filteredItems.map((item) => (
                <CompactArticleCard
                  key={item.id}
                  id={item.id}
                  title={item.article.title}
                  thumbnail={item.article.featured_image_url || undefined}
                  status={item.article.workflow_stage === 'paused' ? 'paused' : item.status === 'pending' ? 'ready' : item.status as any}
                  addedAt={new Date(item.created_at)}
                  isSelected={selectedItems.includes(item.id)}
                  isPublishing={isArticlePublishing(item.id)}
                  onSelect={(id) => handleSelectItem(id, !selectedItems.includes(id))}
                  onPublish={(id) => handlePublishNow([id])}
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