
import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FileText, Calendar, Youtube, ExternalLink, Eye, CheckCircle, XCircle, Clock } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface Article {
  id: string;
  title: string;
  content: string;
  status: string;
  created_at: string;
  video_title: string;
  channel_name: string;
  video_url: string;
  seo_keywords: string[];
  meta_description: string;
}

interface ArticleListProps {
  customerId: string;
  publishingMode: string;
  searchValue: string;
  statusFilter: string;
  channelFilter: string;
  dateRangeFilter: string;
  refreshTrigger: number;
  onTotalCountChange: (count: number) => void;
  onFilteredCountChange: (count: number) => void;
}

const ArticleList: React.FC<ArticleListProps> = ({
  customerId,
  publishingMode,
  searchValue,
  statusFilter,
  channelFilter,
  dateRangeFilter,
  refreshTrigger,
  onTotalCountChange,
  onFilteredCountChange
}) => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadArticles();
  }, [customerId, refreshTrigger]);

  useEffect(() => {
    const filtered = applyFilters(articles);
    onFilteredCountChange(filtered.length);
  }, [articles, searchValue, statusFilter, channelFilter, dateRangeFilter]);

  const loadArticles = async () => {
    try {
      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setArticles(data || []);
      onTotalCountChange(data?.length || 0);
    } catch (error) {
      console.error('Error loading articles:', error);
      toast({
        title: "Error Loading Articles",
        description: "Failed to load articles. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = (articleList: Article[]) => {
    return articleList.filter(article => {
      // Search filter
      if (searchValue) {
        const searchLower = searchValue.toLowerCase();
        const matchesSearch = 
          article.title.toLowerCase().includes(searchLower) ||
          article.content.toLowerCase().includes(searchLower) ||
          article.channel_name.toLowerCase().includes(searchLower);
        
        if (!matchesSearch) return false;
      }

      // Status filter
      if (statusFilter !== 'all' && article.status !== statusFilter) {
        return false;
      }

      // Channel filter
      if (channelFilter !== 'all' && article.channel_name !== channelFilter) {
        return false;
      }

      // Date range filter
      if (dateRangeFilter !== 'all') {
        const articleDate = new Date(article.created_at);
        const now = new Date();
        
        switch (dateRangeFilter) {
          case 'today':
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            if (articleDate < today) return false;
            break;
          case 'week':
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            if (articleDate < weekAgo) return false;
            break;
          case 'month':
            const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            if (articleDate < monthAgo) return false;
            break;
          case 'quarter':
            const quarterAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
            if (articleDate < quarterAgo) return false;
            break;
        }
      }

      return true;
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'published':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'approved':
        return <CheckCircle className="w-4 h-4 text-blue-500" />;
      case 'rejected':
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Clock className="w-4 h-4 text-yellow-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'published':
        return 'bg-green-500/20 text-green-400 border-green-500/20';
      case 'approved':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/20';
      case 'rejected':
        return 'bg-red-500/20 text-red-400 border-red-500/20';
      default:
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/20';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const filteredArticles = applyFilters(articles);

  if (loading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="text-center text-gray-400">Loading articles...</div>
        </CardContent>
      </Card>
    );
  }

  if (filteredArticles.length === 0) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="text-center py-12">
            <FileText className="w-16 h-16 mx-auto mb-4 text-gray-500" />
            <h3 className="text-xl font-semibold text-white mb-2">
              {articles.length === 0 ? 'No Articles Yet' : 'No Articles Match Your Filters'}
            </h3>
            <p className="text-gray-400 mb-4">
              {articles.length === 0 
                ? 'Generate your first articles from your YouTube channels to get started.'
                : 'Try adjusting your search and filter criteria.'
              }
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {filteredArticles.map((article) => (
        <Card key={article.id} className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-colors">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="text-white text-lg mb-2">{article.title}</CardTitle>
                <div className="flex items-center space-x-4 text-sm text-gray-400">
                  <div className="flex items-center">
                    <Youtube className="w-4 h-4 mr-1 text-red-500" />
                    {article.channel_name}
                  </div>
                  <div className="flex items-center">
                    <Calendar className="w-4 h-4 mr-1" />
                    {formatDate(article.created_at)}
                  </div>
                  <div className="flex items-center">
                    <FileText className="w-4 h-4 mr-1" />
                    {article.content.length} chars
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Badge className={getStatusColor(article.status)}>
                  {getStatusIcon(article.status)}
                  <span className="ml-1 capitalize">{article.status}</span>
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Meta Description */}
              {article.meta_description && (
                <p className="text-gray-300 text-sm">{article.meta_description}</p>
              )}

              {/* SEO Keywords */}
              {article.seo_keywords && article.seo_keywords.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {article.seo_keywords.slice(0, 5).map((keyword, index) => (
                    <Badge key={index} variant="outline" className="text-xs bg-purple-500/10 text-purple-300 border-purple-500/20">
                      {keyword}
                    </Badge>
                  ))}
                  {article.seo_keywords.length > 5 && (
                    <Badge variant="outline" className="text-xs bg-gray-500/10 text-gray-300 border-gray-500/20">
                      +{article.seo_keywords.length - 5} more
                    </Badge>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex justify-between items-center pt-2">
                <div className="flex space-x-2">
                  <Button size="sm" variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
                    <Eye className="w-4 h-4 mr-1" />
                    Preview
                  </Button>
                  {article.video_url && (
                    <Button size="sm" variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
                      <ExternalLink className="w-4 h-4 mr-1" />
                      Source Video
                    </Button>
                  )}
                </div>
                
                <div className="text-xs text-gray-400">
                  Based on: {article.video_title}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default ArticleList;
