import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Search, 
  Filter, 
  SortAsc, 
  SortDesc, 
  Calendar, 
  FileText, 
  User, 
  Clock,
  Eye,
  Edit,
  MoreHorizontal,
  Hash,
  Target,
  TrendingUp
} from 'lucide-react';

interface Article {
  id: string;
  title: string;
  content?: string;
  excerpt?: string;
  video_id?: string;
  channel_name?: string;
  status: 'draft' | 'pending' | 'approved' | 'published' | 'rejected';
  featured_image_url?: string;
  created_at: string;
  published_at?: string;
  enhanced_by?: string;
  enhanced_at?: string;
  workflow_stage?: string;
}

interface ArticleSearchEngineProps {
  articles: Article[];
  onSelectArticle?: (article: Article) => void;
  onEditArticle?: (article: Article) => void;
  onPreviewArticle?: (article: Article) => void;
}

const ArticleSearchEngine: React.FC<ArticleSearchEngineProps> = ({
  articles,
  onSelectArticle,
  onEditArticle,
  onPreviewArticle
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedWorkflowStage, setSelectedWorkflowStage] = useState('all');
  const [selectedChannel, setSelectedChannel] = useState('all');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');

  // Extract unique channels from articles
  const channels = useMemo(() => {
    const uniqueChannels = [...new Set(articles.map(article => article.channel_name).filter(Boolean))];
    return uniqueChannels.sort();
  }, [articles]);

  // Enhanced search function
  const searchArticles = useMemo(() => {
    let filtered = articles;

    // Apply text search
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(article => {
        const titleMatch = article.title.toLowerCase().includes(query);
        const contentMatch = article.content?.toLowerCase().includes(query);
        const channelMatch = article.channel_name?.toLowerCase().includes(query);
        const statusMatch = article.status.toLowerCase().includes(query);
        const workflowStageMatch = article.workflow_stage?.toLowerCase().includes(query);
        const excerptMatch = article.excerpt?.toLowerCase().includes(query);
        
        return titleMatch || contentMatch || channelMatch || statusMatch || workflowStageMatch || excerptMatch;
      });
    }

    // Apply status filter
    if (selectedStatus !== 'all') {
      filtered = filtered.filter(article => article.status === selectedStatus);
    }

    // Apply workflow stage filter
    if (selectedWorkflowStage !== 'all') {
      filtered = filtered.filter(article => article.workflow_stage === selectedWorkflowStage);
    }

    // Apply channel filter
    if (selectedChannel !== 'all') {
      filtered = filtered.filter(article => article.channel_name === selectedChannel);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: any;
      let bValue: any;

      switch (sortBy) {
        case 'title':
          aValue = a.title.toLowerCase();
          bValue = b.title.toLowerCase();
          break;
        case 'status':
          aValue = a.status;
          bValue = b.status;
          break;
        case 'channel_name':
          aValue = a.channel_name || '';
          bValue = b.channel_name || '';
          break;
        case 'created_at':
        default:
          aValue = new Date(a.created_at);
          bValue = new Date(b.created_at);
          break;
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    return filtered;
  }, [articles, searchQuery, selectedStatus, selectedWorkflowStage, selectedChannel, sortBy, sortOrder]);

  const getStatusColor = (status: string) => {
    const colors = {
      draft: 'bg-gray-500/20 text-gray-400',
      pending: 'bg-yellow-500/20 text-yellow-400',
      approved: 'bg-green-500/20 text-green-400',
      published: 'bg-blue-500/20 text-blue-400',
      rejected: 'bg-red-500/20 text-red-400'
    };
    return colors[status] || colors.draft;
  };

  const getWordCount = (content?: string) => {
    if (!content) return 0;
    return content.trim().split(/\s+/).length;
  };

  const getReadingTime = (content?: string) => {
    const words = getWordCount(content);
    return Math.ceil(words / 200); // 200 words per minute
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedStatus('all');
    setSelectedWorkflowStage('all');
    setSelectedChannel('all');
    setSortBy('created_at');
    setSortOrder('desc');
  };

  const hasActiveFilters = searchQuery || selectedStatus !== 'all' || selectedWorkflowStage !== 'all' || selectedChannel !== 'all';

  return (
    <div className="space-y-6">
      {/* Search Header */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Search className="w-5 h-5 mr-2" />
            Article Search Engine
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {/* Search Bar */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <Input
              placeholder="Search articles by title, content, channel, status, workflow stage, or excerpt..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 bg-white/10 border-white/20 text-white placeholder:text-gray-400 text-lg h-12"
            />
          </div>

          {/* Filters Row */}
          <div className="flex flex-wrap items-center gap-4 mb-4">
            {/* Status Filter */}
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-300">Status:</label>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="w-32 bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-white/10">
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Channel Filter */}
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-300">Channel:</label>
              <Select value={selectedChannel} onValueChange={setSelectedChannel}>
                <SelectTrigger className="w-40 bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-white/10">
                  <SelectItem value="all">All Channels</SelectItem>
                  {channels.map(channel => (
                    <SelectItem key={channel} value={channel}>
                      {channel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Workflow Stage Filter */}
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-300">Stage:</label>
              <Select value={selectedWorkflowStage} onValueChange={setSelectedWorkflowStage}>
                <SelectTrigger className="w-40 bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-white/10">
                  <SelectItem value="all">All Stages</SelectItem>
                  <SelectItem value="processing">🔄 Processing</SelectItem>
                  <SelectItem value="queued_for_generation">⚡ Generation</SelectItem>
                  <SelectItem value="awaiting_final_approval">
                    <FileText className="h-4 w-4 inline mr-1" />
                    Final Approval
                  </SelectItem>
                  <SelectItem value="publishing_queue">📅 Publishing</SelectItem>
                  <SelectItem value="published">✅ Published</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Sort Options */}
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-300">Sort by:</label>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-32 bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-white/10">
                  <SelectItem value="created_at">Date</SelectItem>
                  <SelectItem value="title">Title</SelectItem>
                  <SelectItem value="status">Status</SelectItem>
                  <SelectItem value="channel_name">Channel</SelectItem>
                </SelectContent>
              </Select>
              <Button
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                variant="outline"
                size="sm"
                className="border-white/20 text-white hover:bg-white/10"
              >
                {sortOrder === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />}
              </Button>
            </div>

            {/* Clear Filters */}
            {hasActiveFilters && (
              <Button
                onClick={clearFilters}
                variant="ghost"
                size="sm"
                className="text-gray-300 hover:text-white"
              >
                Clear Filters
              </Button>
            )}
          </div>

          {/* Results Summary */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 text-sm text-gray-300">
              <span>
                Showing {searchArticles.length} of {articles.length} articles
              </span>
              {hasActiveFilters && (
                <Badge className="bg-purple-500/20 text-purple-300">
                  Filtered
                </Badge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Search Results */}
      <div className="space-y-4">
        {searchArticles.length === 0 ? (
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-12 text-center">
              <Search className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">No Articles Found</h3>
              <p className="text-gray-300">
                {hasActiveFilters 
                  ? "Try adjusting your search criteria or clearing filters"
                  : "No articles match your search query"
                }
              </p>
            </CardContent>
          </Card>
        ) : (
          searchArticles.map((article) => (
            <Card key={article.id} className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all duration-200">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <h3 className="text-lg font-semibold text-white">{article.title}</h3>
                      <Badge className={getStatusColor(article.status)}>
                        {article.status.charAt(0).toUpperCase() + article.status.slice(1)}
                      </Badge>
                    </div>

                    {article.excerpt && (
                      <p className="text-gray-300 mb-3 line-clamp-2">{article.excerpt}</p>
                    )}

                    <div className="flex items-center gap-6 text-sm text-gray-400 mb-3">
                      {article.channel_name && (
                        <div className="flex items-center gap-1">
                          <User className="w-4 h-4" />
                          {article.channel_name}
                        </div>
                      )}
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {new Date(article.created_at).toLocaleDateString()}
                      </div>
                      {article.content && (
                        <>
                          <div className="flex items-center gap-1">
                            <Hash className="w-4 h-4" />
                            {getWordCount(article.content)} words
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {getReadingTime(article.content)} min read
                          </div>
                        </>
                      )}
                    </div>

                    {/* Highlight search matches in content */}
                    {searchQuery && article.content && (
                      <div className="text-sm text-gray-400 bg-gray-800/50 p-3 rounded border-l-4 border-blue-500/50">
                        <span className="text-blue-300">Content excerpt:</span>
                        <p className="mt-1 line-clamp-2">
                          {article.content.substring(0, 200)}...
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 ml-4">
                    {onPreviewArticle && (
                      <Button
                        onClick={() => onPreviewArticle(article)}
                        size="sm"
                        variant="outline"
                        className="border-blue-500/20 text-blue-400 hover:bg-blue-500/20"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                    )}
                    {onEditArticle && (
                      <Button
                        onClick={() => onEditArticle(article)}
                        size="sm"
                        variant="outline"
                        className="border-green-500/20 text-green-400 hover:bg-green-500/20"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-white/20 text-white hover:bg-white/10"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default ArticleSearchEngine;