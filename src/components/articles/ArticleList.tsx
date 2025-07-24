import { useState, useEffect } from 'react';
import { ArticleTable } from './ArticleTable';
import { BulkActionsBar } from './BulkActionsBar';
import ArticleWorkflowCard from '../pipeline/ArticleWorkflowCard';
import { LiveProcessingCard } from './LiveProcessingCard';
import { useArticleData } from '@/hooks/useArticleData';
import { useBulkArticleOperations } from '@/hooks/useBulkArticleOperations';
import { useArticleOperations } from '@/hooks/useArticleOperations';
import { useProcessingArticles } from '@/hooks/useProcessingArticles';
import { useAuth } from '@/hooks/useAuth';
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
  const [filteredArticles, setFilteredArticles] = useState<Article[]>([]);
  const [channelOptions, setChannelOptions] = useState<any[]>([]);
  const { user } = useAuth();

  const {
    processingArticles,
    addProcessingArticle,
    removeProcessingArticle
  } = useProcessingArticles();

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

  const {
    handleStatusUpdate
  } = useArticleOperations(setArticles, () => {});

  const {
    selectedArticles,
    setSelectedArticles,
    handleBulkStatusUpdate,
    handleBulkDelete,
    handleBulkExport
  } = useBulkArticleOperations(articles, setArticles);

  // Bulk action handlers
  const handleBulkApprove = async (ids: string[]) => {
    await handleBulkStatusUpdate('approved');
  };

  const handleBulkReject = async (ids: string[]) => {
    await handleBulkStatusUpdate('rejected');
  };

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

  // Handle processing article events
  const handleProcessingComplete = (articleId: string) => {
    removeProcessingArticle(articleId);
    loadArticles(); // Refresh to show the completed article
  };

  const handleProcessingError = (articleId: string, error: string) => {
    console.error('Processing failed for article:', articleId, error);
    // Keep the card visible but in error state
  };

  const handleProcessingRetry = (articleId: string) => {
    console.log('Retrying processing for article:', articleId);
    // The LiveProcessingCard handles the retry logic internally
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

  // Separate articles by workflow stage
  const workflowArticles = filteredArticles.filter(article => 
    article.workflow_stage === 'awaiting_final_approval'
  );
  const regularArticles = filteredArticles.filter(article => 
    article.workflow_stage !== 'awaiting_final_approval'
  );

  return (
    <div className="space-y-6">
      {selectedArticles.length > 0 && (
        <BulkActionsBar
          selectedCount={selectedArticles.length}
          selectedArticles={selectedArticles}
          onClearSelection={() => setSelectedArticles([])}
          onBulkApprove={handleBulkApprove}
          onBulkReject={handleBulkReject}
          onBulkDelete={() => handleBulkDelete(selectedArticles)}
          onBulkExport={() => handleBulkExport(selectedArticles)}
          publishingMode={publishingMode as 'automatic' | 'manual'}
        />
      )}

      {/* Workflow Cards Section - Articles awaiting final approval */}
      {(workflowArticles.length > 0 || processingArticles.length > 0) && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <h3 className="text-lg font-semibold text-white">Articles Awaiting Final Approval</h3>
            <div className="bg-purple-500/20 text-purple-400 px-2 py-1 rounded-full text-sm">
              {workflowArticles.length + processingArticles.length} article{(workflowArticles.length + processingArticles.length) !== 1 ? 's' : ''}
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-1">
            {/* Live Processing Cards - Show at the top */}
            {processingArticles.map((processingArticle) => (
              <LiveProcessingCard
                key={processingArticle.id}
                article={{
                  id: processingArticle.id,
                  title: processingArticle.title,
                  previewId: processingArticle.previewId,
                  customerId: processingArticle.customerId,
                  startedAt: processingArticle.timestamp
                }}
                onComplete={handleProcessingComplete}
                onError={handleProcessingError}
                onRetry={handleProcessingRetry}
              />
            ))}
            
            {/* Regular Workflow Cards */}
            {workflowArticles.map((article) => (
              <ArticleWorkflowCard
                key={article.id}
                article={article}
                userId={user?.id || ''}
                onUpdate={loadArticles}
              />
            ))}
          </div>
        </div>
      )}

      {/* Regular Articles Table */}
      {regularArticles.length > 0 && (
        <div className="space-y-4">
          {workflowArticles.length > 0 && (
            <div className="border-t border-white/10 pt-6">
              <h3 className="text-lg font-semibold text-white mb-4">Other Articles</h3>
            </div>
          )}
          <ArticleTable
            articles={regularArticles}
            selectedArticles={selectedArticles}
            onToggleSelection={handleToggleSelection}
            onToggleSelectAll={handleToggleSelectAll}
            onViewArticle={handleViewArticle}
            onStatusUpdate={handleStatusUpdate}
            publishingMode={publishingMode as 'automatic' | 'manual'}
            isAllSelected={isAllSelected}
            customerWordPressUrl={customerWordPressUrl}
            onRefresh={loadArticles}
          />
        </div>
      )}

      {/* No articles message */}
      {filteredArticles.length === 0 && (
        <div className="text-center py-12 text-gray-400">
          <p>No articles found matching your criteria.</p>
        </div>
      )}
    </div>
  );
};

export default ArticleList;