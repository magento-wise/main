
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { ArticleTable } from './ArticleTable';
import { BulkActionsBar } from './BulkActionsBar';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';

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
  analytics_data?: {
    strategy_settings_used?: any;
    generation_metadata?: any;
  };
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

const ArticleList = ({
  customerId,
  publishingMode,
  searchValue,
  statusFilter,
  channelFilter,
  dateRangeFilter,
  refreshTrigger,
  onTotalCountChange,
  onFilteredCountChange
}: ArticleListProps) => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedArticles, setSelectedArticles] = useState<string[]>([]);
  const [isAllSelected, setIsAllSelected] = useState(false);
  const [customerWordPressUrl, setCustomerWordPressUrl] = useState<string | null>(null);
  const [previewArticle, setPreviewArticle] = useState<any>(null);

  useEffect(() => {
    loadArticles();
    loadCustomerWordPressUrl();
  }, [customerId, publishingMode, searchValue, statusFilter, channelFilter, dateRangeFilter, refreshTrigger]);

  useEffect(() => {
    if (articles.length > 0) {
      const allSelected = articles.every(article => selectedArticles.includes(article.id));
      setIsAllSelected(allSelected);
    } else {
      setIsAllSelected(false);
    }
  }, [articles, selectedArticles]);

  const loadArticles = async () => {
    setLoading(true);
    setError(null);

    let query = supabase
      .from('articles')
      .select('*', { count: 'exact' })
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false });

    if (searchValue) {
      query = query.ilike('title', `%${searchValue}%`);
    }

    if (statusFilter !== 'all') {
      query = query.eq('status', statusFilter);
    }

    if (channelFilter !== 'all') {
      query = query.eq('channel_name', channelFilter);
    }

    if (dateRangeFilter !== 'all') {
      const today = new Date();
      let startDate;

      switch (dateRangeFilter) {
        case '7d':
          startDate = new Date(today.setDate(today.getDate() - 7));
          break;
        case '30d':
          startDate = new Date(today.setDate(today.getDate() - 30));
          break;
        case '90d':
          startDate = new Date(today.setDate(today.getDate() - 90));
          break;
        default:
          startDate = null;
      }

      if (startDate) {
        query = query.gte('created_at', startDate.toISOString());
      }
    }

    try {
      const { data, error, count } = await query;

      if (error) throw error;

      // Type assertion to ensure proper Article type with safe analytics_data handling
      const typedArticles: Article[] = (data || []).map(article => ({
        ...article,
        status: article.status as 'pending' | 'approved' | 'published' | 'rejected',
        analytics_data: article.analytics_data && typeof article.analytics_data === 'object' 
          ? article.analytics_data as { strategy_settings_used?: any; generation_metadata?: any; }
          : undefined
      }));

      setArticles(typedArticles);
      onTotalCountChange(count || 0);

      const filteredCount = data ? data.length : 0;
      onFilteredCountChange(filteredCount);
    } catch (error: any) {
      console.error('Error loading articles:', error);
      setError(error.message || 'Failed to load articles');
      toast({
        title: "Error",
        description: "Failed to load articles",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const loadCustomerWordPressUrl = async () => {
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('wordpress_url')
        .eq('id', customerId)
        .single();

      if (error) throw error;

      setCustomerWordPressUrl(data?.wordpress_url || null);
    } catch (error: any) {
      console.error('Error loading customer WordPress URL:', error);
    }
  };

  const handleToggleSelection = (id: string) => {
    setSelectedArticles(prev => {
      if (prev.includes(id)) {
        return prev.filter(articleId => articleId !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedArticles([]);
    } else {
      const allArticleIds = articles.map(article => article.id);
      setSelectedArticles(allArticleIds);
    }
  };

  const handleStatusUpdate = async (id: string, newStatus: Article['status']) => {
    try {
      const { error } = await supabase
        .from('articles')
        .update({ status: newStatus })
        .eq('id', id);

      if (error) throw error;

      setArticles(prev =>
        prev.map(article =>
          article.id === id ? { ...article, status: newStatus } : article
        )
      );
      setSelectedArticles(prev => prev.filter(articleId => articleId !== id));
      toast({
        title: "Success",
        description: `Article status updated to ${newStatus}`,
      });
    } catch (error: any) {
      console.error('Error updating article status:', error);
      toast({
        title: "Error",
        description: "Failed to update article status",
        variant: "destructive"
      });
    }
  };

  const handleBulkStatusUpdate = async (newStatus: Article['status']) => {
    if (selectedArticles.length === 0) {
      toast({
        title: "No Selection",
        description: "No articles selected for bulk update.",
        variant: "destructive"
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('articles')
        .update({ status: newStatus })
        .in('id', selectedArticles);

      if (error) throw error;

      setArticles(prev =>
        prev.map(article =>
          selectedArticles.includes(article.id) ? { ...article, status: newStatus } : article
        )
      );
      setSelectedArticles([]);
      toast({
        title: "Success",
        description: `Bulk update: ${selectedArticles.length} articles updated to ${newStatus}`,
      });
    } catch (error: any) {
      console.error('Error updating article status:', error);
      toast({
        title: "Error",
        description: "Failed to update article status",
        variant: "destructive"
      });
    }
  };

  const handleBulkDelete = async (ids: string[]) => {
    try {
      const { error } = await supabase
        .from('articles')
        .delete()
        .in('id', ids);

      if (error) throw error;

      setArticles(prev => prev.filter(article => !ids.includes(article.id)));
      toast({
        title: "Success",
        description: `${ids.length} articles deleted`,
      });
    } catch (error: any) {
      console.error('Error deleting articles:', error);
      toast({
        title: "Error",
        description: "Failed to delete articles",
        variant: "destructive"
      });
    }
  };

  const handleBulkExport = async (ids: string[]) => {
    try {
      const articlesToExport = articles.filter(article => ids.includes(article.id));
      const exportData = JSON.stringify(articlesToExport, null, 2);
      
      const blob = new Blob([exportData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `articles-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: "Success",
        description: `${ids.length} articles exported`,
      });
    } catch (error: any) {
      console.error('Error exporting articles:', error);
      toast({
        title: "Error",
        description: "Failed to export articles",
        variant: "destructive"
      });
    }
  };

  const handleViewArticle = (article: any) => {
    console.log('=== ARTICLE LIST DEBUG ===');
    console.log('handleViewArticle called with:', article);
    console.log('Setting preview article...');
    setPreviewArticle(article);
    console.log('Preview article set');
    console.log('=== END ARTICLE LIST DEBUG ===');
  };

  const filteredArticles = articles.filter(article => {
    const searchTerm = searchValue.toLowerCase();
    return (
      article.title.toLowerCase().includes(searchTerm) ||
      (article.content && article.content.toLowerCase().includes(searchTerm))
    );
  });

  if (loading) {
    return <div className="text-center text-gray-400">Loading articles...</div>;
  }

  if (error) {
    return <div className="text-center text-red-500">Error: {error}</div>;
  }

  if (articles.length === 0) {
    return <div className="text-center text-gray-400">No articles found.</div>;
  }

  return (
    <div className="space-y-4">
      {selectedArticles.length > 0 && (
        <BulkActionsBar
          selectedCount={selectedArticles.length}
          selectedArticles={selectedArticles}
          onClearSelection={() => setSelectedArticles([])}
          onBulkApprove={(ids) => handleBulkStatusUpdate('approved')}
          onBulkReject={(ids) => handleBulkStatusUpdate('rejected')}
          onBulkDelete={handleBulkDelete}
          onBulkExport={handleBulkExport}
          publishingMode={publishingMode as 'automatic' | 'manual'}
        />
      )}

      <ArticleTable
        articles={filteredArticles}
        selectedArticles={selectedArticles}
        onToggleSelection={handleToggleSelection}
        onToggleSelectAll={handleToggleSelectAll}
        onViewArticle={handleViewArticle}
        onStatusUpdate={handleStatusUpdate}
        publishingMode={publishingMode as 'automatic' | 'manual'}
        isAllSelected={isAllSelected}
        customerWordPressUrl={customerWordPressUrl}
      />

      <Dialog open={!!previewArticle} onOpenChange={() => setPreviewArticle(null)}>
        <DialogContent className="max-w-4xl bg-slate-900 border-white/10 max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white">Article Preview</DialogTitle>
          </DialogHeader>
          
          {previewArticle && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-white mb-2">{previewArticle.title}</h2>
                <div className="text-sm text-gray-400 mb-4">
                  Channel: {previewArticle.channel_name || 'Unknown'} | 
                  Status: {previewArticle.status} | 
                  Created: {new Date(previewArticle.created_at).toLocaleDateString()}
                </div>
              </div>
              
              {previewArticle.featured_image_url && (
                <div className="mb-4">
                  <img 
                    src={previewArticle.featured_image_url} 
                    alt="Article banner"
                    className="max-w-full h-auto rounded-lg"
                  />
                </div>
              )}
              
              {previewArticle.excerpt && (
                <div className="mb-4">
                  <h3 className="text-lg font-semibold text-white mb-2">Excerpt</h3>
                  <p className="text-gray-300">{previewArticle.excerpt}</p>
                </div>
              )}
              
              <div>
                <h3 className="text-lg font-semibold text-white mb-2">Content</h3>
                <div 
                  className="text-gray-300 prose prose-invert max-w-none"
                  dangerouslySetInnerHTML={{ 
                    __html: previewArticle.content || 'No content available' 
                  }}
                />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ArticleList;
