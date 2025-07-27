import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  Clock,
  Calendar,
  Filter,
  Search,
  Upload,
  Edit,
  Trash2,
  Eye,
  CheckCircle,
  AlertCircle,
  Pause,
  Play,
  ChevronRight,
  Image
} from 'lucide-react';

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
  article: {
    id: string;
    title: string;
    content: string;
    video_title: string;
    featured_image_url?: string;
    workflow_stage: string;
  };
}

interface PublishingTimelineProps {
  userId: string;
  onRefresh: () => void;
}

const PublishingTimeline: React.FC<PublishingTimelineProps> = ({ userId, onRefresh }) => {
  const { toast } = useToast();
  const [queueItems, setQueueItems] = useState<PublishingQueueItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<PublishingQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateRangeFilter, setDateRangeFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    fetchTimelineData();
  }, [userId]);

  useEffect(() => {
    applyFilters();
  }, [queueItems, searchQuery, statusFilter, dateRangeFilter]);

  const fetchTimelineData = async () => {
    try {
      const { data, error } = await supabase
        .from('publishing_queue')
        .select(`
          *,
          article:articles(id, title, content, customer_id, status, workflow_stage, created_at, final_approval_at, scheduled_publish_date, auto_publish_enabled, featured_image_url)
        `)
        .eq('user_id', userId)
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
      console.error('Error fetching timeline data:', error);
      toast({
        title: "Error",
        description: "Failed to load timeline data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...queueItems];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(item => 
        item.article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.article.video_title?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(item => item.status === statusFilter);
    }

    // Date range filter
    const now = new Date();
    if (dateRangeFilter !== 'all') {
      switch (dateRangeFilter) {
        case 'today':
          filtered = filtered.filter(item => {
            const itemDate = new Date(item.scheduled_date);
            return itemDate.toDateString() === now.toDateString();
          });
          break;
        case 'week':
          const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          const weekEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
          filtered = filtered.filter(item => {
            const itemDate = new Date(item.scheduled_date);
            return itemDate >= weekStart && itemDate <= weekEnd;
          });
          break;
        case 'month':
          const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
          const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          filtered = filtered.filter(item => {
            const itemDate = new Date(item.scheduled_date);
            return itemDate >= monthStart && itemDate <= monthEnd;
          });
          break;
      }
    }

    setFilteredItems(filtered);
    setCurrentPage(1);
  };

  const handlePublishNow = async (itemId: string) => {
    try {
      const { error } = await supabase
        .from('publishing_queue')
        .update({ 
          status: 'publishing',
          updated_at: new Date().toISOString()
        })
        .eq('id', itemId);

      if (error) throw error;

      toast({
        title: "Publishing Started",
        description: "Article is being published now."
      });

      fetchTimelineData();
      onRefresh();
    } catch (error) {
      console.error('Error publishing article:', error);
      toast({
        title: "Error",
        description: "Failed to start publishing",
        variant: "destructive"
      });
    }
  };

  const handleRemoveFromQueue = async (itemId: string) => {
    try {
      const { error } = await supabase
        .from('publishing_queue')
        .delete()
        .eq('id', itemId);

      if (error) throw error;

      toast({
        title: "Removed from Queue",
        description: "Article has been removed from the publishing queue."
      });

      fetchTimelineData();
      onRefresh();
    } catch (error) {
      console.error('Error removing from queue:', error);
      toast({
        title: "Error",
        description: "Failed to remove from queue",
        variant: "destructive"
      });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="w-4 h-4 text-blue-500" />;
      case 'scheduled': return <Calendar className="w-4 h-4 text-yellow-500" />;
      case 'publishing': return <Upload className="w-4 h-4 text-purple-500" />;
      case 'published': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'failed': return <AlertCircle className="w-4 h-4 text-red-500" />;
      default: return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { label: 'Ready', variant: 'default' as const },
      scheduled: { label: 'Scheduled', variant: 'secondary' as const },
      publishing: { label: 'Publishing', variant: 'default' as const },
      published: { label: 'Published', variant: 'default' as const },
      failed: { label: 'Failed', variant: 'destructive' as const }
    };

    const config = statusConfig[status] || statusConfig.pending;
    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        {getStatusIcon(status)}
        {config.label}
      </Badge>
    );
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = date.getTime() - now.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    let relativeTime = '';
    if (diffDays > 0) {
      relativeTime = `in ${diffDays} day${diffDays > 1 ? 's' : ''}`;
    } else if (diffDays < 0) {
      relativeTime = `${Math.abs(diffDays)} day${Math.abs(diffDays) > 1 ? 's' : ''} ago`;
    } else if (diffHours > 0) {
      relativeTime = `in ${diffHours} hour${diffHours > 1 ? 's' : ''}`;
    } else if (diffHours < 0) {
      relativeTime = `${Math.abs(diffHours)} hour${Math.abs(diffHours) > 1 ? 's' : ''} ago`;
    } else {
      relativeTime = 'now';
    }

    return {
      formatted: date.toLocaleDateString() + ' at ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      relative: relativeTime
    };
  };

  const paginatedItems = filteredItems.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);

  if (loading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-8 text-center">
          <div className="text-white">Loading timeline...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Publishing Timeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search articles..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-white/5 border-white/20 text-white pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="bg-white/5 border-white/20 text-white">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Ready</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="publishing">Publishing</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
            <Select value={dateRangeFilter} onValueChange={setDateRangeFilter}>
              <SelectTrigger className="bg-white/5 border-white/20 text-white">
                <SelectValue placeholder="Filter by date" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
              </SelectContent>
            </Select>
            <div className="text-sm text-gray-400 flex items-center">
              {filteredItems.length} items found
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Timeline Items */}
      <div className="space-y-4">
        {paginatedItems.length === 0 ? (
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-8 text-center">
              <Calendar className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <h3 className="text-xl font-semibold text-white mb-2">No Articles Found</h3>
              <p className="text-gray-400">
                {searchQuery || statusFilter !== 'all' || dateRangeFilter !== 'all'
                  ? 'Try adjusting your filters to see more results.'
                  : 'No articles in your publishing queue yet.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          paginatedItems.map((item, index) => {
            const dateTime = formatDateTime(item.scheduled_date);
            const isOverdue = new Date(item.scheduled_date) < new Date() && item.status === 'pending';

            return (
              <Card key={item.id} className={`bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all ${
                isOverdue ? 'border-red-500/30' : ''
              }`}>
                <CardContent className="p-6">
                  <div className="flex items-start gap-6">
                    {/* Timeline Connector */}
                    <div className="flex flex-col items-center">
                      <div className={`w-4 h-4 rounded-full border-2 ${
                        item.status === 'published' ? 'bg-green-500 border-green-500' :
                        item.status === 'publishing' ? 'bg-purple-500 border-purple-500' :
                        item.status === 'failed' ? 'bg-red-500 border-red-500' :
                        'bg-white/20 border-white/40'
                      }`} />
                      {index < paginatedItems.length - 1 && (
                        <div className="w-0.5 h-16 bg-white/20 mt-2" />
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                           <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-sm font-semibold text-white">{item.article.title}</h3>
                            {getStatusBadge(item.status)}
                            {isOverdue && (
                              <Badge variant="destructive" className="text-xs">
                                Overdue
                              </Badge>
                            )}
                          </div>
                          
                          <p className="text-xs text-gray-400 mb-2">
                            Source: {item.article.video_title}
                          </p>
                          
                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {dateTime.formatted}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {dateTime.relative}
                            </span>
                            <span>Method: {item.publish_method}</span>
                          </div>
                        </div>

                        {/* Article Thumbnail */}
                        {item.article.featured_image_url && (
                          <div className="w-20 h-16 bg-white/10 rounded-lg overflow-hidden ml-4">
                            <img 
                              src={item.article.featured_image_url} 
                              alt="Article banner"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2">
                        {item.status === 'pending' && (
                          <Button
                            size="sm"
                            onClick={() => handlePublishNow(item.id)}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <Upload className="w-4 h-4 mr-1" />
                            Publish Now
                          </Button>
                        )}
                        
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-white hover:bg-white/10"
                        >
                          <Edit className="w-4 h-4 mr-1" />
                          Edit Schedule
                        </Button>
                        
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-white hover:bg-white/10"
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          Preview
                        </Button>
                        
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveFromQueue(item.id)}
                          className="text-red-400 hover:bg-red-500/10"
                        >
                          <Trash2 className="w-4 h-4 mr-1" />
                          Remove
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-400">
            Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredItems.length)} of {filteredItems.length} items
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="border-white/20 text-white hover:bg-white/10"
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="border-white/20 text-white hover:bg-white/10"
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PublishingTimeline;