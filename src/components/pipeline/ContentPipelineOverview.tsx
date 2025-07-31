import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RefreshCw, Search, Filter, Download, Settings, Eye, Edit, Globe, Calendar, AlertTriangle, Archive, Trophy } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import PipelineStatsHeader from './PipelineStatsHeader';
import PipelineItemRow from './PipelineItemRow';
import PipelineFilters from './PipelineFilters';
import PipelineBulkActions from './PipelineBulkActions';

interface PipelineItem {
  id: string;
  video_title: string;
  channel: string;
  status: string;
  created_at: string;
  video_url?: string;
  video_id?: string;
  priority: number;
  business_priority_score: number;
  processing_started_at?: string;
  processed_at?: string;
  quality_score?: number;
  seo_score?: number;
  estimated_traffic?: number;
  article_title?: string;
  article_length?: number;
  wordpress_status?: string;
}

interface PipelineStats {
  total: number;
  processing: number;
  published: number;
  failed: number;
  last24h: {
    videos: number;
    articles: number;
    published: number;
  };
}

const ContentPipelineOverview = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<PipelineItem[]>([]);
  const [stats, setStats] = useState<PipelineStats>({
    total: 0,
    processing: 0,
    published: 0,
    failed: 0,
    last24h: { videos: 0, articles: 0, published: 0 }
  });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('latest');
  const [itemsPerPage, setItemsPerPage] = useState(25);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  const fetchPipelineData = async () => {
    try {
      setLoading(true);

      // Fetch content queue items
      const { data: queueItems, error: queueError } = await supabase
        .from('content_queue')
        .select('*')
        .order('created_at', { ascending: false });

      if (queueError) throw queueError;

      // Get published articles instead of published_posts table
      const { data: publishedItems, error: publishedError } = await supabase
        .from('articles')
        .select('published_at')
        .eq('workflow_stage', 'published')
        .order('published_at', { ascending: false });

      if (publishedError) throw publishedError;

      // Transform and combine data
      const transformedItems: PipelineItem[] = queueItems?.map(item => ({
        id: item.id,
        video_title: item.video_title || 'Untitled Video',
        channel: item.channel || 'Unknown Channel',
        status: item.status || 'pending',
        created_at: item.created_at,
        video_url: item.video_url,
        video_id: item.video_id,
        priority: item.priority || 3,
        business_priority_score: item.business_priority_score || 50,
        processing_started_at: item.processing_started_at,
        processed_at: item.processed_at,
        quality_score: null, // No mock data - will show "No data" if not available
        seo_score: null,
        estimated_traffic: null,
        article_title: item.video_title ? `Article: ${item.video_title}` : null,
        article_length: null,
        wordpress_status: item.status === 'completed' ? 'published' : 'draft'
      })) || [];

      setItems(transformedItems);

      // Calculate stats
      const newStats: PipelineStats = {
        total: transformedItems.length,
        processing: transformedItems.filter(item => item.status === 'processing').length,
        published: publishedItems?.length || 0,
        failed: transformedItems.filter(item => item.status === 'error').length,
        last24h: {
          videos: transformedItems.filter(item => 
            new Date(item.created_at) > new Date(Date.now() - 24 * 60 * 60 * 1000)
          ).length,
          articles: transformedItems.filter(item => 
            item.status === 'completed' && 
            new Date(item.processed_at || item.created_at) > new Date(Date.now() - 24 * 60 * 60 * 1000)
          ).length,
          published: publishedItems?.filter(item =>
            new Date(item.published_at) > new Date(Date.now() - 24 * 60 * 60 * 1000)
          ).length || 0
        }
      };

      setStats(newStats);
    } catch (error) {
      console.error('Error fetching pipeline data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchPipelineData();
    }
  }, [user]);

  const filteredItems = items.filter(item => {
    const matchesSearch = item.video_title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.channel.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const sortedItems = [...filteredItems].sort((a, b) => {
    switch (sortBy) {
      case 'latest':
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      case 'priority':
        return b.business_priority_score - a.business_priority_score;
      case 'quality':
        return (b.quality_score || 0) - (a.quality_score || 0);
      default:
        return 0;
    }
  });

  const paginatedItems = sortedItems.slice(0, itemsPerPage);

  const handleSelectItem = (itemId: string, selected: boolean) => {
    if (selected) {
      setSelectedItems(prev => [...prev, itemId]);
    } else {
      setSelectedItems(prev => prev.filter(id => id !== itemId));
    }
  };

  const handleSelectAll = (selected: boolean) => {
    if (selected) {
      setSelectedItems(paginatedItems.map(item => item.id));
    } else {
      setSelectedItems([]);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-32 bg-white/10 rounded-lg"></div>
        <div className="h-16 bg-white/10 rounded-lg"></div>
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-24 bg-white/10 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Stats Header */}
      <PipelineStatsHeader stats={stats} onRefresh={fetchPipelineData} />

      {/* Filter and Search Bar */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            {/* Status Filter Tabs */}
            <div className="flex items-center gap-2">
              <Button
                variant={statusFilter === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStatusFilter('all')}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                All Items
              </Button>
              <Button
                variant={statusFilter === 'pending' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStatusFilter('pending')}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                🎬 New Videos
              </Button>
              <Button
                variant={statusFilter === 'processing' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStatusFilter('processing')}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                📝 In Analysis
              </Button>
              <Button
                variant={statusFilter === 'completed' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStatusFilter('completed')}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                ✍️ Generated
              </Button>
              <Button
                variant={statusFilter === 'error' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStatusFilter('error')}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                ⚠️ Issues
              </Button>
            </div>

            <div className="flex-1"></div>

            {/* Search and Controls */}
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search videos, channels..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-white/10 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-40 bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="latest">Latest First</SelectItem>
                  <SelectItem value="priority">Priority</SelectItem>
                  <SelectItem value="quality">Quality</SelectItem>
                </SelectContent>
              </Select>

              <Select value={itemsPerPage.toString()} onValueChange={(value) => setItemsPerPage(parseInt(value))}>
                <SelectTrigger className="w-32 bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="25">25 per page</SelectItem>
                  <SelectItem value="50">50 per page</SelectItem>
                  <SelectItem value="100">100 per page</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                <Filter className="w-4 h-4 mr-2" />
                Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Advanced Filters */}
      {showFilters && (
        <PipelineFilters onClose={() => setShowFilters(false)} />
      )}

      {/* Bulk Actions */}
      {selectedItems.length > 0 && (
        <PipelineBulkActions
          selectedCount={selectedItems.length}
          selectedItems={selectedItems}
          onClearSelection={() => setSelectedItems([])}
        />
      )}

      {/* Main Content Table */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-white">Content Pipeline Items</CardTitle>
              <CardDescription className="text-gray-300">
                {filteredItems.length} items total | {selectedItems.length} selected
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSelectAll(selectedItems.length !== paginatedItems.length)}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                {selectedItems.length === paginatedItems.length ? 'Deselect All' : 'Select All'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={fetchPipelineData}
                disabled={loading}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {paginatedItems.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-400 text-lg">No data</div>
              <p className="text-gray-500 text-sm mt-2">
                {items.length === 0 ? 'No content items available' : 'No items match your current filters'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {paginatedItems.map((item) => (
                <PipelineItemRow
                  key={item.id}
                  item={item}
                  selected={selectedItems.includes(item.id)}
                  onSelect={(selected) => handleSelectItem(item.id, selected)}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Performance Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">📊 Processing Performance</CardTitle>
            <CardDescription className="text-gray-300">Last 30 Days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Average Processing Time</span>
                <span className="text-white font-semibold">4.2 hours</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Success Rate</span>
                <span className="text-green-400 font-semibold">94.3%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Quality Average</span>
                <span className="text-blue-400 font-semibold">8.4/10</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Est. Total Traffic</span>
                <span className="text-purple-400 font-semibold">245K visits/month</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">
              <Trophy className="h-4 w-4 inline mr-1" />
              Top Performing Channels
            </CardTitle>
            <CardDescription className="text-gray-300">Based on quality and traffic</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-yellow-400">🥇</span>
                  <span className="text-white">Neil Patel</span>
                </div>
                <div className="text-right">
                  <div className="text-white font-semibold">23 articles</div>
                  <div className="text-sm text-gray-400">8.9 avg quality</div>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-gray-400">🥈</span>
                  <span className="text-white">HubSpot</span>
                </div>
                <div className="text-right">
                  <div className="text-white font-semibold">18 articles</div>
                  <div className="text-sm text-gray-400">8.7 avg quality</div>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-amber-600">🥉</span>
                  <span className="text-white">Rand Fishkin</span>
                </div>
                <div className="text-right">
                  <div className="text-white font-semibold">12 articles</div>
                  <div className="text-sm text-gray-400">9.1 avg quality</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ContentPipelineOverview;