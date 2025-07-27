import React, { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle, 
  XCircle, 
  Calendar, 
  Clock, 
  User,
  FileText,
  Play
} from 'lucide-react';
import { BulkSelectionCheckbox } from '@/components/bulk/BulkSelectionCheckbox';
import { cn } from '@/lib/utils';
import { ArticleSkeleton } from '@/components/ui/article-skeleton';
import { useProcessingContext } from '@/contexts/ProcessingContext';
import { useArticleBannerGeneration } from '@/hooks/useArticleBannerGeneration';

interface ArticleWithDetails {
  id: string;
  title: string;
  content?: string;
  featured_image_url?: string;
  video_id?: string;
  video_title?: string;
  channel_name?: string;
  customer_id: string;
  workflow_stage: string;
  final_approval_at?: string;
  created_at: string;
  updated_at: string;
}

interface FinalApprovalContentProps {
  articles: ArticleWithDetails[];
  viewMode: 'list' | 'grid';
  onApprove: (articleId: string) => void;
  onReject: (articleId: string) => void;
  isLoading?: boolean;
  onRefresh?: () => void; // Add refresh callback
}

export const FinalApprovalContent: React.FC<FinalApprovalContentProps> = ({
  articles,
  viewMode,
  onApprove,
  onReject,
  isLoading = false,
  onRefresh
}) => {
  // Debug logging
  useEffect(() => {
    console.log('FinalApprovalContent received articles:', articles?.map(a => ({
      id: a.id,
      title: a.title,
      featured_image_url: a.featured_image_url,
      video_id: a.video_id
    })));
  }, [articles]);

  const { processingArticles } = useProcessingContext();
  
  // Add banner generation hook
  const { generateBannerForArticle, generatingArticles } = useArticleBannerGeneration({
    onSuccess: (articleId, bannerUrl) => {
      console.log('Banner generated successfully for article:', articleId);
      // Force a refresh of the articles data to show the new banner
      if (onRefresh) {
        onRefresh();
      }
    },
    onRefresh: () => {
      // This will be called after banner generation to refresh the data
      console.log('Refreshing articles data after banner generation');
    }
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString();
  };

  const getContentPreview = (content?: string) => {
    if (!content) return 'No content available';
    return content.substring(0, 150) + (content.length > 150 ? '...' : '');
  };

  // Show processing placeholders and existing articles
  const hasContent = (articles && articles.length > 0) || processingArticles.length > 0

  if (!hasContent) {
    return (
      <Card className="text-center py-8">
        <CardContent>
          <div className="flex flex-col items-center space-y-4">
            <FileText className="h-12 w-12 text-muted-foreground" />
            <div>
              <h4 className="text-lg font-medium text-foreground">No articles awaiting approval</h4>
              <p className="text-sm text-muted-foreground">
                Articles ready for final review will appear here
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const renderListView = () => (
    <div className="space-y-4">
      {/* Processing placeholders */}
      {processingArticles.map((processingArticle) => (
        <ArticleSkeleton 
          key={`processing-${processingArticle.id}`}
          className="animate-fade-in" 
          showProcessingMessage={true}
        />
      ))}
      
      {/* Actual articles */}
      {articles?.map((article) => (
        <Card key={article.id} className="border-green-400/50 bg-green-500/10 hover:bg-green-500/15 transition-all duration-200">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              {/* Checkbox */}
              <BulkSelectionCheckbox 
                itemId={article.id} 
                variant="list"
              />

              {/* Thumbnail */}
              {article.video_id && (
                <div className="flex-shrink-0">
                  <div className="relative w-32 h-20 rounded-lg overflow-hidden bg-gray-800">
                    {/* Debug info - remove after testing */}
                    {process.env.NODE_ENV === 'development' && (
                      <div className="absolute top-0 left-0 bg-black/80 text-white text-xs p-1 z-10">
                        {article.featured_image_url ? 'Has Banner' : 'No Banner'}
                      </div>
                    )}
                    <img 
                      src={article.featured_image_url || `https://img.youtube.com/vi/${article.video_id}/hqdefault.jpg`} 
                      alt={article.title}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        console.log('Image load error for article:', article.id, 'src:', e.currentTarget.src);
                        if (article.featured_image_url && e.currentTarget.src === article.featured_image_url) {
                          console.log('Banner failed to load, falling back to YouTube thumbnail');
                          e.currentTarget.src = `https://img.youtube.com/vi/${article.video_id}/hqdefault.jpg`;
                        } else {
                          console.log('YouTube thumbnail failed, using placeholder');
                          e.currentTarget.src = 'https://images.unsplash.com/photo-1721322800607-8c38375eef04?w=480&h=360&fit=crop';
                        }
                      }}
                      onLoad={(e) => {
                        if (article.featured_image_url) {
                          console.log('Banner loaded successfully for article:', article.id);
                        }
                      }}
                    />
                    {article.featured_image_url && (
                      <Badge className="absolute top-1 right-1 bg-purple-600 text-white text-xs">
                        AI Banner
                      </Badge>
                    )}
                    {!article.featured_image_url && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 hover:opacity-100 transition-opacity">
                        <Play className="w-6 h-6 text-white" />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <div className="space-y-2 flex-1">
                    <h3 className="font-medium text-foreground line-clamp-2">
                      {article.title}
                    </h3>
                    
                    <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-3 w-3" />
                        <span>{formatDate(article.created_at)}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock className="h-3 w-3" />
                        <span>{formatTime(article.updated_at)}</span>
                      </div>
                      {article.channel_name && (
                        <div className="flex items-center space-x-1">
                          <User className="h-3 w-3" />
                          <span>{article.channel_name}</span>
                        </div>
                      )}
                    </div>
                    
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {getContentPreview(article.content)}
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 ml-4">
                    {/* Single Generate Banner Button */}
                    {!article.featured_image_url && (
                      <Button
                        onClick={() => generateBannerForArticle(article.id, article.title)}
                        disabled={isLoading || generatingArticles.has(article.id)}
                        size="sm"
                        className="bg-purple-600 hover:bg-purple-700 text-white rounded-full px-4 py-1 text-sm font-semibold shadow flex items-center justify-center"
                      >
                        {generatingArticles.has(article.id) ? (
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                        ) : null}
                        {generatingArticles.has(article.id) ? 'Generating...' : 'Generate Banner'}
                      </Button>
                    )}
                    
                    <Button
                      onClick={() => onApprove(article.id)}
                      disabled={isLoading}
                      size="sm"
                      className="h-9 min-w-[100px] bg-green-600 hover:bg-green-700 text-white flex items-center justify-center"
                    >
                      <CheckCircle className="h-4 w-4 mr-1 flex-shrink-0" />
                      Approve
                    </Button>
                    <Button
                      onClick={() => onReject(article.id)}
                      disabled={isLoading}
                      size="sm"
                      variant="destructive"
                      className="h-9 min-w-[100px] flex items-center justify-center"
                    >
                      <XCircle className="h-4 w-4 mr-1 flex-shrink-0" />
                      Reject
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );

  const renderGridView = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {/* Processing placeholders */}
      {processingArticles.map((processingArticle) => (
        <ArticleSkeleton 
          key={`processing-${processingArticle.id}`}
          className="animate-fade-in" 
          showProcessingMessage={true}
        />
      ))}
      
      {/* Actual articles */}
      {articles?.map((article) => (
        <Card key={article.id} className="border-green-400/50 bg-green-500/10 hover:bg-green-500/15 transition-all duration-200 relative">
          {/* Checkbox */}
          <BulkSelectionCheckbox 
            itemId={article.id} 
            variant="grid"
          />
          
          <CardHeader className="pb-2">
            {/* Thumbnail */}
            {article.video_id && (
              <div className="relative aspect-video rounded-lg overflow-hidden bg-gray-800 mb-3">
                <img 
                  src={article.featured_image_url || `https://img.youtube.com/vi/${article.video_id}/hqdefault.jpg`} 
                  alt={article.title}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    if (article.featured_image_url && e.currentTarget.src === article.featured_image_url) {
                      e.currentTarget.src = `https://img.youtube.com/vi/${article.video_id}/hqdefault.jpg`;
                    } else {
                      e.currentTarget.src = 'https://images.unsplash.com/photo-1721322800607-8c38375eef04?w=480&h=360&fit=crop';
                    }
                  }}
                />
                {article.featured_image_url && (
                  <Badge className="absolute top-2 right-2 bg-purple-600 text-white text-xs">
                    AI Banner
                  </Badge>
                )}
                {!article.featured_image_url && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 hover:opacity-100 transition-opacity">
                    <Play className="w-6 h-6 text-white" />
                  </div>
                )}
              </div>
            )}

            <CardTitle className="text-base font-medium line-clamp-2">
              {article.title}
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Metadata */}
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <div className="flex items-center space-x-1">
                <Calendar className="h-3 w-3" />
                <span>{formatDate(article.created_at)}</span>
              </div>
              {article.channel_name && (
                <div className="flex items-center space-x-1">
                  <User className="h-3 w-3" />
                  <span className="truncate max-w-20">{article.channel_name}</span>
                </div>
              )}
            </div>

            {/* Content Preview */}
            <p className="text-sm text-muted-foreground line-clamp-3">
              {getContentPreview(article.content)}
            </p>

            {/* Action Buttons */}
            <div className="flex items-stretch gap-2 pt-2 border-t border-border">
              {/* Generate Banner Button */}
              {!article.featured_image_url && (
                <Button
                  onClick={() => generateBannerForArticle(article.id, article.title)}
                  disabled={isLoading || generatingArticles.has(article.id)}
                  size="sm"
                  className="bg-purple-600 hover:bg-purple-700 text-white rounded-full px-3 py-1 text-xs font-semibold shadow flex items-center justify-center"
                >
                  {generatingArticles.has(article.id) ? (
                    <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin mr-1" />
                  ) : null}
                  {generatingArticles.has(article.id) ? 'Generating...' : 'Generate Banner'}
                </Button>
              )}
              
              <Button
                onClick={() => onApprove(article.id)}
                disabled={isLoading}
                size="sm"
                className="flex-1 h-9 bg-green-600 hover:bg-green-700 text-white flex items-center justify-center"
              >
                <CheckCircle className="h-4 w-4 mr-1 flex-shrink-0" />
                Approve
              </Button>
              <Button
                onClick={() => onReject(article.id)}
                disabled={isLoading}
                size="sm"
                variant="destructive"
                className="flex-1 h-9 flex items-center justify-center"
              >
                <XCircle className="h-4 w-4 mr-1 flex-shrink-0" />
                Reject
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );

  return viewMode === 'list' ? renderListView() : renderGridView();
};