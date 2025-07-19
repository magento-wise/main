
import { useState, useEffect } from 'react';
import { ArticleTable } from './ArticleTable';
import { BulkActionsBar } from './BulkActionsBar';
import { useArticleData } from '@/hooks/useArticleData';
import { useBulkArticleOperations } from '@/hooks/useBulkArticleOperations';
import { useArticleOperations } from '@/hooks/useArticleOperations';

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
  enhanced_by?: string;
  enhanced_at?: string;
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
  const [isAllSelected, setIsAllSelected] = useState(false);
  const [previewArticle, setPreviewArticle] = useState<Article | null>(null);
  const [localRefreshTrigger, setLocalRefreshTrigger] = useState(0);

  const {
    articles,
    setArticles,
    loading,
    error,
    customerWordPressUrl
  } = useArticleData({
    customerId,
    publishingMode,
    searchValue,
    statusFilter,
    channelFilter,
    dateRangeFilter,
    refreshTrigger: refreshTrigger + localRefreshTrigger,
    onTotalCountChange,
    onFilteredCountChange
  });

  const {
    selectedArticles,
    setSelectedArticles,
    handleBulkStatusUpdate,
    handleBulkDelete,
    handleBulkExport
  } = useBulkArticleOperations(articles, setArticles);

  const { handleStatusUpdate } = useArticleOperations(setArticles, setSelectedArticles);

  useEffect(() => {
    if (articles.length > 0) {
      const allSelected = articles.every(article => selectedArticles.includes(article.id));
      setIsAllSelected(allSelected);
    } else {
      setIsAllSelected(false);
    }
  }, [articles, selectedArticles]);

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

  const handleViewArticle = (article: Article) => {
    console.log('=== ARTICLE LIST DEBUG ===');
    console.log('handleViewArticle called with:', article);
    console.log('Setting preview article...');
    setPreviewArticle(article);
    console.log('Preview article set');
    console.log('=== END ARTICLE LIST DEBUG ===');
  };

  const handleRefresh = () => {
    setLocalRefreshTrigger(prev => prev + 1);
  };

  // Enhanced search with better filtering logic
  const filteredArticles = articles.filter(article => {
    const searchTerm = searchValue.toLowerCase();
    const titleMatch = article.title.toLowerCase().includes(searchTerm);
    const contentMatch = article.content && article.content.toLowerCase().includes(searchTerm);
    const channelMatch = article.channel_name && article.channel_name.toLowerCase().includes(searchTerm);
    const statusMatch = article.status.toLowerCase().includes(searchTerm);
    
    return titleMatch || contentMatch || channelMatch || statusMatch;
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
        onRefresh={handleRefresh}
      />

      {/* ArticlePreviewModal removed - this was incorrect usage */}
    </div>
  );
};

export default ArticleList;
