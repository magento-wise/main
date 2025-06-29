import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import { Loader2, FileText, Eye, Check, X, ExternalLink, Grid, Table as TableIcon } from 'lucide-react';
import { Tables } from '@/integrations/supabase/types';
import { publishArticleToWordPress } from '@/utils/wordpressApiUtils';
import { ArticleFilters } from './articles/ArticleFilters';
import { BulkActionsBar } from './articles/BulkActionsBar';
import { ArticleTable } from './articles/ArticleTable';

// Use the actual database types
type ArticleRow = Tables<'articles'>;

interface Article {
  id: string;
  title: string;
  content?: string;
  excerpt?: string;
  video_id?: string;
  channel_name?: string;
  status: 'pending' | 'approved' | 'published' | 'rejected';
  featured_image_url?: string;
  wordpress_post_id?: number;
  created_at: string;
  published_at?: string;
}

interface ArticleManagerProps {
  customerId: string;
  publishingMode: 'automatic' | 'manual';
}

const ArticleManager: React.FC<ArticleManagerProps> = ({ customerId, publishingMode }) => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [activeTab, setActiveTab] = useState('pending');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');
  
  // Filter states
  const [searchValue, setSearchValue] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [channelFilter, setChannelFilter] = useState('all');
  const [dateRangeFilter, setDateRangeFilter] = useState('all');
  
  // Selection states
  const [selectedArticles, setSelectedArticles] = useState<string[]>([]);

  useEffect(() => {
    loadArticles();
  }, [customerId]);

  const loadArticles = async () => {
    try {
      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Convert database rows to our Article interface
      const convertedArticles: Article[] = (data || []).map((row: ArticleRow) => ({
        id: row.id,
        title: row.title,
        content: row.content || undefined,
        excerpt: row.excerpt || undefined,
        video_id: row.video_id || undefined,
        channel_name: row.channel_name || undefined,
        status: (row.status as Article['status']) || 'pending',
        featured_image_url: row.featured_image_url || undefined,
        wordpress_post_id: row.wordpress_post_id || undefined,
        created_at: row.created_at || '',
        published_at: row.published_at || undefined,
      }));
      
      setArticles(convertedArticles);
    } catch (error: any) {
      console.error('Error loading articles:', error);
      toast({
        title: "Error loading articles",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Selection handlers
  const handleToggleSelection = (articleId: string) => {
    setSelectedArticles(prev => 
      prev.includes(articleId) 
        ? prev.filter(id => id !== articleId)
        : [...prev, articleId]
    );
  };

  const handleToggleSelectAll = () => {
    const currentTabArticles = getCurrentTabArticles();
    const allSelected = currentTabArticles.every(article => selectedArticles.includes(article.id));
    
    if (allSelected) {
      setSelectedArticles(prev => prev.filter(id => !currentTabArticles.find(a => a.id === id)));
    } else {
      const newSelections = currentTabArticles.map(article => article.id);
      setSelectedArticles(prev => [...new Set([...prev, ...newSelections])]);
    }
  };

  const handleClearSelection = () => {
    setSelectedArticles([]);
  };

  // Bulk action handlers
  const handleBulkApprove = async (articleIds: string[]) => {
    try {
      const { error } = await supabase
        .from('articles')
        .update({ 
          status: 'published',
          published_at: new Date().toISOString()
        })
        .in('id', articleIds);

      if (error) throw error;

      // Update local state
      setArticles(prev => prev.map(article => 
        articleIds.includes(article.id) 
          ? { ...article, status: 'published' as const, published_at: new Date().toISOString() }
          : article
      ));

      // Publish each article to WordPress
      for (const articleId of articleIds) {
        await publishToWordPressHandler(articleId);
      }

      toast({
        title: "Articles approved and published",
        description: `${articleIds.length} articles have been published successfully`,
      });

    } catch (error: any) {
      console.error('Error bulk approving articles:', error);
      toast({
        title: "Error approving articles",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleBulkReject = async (articleIds: string[]) => {
    try {
      const { error } = await supabase
        .from('articles')
        .update({ status: 'rejected' })
        .in('id', articleIds);

      if (error) throw error;

      // Update local state
      setArticles(prev => prev.map(article => 
        articleIds.includes(article.id) 
          ? { ...article, status: 'rejected' as const }
          : article
      ));

      toast({
        title: "Articles rejected",
        description: `${articleIds.length} articles have been rejected`,
      });

    } catch (error: any) {
      console.error('Error bulk rejecting articles:', error);
      toast({
        title: "Error rejecting articles",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleBulkDelete = async (articleIds: string[]) => {
    try {
      const { error } = await supabase
        .from('articles')
        .delete()
        .in('id', articleIds);

      if (error) throw error;

      // Update local state
      setArticles(prev => prev.filter(article => !articleIds.includes(article.id)));

      toast({
        title: "Articles deleted",
        description: `${articleIds.length} articles have been deleted`,
      });

    } catch (error: any) {
      console.error('Error bulk deleting articles:', error);
      toast({
        title: "Error deleting articles",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleBulkExport = async (articleIds: string[]) => {
    try {
      const articlesToExport = articles.filter(article => articleIds.includes(article.id));
      
      const exportData = articlesToExport.map(article => ({
        title: article.title,
        content: article.content,
        excerpt: article.excerpt,
        status: article.status,
        channel: article.channel_name,
        created_at: article.created_at,
        published_at: article.published_at
      }));

      const dataStr = JSON.stringify(exportData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `articles-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: "Articles exported",
        description: `${articleIds.length} articles have been exported`,
      });

    } catch (error: any) {
      console.error('Error exporting articles:', error);
      toast({
        title: "Error exporting articles",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  // Filter and search logic
  const filteredArticles = useMemo(() => {
    let filtered = articles;

    // Text search
    if (searchValue) {
      const search = searchValue.toLowerCase();
      filtered = filtered.filter(article => 
        article.title.toLowerCase().includes(search) ||
        article.content?.toLowerCase().includes(search) ||
        article.channel_name?.toLowerCase().includes(search)
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(article => article.status === statusFilter);
    }

    // Channel filter
    if (channelFilter !== 'all') {
      filtered = filtered.filter(article => article.channel_name === channelFilter);
    }

    // Date range filter
    if (dateRangeFilter !== 'all') {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      filtered = filtered.filter(article => {
        const articleDate = new Date(article.created_at);
        
        switch (dateRangeFilter) {
          case 'today':
            return articleDate >= today;
          case 'week':
            const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
            return articleDate >= weekAgo;
          case 'month':
            const monthAgo = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
            return articleDate >= monthAgo;
          case 'quarter':
            const quarterAgo = new Date(today.getFullYear(), today.getMonth() - 3, today.getDate());
            return articleDate >= quarterAgo;
          default:
            return true;
        }
      });
    }

    return filtered;
  }, [articles, searchValue, statusFilter, channelFilter, dateRangeFilter]);

  // Get unique channels for filter dropdown
  const availableChannels = useMemo(() => {
    const channels = articles
      .map(article => article.channel_name)
      .filter((channel): channel is string => !!channel);
    return [...new Set(channels)];
  }, [articles]);

  const updateArticleStatus = async (articleId: string, status: Article['status']) => {
    try {
      const { error } = await supabase
        .from('articles')
        .update({ 
          status,
          published_at: status === 'published' ? new Date().toISOString() : null
        })
        .eq('id', articleId);

      if (error) throw error;

      setArticles(articles.map(article => 
        article.id === articleId 
          ? { ...article, status, published_at: status === 'published' ? new Date().toISOString() : article.published_at }
          : article
      ));

      const statusMessages = {
        approved: 'Article approved successfully',
        rejected: 'Article rejected',
        published: 'Article published to WordPress'
      };

      toast({
        title: statusMessages[status as keyof typeof statusMessages] || 'Article updated',
        description: status === 'published' 
          ? 'Your article is now live on your blog' 
          : 'Article status updated successfully',
      });

      // Publish to WordPress if status is published
      if (status === 'published') {
        await publishToWordPressHandler(articleId);
      }

    } catch (error: any) {
      console.error('Error updating article:', error);
      toast({
        title: "Error updating article",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const publishToWordPressHandler = async (articleId: string) => {
    try {
      const article = articles.find(a => a.id === articleId);
      if (!article) {
        throw new Error('Article not found');
      }

      console.log('=== WORDPRESS PUBLISHING DEBUG ===');
      console.log('Publishing article to WordPress:', article.title);
      console.log('Customer ID:', customerId);

      // First verify customer has WordPress credentials
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('wordpress_url, wordpress_username, wordpress_password')
        .eq('id', customerId)
        .single();

      console.log('Customer data retrieved:', customer ? 'Success' : 'Failed');
      console.log('WordPress URL:', customer?.wordpress_url);
      console.log('WordPress Username:', customer?.wordpress_username);
      console.log('WordPress Password configured:', !!customer?.wordpress_password);

      if (customerError || !customer) {
        console.error('Customer error:', customerError);
        throw new Error('Customer not found');
      }

      if (!customer.wordpress_url || !customer.wordpress_username || !customer.wordpress_password) {
        throw new Error('WordPress credentials not configured. Please set up your WordPress connection in Settings > Integrations.');
      }

      // Show progress toast
      toast({
        title: "Publishing to WordPress...",
        description: "Connecting to your WordPress site, please wait.",
      });

      console.log('Calling publishArticleToWordPress function...');
      const result = await publishArticleToWordPress(customerId, {
        title: article.title,
        content: article.content || '',
        excerpt: article.excerpt,
        status: 'publish'
      });

      console.log('WordPress publish result:', result);
      console.log('Result success:', result.success);
      console.log('Result data:', result.data);
      console.log('Result error:', result.error);

      if (result.success && result.data) {
        // Update article with WordPress post ID
        const { error } = await supabase
          .from('articles')
          .update({ 
            wordpress_post_id: result.data.id,
            published_at: new Date().toISOString()
          })
          .eq('id', articleId);

        if (error) {
          console.error('Error updating article with WordPress ID:', error);
        } else {
          // Update local state
          setArticles(articles.map(a => 
            a.id === articleId 
              ? { ...a, wordpress_post_id: result.data!.id, published_at: new Date().toISOString() }
              : a
          ));

          toast({
            title: "Published to WordPress!",
            description: `Article "${article.title}" is now live on your WordPress site.`,
          });
        }
      } else {
        throw new Error(result.error || 'Failed to publish to WordPress - no error details provided');
      }

    } catch (error: any) {
      console.error('=== WORDPRESS PUBLISHING ERROR ===');
      console.error('Error publishing to WordPress:', error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      });
      
      // Provide more specific error messages
      let errorMessage = error.message;
      let errorTitle = "WordPress Publishing Failed";
      
      if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        errorTitle = "Network Connection Issue";
        errorMessage = `Cannot connect to your WordPress site. This could be:

1. Your WordPress site is temporarily down
2. Network connectivity issues
3. CORS restrictions (if accessing from browser)

Your WordPress credentials appear correct, but the connection failed.`;
      } else if (error.message.includes('CORS')) {
        errorTitle = "CORS Issue Detected";
        errorMessage = `Your WordPress site is blocking cross-origin requests. Solutions:

1. Install a WordPress CORS plugin
2. Add CORS headers to your WordPress site
3. Contact your hosting provider about CORS settings

Your article content is ready - this is just a browser security restriction.`;
      } else if (error.message.includes('WordPress credentials not configured')) {
        errorMessage = 'WordPress credentials not configured. Please set up your WordPress connection in Settings > Integrations.';
      } else if (error.message.includes('401') || error.message.includes('Unauthorized')) {
        errorMessage = 'Invalid WordPress credentials. Please verify your username and password in Settings > Integrations.';
      } else if (error.message.includes('403') || error.message.includes('Forbidden')) {
        errorMessage = 'WordPress user lacks publishing permissions. Please verify your user has Editor or Administrator role.';
      } else if (error.message.includes('404') || error.message.includes('Not Found')) {
        errorMessage = 'WordPress REST API not found. Please verify your WordPress URL and ensure the REST API is enabled.';
      } else if (error.message.includes('timeout')) {
        errorMessage = 'Connection timeout. Your WordPress site may be slow to respond or temporarily unavailable.';
      } else if (error.message.includes('AbortError')) {
        errorMessage = 'Request was cancelled due to timeout. Please try again.';
      }
      
      toast({
        title: errorTitle,
        description: errorMessage,
        variant: "destructive"
      });
    }
  };

  const getStatusColor = (status: Article['status']) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-400';
      case 'approved':
        return 'bg-blue-500/20 text-blue-400';
      case 'published':
        return 'bg-green-500/20 text-green-400';
      case 'rejected':
        return 'bg-red-500/20 text-red-400';
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  const getCurrentTabArticles = () => {
    switch (activeTab) {
      case 'pending':
        return filteredArticles.filter(a => a.status === 'pending');
      case 'published':
        return filteredArticles.filter(a => a.status === 'published');
      case 'all':
        return filteredArticles;
      default:
        return filteredArticles;
    }
  };

  const filteredArticlesByTab = (status: string) => {
    switch (status) {
      case 'pending':
        return filteredArticles.filter(a => a.status === 'pending');
      case 'published':
        return filteredArticles.filter(a => a.status === 'published');
      case 'all':
        return filteredArticles;
      default:
        return filteredArticles;
    }
  };

  const currentTabArticles = getCurrentTabArticles();
  const isAllSelected = currentTabArticles.length > 0 && 
    currentTabArticles.every(article => selectedArticles.includes(article.id));

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-8 h-8 animate-spin text-white" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <ArticleFilters
        onSearchChange={setSearchValue}
        onStatusFilter={setStatusFilter}
        onChannelFilter={setChannelFilter}
        onDateRangeFilter={setDateRangeFilter}
        searchValue={searchValue}
        statusFilter={statusFilter}
        channelFilter={channelFilter}
        dateRangeFilter={dateRangeFilter}
        channels={availableChannels}
        totalArticles={articles.length}
        filteredCount={filteredArticles.length}
      />

      {/* Bulk Actions */}
      <BulkActionsBar
        selectedCount={selectedArticles.length}
        selectedArticles={selectedArticles}
        onClearSelection={handleClearSelection}
        onBulkApprove={handleBulkApprove}
        onBulkReject={handleBulkReject}
        onBulkDelete={handleBulkDelete}
        onBulkExport={handleBulkExport}
        publishingMode={publishingMode}
      />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="flex items-center justify-between">
          <TabsList className="bg-white/10 border-white/20">
            <TabsTrigger value="pending" className="text-white">
              Pending Review ({filteredArticlesByTab('pending').length})
            </TabsTrigger>
            <TabsTrigger value="published" className="text-white">
              Published ({filteredArticlesByTab('published').length})
            </TabsTrigger>
            <TabsTrigger value="all" className="text-white">
              All Articles ({filteredArticles.length})
            </TabsTrigger>
          </TabsList>

          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === 'table' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('table')}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              <TableIcon className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'grid' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('grid')}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              <Grid className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <TabsContent value="pending" className="space-y-4">
          {publishingMode === 'manual' && (
            <Card className="bg-blue-500/10 border-blue-500/20">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2">
                  <FileText className="w-5 h-5 text-blue-400" />
                  <p className="text-blue-400 font-medium">Manual Review Mode</p>
                </div>
                <p className="text-gray-300 text-sm mt-1">
                  Articles require your approval before publishing to WordPress
                </p>
              </CardContent>
            </Card>
          )}
          
          {viewMode === 'table' ? (
            <ArticleTable
              articles={filteredArticlesByTab('pending')}
              selectedArticles={selectedArticles}
              onToggleSelection={handleToggleSelection}
              onToggleSelectAll={handleToggleSelectAll}
              onViewArticle={setSelectedArticle}
              onStatusUpdate={updateArticleStatus}
              publishingMode={publishingMode}
              isAllSelected={isAllSelected}
            />
          ) : (
            <ArticleList 
              articles={filteredArticlesByTab('pending')} 
              onStatusUpdate={updateArticleStatus}
              onViewArticle={setSelectedArticle}
              showActions={publishingMode === 'manual'}
            />
          )}
        </TabsContent>

        <TabsContent value="published" className="space-y-4">
          {viewMode === 'table' ? (
            <ArticleTable
              articles={filteredArticlesByTab('published')}
              selectedArticles={selectedArticles}
              onToggleSelection={handleToggleSelection}
              onToggleSelectAll={handleToggleSelectAll}
              onViewArticle={setSelectedArticle}
              onStatusUpdate={updateArticleStatus}
              publishingMode={publishingMode}
              isAllSelected={isAllSelected}
            />
          ) : (
            <ArticleList 
              articles={filteredArticlesByTab('published')} 
              onStatusUpdate={updateArticleStatus}
              onViewArticle={setSelectedArticle}
              showActions={false}
            />
          )}
        </TabsContent>

        <TabsContent value="all" className="space-y-4">
          {viewMode === 'table' ? (
            <ArticleTable
              articles={filteredArticles}
              selectedArticles={selectedArticles}
              onToggleSelection={handleToggleSelection}
              onToggleSelectAll={handleToggleSelectAll}
              onViewArticle={setSelectedArticle}
              onStatusUpdate={updateArticleStatus}
              publishingMode={publishingMode}
              isAllSelected={isAllSelected}
            />
          ) : (
            <ArticleList 
              articles={filteredArticles} 
              onStatusUpdate={updateArticleStatus}
              onViewArticle={setSelectedArticle}
              showActions={publishingMode === 'manual'}
            />
          )}
        </TabsContent>
      </Tabs>

      {/* Article Preview Dialog */}
      <Dialog open={!!selectedArticle} onOpenChange={() => setSelectedArticle(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto bg-slate-900 border-white/10">
          <DialogHeader>
            <DialogTitle className="text-white">{selectedArticle?.title}</DialogTitle>
            <DialogDescription className="text-gray-300">
              {selectedArticle?.excerpt}
            </DialogDescription>
          </DialogHeader>
          
          {selectedArticle && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Badge className={getStatusColor(selectedArticle.status)}>
                  {selectedArticle.status}
                </Badge>
                {selectedArticle.channel_name && (
                  <span className="text-sm text-gray-300">
                    From: {selectedArticle.channel_name}
                  </span>
                )}
              </div>
              
              {selectedArticle.featured_image_url && (
                <img 
                  src={selectedArticle.featured_image_url} 
                  alt={selectedArticle.title}
                  className="w-full h-48 object-cover rounded-lg"
                />
              )}
              
              <div 
                className="text-white prose prose-invert max-w-none"
                dangerouslySetInnerHTML={{ __html: selectedArticle.content || '' }}
              />
              
              {selectedArticle.status === 'pending' && publishingMode === 'manual' && (
                <div className="flex space-x-4 pt-4 border-t border-white/10">
                  <Button 
                    onClick={() => {
                      updateArticleStatus(selectedArticle.id, 'published');
                      setSelectedArticle(null);
                    }}
                    className="bg-green-500 hover:bg-green-600"
                  >
                    <Check className="w-4 h-4 mr-2" />
                    Approve & Publish
                  </Button>
                  <Button 
                    onClick={() => {
                      updateArticleStatus(selectedArticle.id, 'rejected');
                      setSelectedArticle(null);
                    }}
                    variant="outline"
                    className="bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20"
                  >
                    <X className="w-4 h-4 mr-2" />
                    Reject
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Keep existing ArticleList component for grid view
interface ArticleListProps {
  articles: Article[];
  onStatusUpdate: (id: string, status: Article['status']) => void;
  onViewArticle: (article: Article) => void;
  showActions: boolean;
}

const ArticleList: React.FC<ArticleListProps> = ({ 
  articles, 
  onStatusUpdate, 
  onViewArticle, 
  showActions 
}) => {
  if (articles.length === 0) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="text-center py-8">
          <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-white text-lg font-medium mb-2">No articles found</h3>
          <p className="text-gray-300">
            Articles will appear here once they're generated from your channels
          </p>
        </CardContent>
      </Card>
    );
  }

  const getStatusColor = (status: Article['status']) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-400';
      case 'approved':
        return 'bg-blue-500/20 text-blue-400';
      case 'published':
        return 'bg-green-500/20 text-green-400';
      case 'rejected':
        return 'bg-red-500/20 text-red-400';
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  return (
    <div className="space-y-4">
      {articles.map((article) => (
        <Card key={article.id} className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="text-white text-lg mb-2">{article.title}</CardTitle>
                <CardDescription className="text-gray-300">
                  {article.excerpt}
                </CardDescription>
              </div>
              <Badge className={`ml-4 ${getStatusColor(article.status)}`}>
                {article.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4 text-sm text-gray-300">
                {article.channel_name && (
                  <span>From: {article.channel_name}</span>
                )}
                <span>
                  {new Date(article.created_at).toLocaleDateString()}
                </span>
                {article.published_at && (
                  <span>
                    Published: {new Date(article.published_at).toLocaleDateString()}
                  </span>
                )}
              </div>
              
              <div className="flex items-center space-x-2">
                <Button
                  onClick={() => onViewArticle(article)}
                  variant="outline"
                  size="sm"
                  className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  View
                </Button>
                
                {showActions && article.status === 'pending' && (
                  <>
                    <Button
                      onClick={() => onStatusUpdate(article.id, 'published')}
                      size="sm"
                      className="bg-green-500 hover:bg-green-600"
                    >
                      <Check className="w-4 h-4 mr-2" />
                      Publish
                    </Button>
                    <Button
                      onClick={() => onStatusUpdate(article.id, 'rejected')}
                      variant="outline"
                      size="sm"
                      className="bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </>
                )}
                
                {article.status === 'published' && article.wordpress_post_id && (
                  <Button
                    onClick={() => {/* TODO: Open WordPress post */}}
                    variant="outline"
                    size="sm"
                    className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                  >
                    <ExternalLink className="w-4 h-4 mr-2" />
                    View Live
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default ArticleManager;
