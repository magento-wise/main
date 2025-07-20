import { useState, useEffect } from 'react';
import { ArticleTable } from './ArticleTable';
import { BulkActionsBar } from './BulkActionsBar';
import { useArticleData } from '@/hooks/useArticleData';
import { useBulkArticleOperations } from '@/hooks/useBulkArticleOperations';
import { useArticleOperations } from '@/hooks/useArticleOperations';
import { Article } from '@/types/article';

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
  const [selectedArticles, setSelectedArticles] = useState<string[]>([]);
  const [filteredArticles, setFilteredArticles] = useState<Article[]>([]);
  const [channelOptions, setChannelOptions] = useState<any[]>([]);

  const {
    articles,
    setArticles,
    loading,
    error,
    customerWordPressUrl,
    loadArticles
  } = useArticleData({
    customerId,
    publishingMode,
    searchValue,
    statusFilter,
    channelFilter,
    dateRangeFilter,
    refreshTrigger,
    onTotalCountChange,
    onFilteredCountChange
  });

  const { publishToWordPress, loading: isPublishing } = useArticleOperations();
  const { enhanceMultipleArticles, publishMultipleToWordPress } = useBulkArticleOperations();

  // Filter articles based on search
  useEffect(() => {
    if (!searchValue.trim()) {
      setFilteredArticles(articles);
      return;
    }

    const filtered = articles.filter(article => {
      const titleMatch = article.title.toLowerCase().includes(searchValue.toLowerCase());
      const contentMatch = article.content && article.content.toLowerCase().includes(searchValue.toLowerCase());
      const videoMatch = article.video_id && article.video_id.toLowerCase().includes(searchValue);

      return titleMatch || contentMatch || videoMatch;
    });

    setFilteredArticles(filtered);
  }, [articles, searchValue]);

  // Update channel options for filtering
  useEffect(() => {
    const uniqueChannels = Array.from(new Set(articles.map(article => article.video_id).filter(Boolean)));
    setChannelOptions(['all', ...uniqueChannels.map(channel => ({ value: channel!, label: channel! }))]);
  }, [articles]);

  const handleSearch = (searchTerm: string) => {
    if (!searchTerm.trim()) {
      setFilteredArticles(articles);
      return;
    }

    const filtered = articles.filter(article => {
      const titleMatch = article.title.toLowerCase().includes(searchTerm.toLowerCase());
      const contentMatch = article.content && article.content.toLowerCase().includes(searchTerm.toLowerCase());
      const videoMatch = article.video_id && article.video_id.toLowerCase().includes(searchTerm);

      return titleMatch || contentMatch || videoMatch;
    });

    setFilteredArticles(filtered);
  };

  const handleToggleSelection = (id: string) => {
    setSelectedArticles(prev => 
      prev.includes(id) 
        ? prev.filter(articleId => articleId !== id)
        : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    if (selectedArticles.length === filteredArticles.length) {
      setSelectedArticles([]);
    } else {
      setSelectedArticles(filteredArticles.map(article => article.id));
    }
  };

  const handleViewArticle = (article: Article) => {
    console.log('Viewing article:', article);
  };

  const handleStatusUpdate = (id: string, status: Article['status']) => {
    setArticles(prevArticles => 
      prevArticles.map(article => 
        article.id === id ? { ...article, status } : article
      )
    );
  };

  const isAllSelected = selectedArticles.length === filteredArticles.length && filteredArticles.length > 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-white">Loading articles...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center text-red-400">
          <p>Error loading articles: {error}</p>
          <button 
            onClick={loadArticles}
            className="mt-4 px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {selectedArticles.length > 0 && (
        <BulkActionsBar
          selectedCount={selectedArticles.length}
          onEnhanceSelected={() => enhanceMultipleArticles(selectedArticles)}
          onPublishSelected={() => publishMultipleToWordPress(selectedArticles)}
          onClearSelection={() => setSelectedArticles([])}
          isProcessing={isPublishing}
        />
      )}

      <ArticleTable
        articles={filteredArticles}
        selectedArticles={selectedArticles}
        onToggleSelection={handleToggleSelection}
        onToggleSelectAll={handleToggleSelectAll}
        onViewArticle={handleViewArticle}
        onStatusUpdate={handleStatusUpdate}
        publishingMode={publishingMode}
        isAllSelected={isAllSelected}
        customerWordPressUrl={customerWordPressUrl}
        onRefresh={loadArticles}
      />
    </div>
  );
};

export default ArticleList;