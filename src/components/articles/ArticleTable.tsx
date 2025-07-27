
import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Eye, ExternalLink, Youtube, Edit, Trash2, Sparkles } from 'lucide-react';
import { EnhanceArticleButton } from './EnhanceArticleButton';
import { extractVideoUrl } from '@/utils/contentUtils';
import { useArticleBannerGeneration } from '@/hooks/useArticleBannerGeneration';
import { Article } from '@/types/article';

interface ArticleTableProps {
  articles: Article[];
  selectedArticles: string[];
  onToggleSelection: (id: string) => void;
  onToggleSelectAll: () => void;
  onViewArticle: (article: Article) => void;
  onStatusUpdate: (id: string, status: Article['status']) => void;
  publishingMode: 'automatic' | 'manual';
  isAllSelected: boolean;
  customerWordPressUrl?: string;
  onRefresh?: () => void;
}

export const ArticleTable = ({
  articles,
  selectedArticles,
  onToggleSelection,
  onToggleSelectAll,
  onViewArticle,
  onStatusUpdate,
  publishingMode,
  isAllSelected,
  customerWordPressUrl,
  onRefresh
}: ArticleTableProps) => {
  const { generateBannerForArticle, generatingArticles } = useArticleBannerGeneration({
    onSuccess: (articleId, bannerUrl) => {
      console.log('Banner generated successfully for article:', articleId);
      if (onRefresh) {
        onRefresh();
      }
    }
  });

  const getStatusBadge = (status: string, workflowStage?: string) => {
    // If we have a workflow stage, use that for more specific status display
    if (workflowStage) {
      const workflowColors = {
        // 'awaiting_banner_approval' stage removed - consolidated into 'awaiting_final_approval'
        'queued_for_generation': 'bg-orange-500/20 text-orange-400',
        'queued_for_publishing': 'bg-blue-500/20 text-blue-400',
        'publishing': 'bg-cyan-500/20 text-cyan-400',
        'published': 'bg-green-500/20 text-green-400',
        'rejected': 'bg-red-500/20 text-red-400',
        'regeneration_in_progress': 'bg-yellow-500/20 text-yellow-400',
        'generating_banner': 'bg-pink-500/20 text-pink-400'
      };
      if (workflowColors[workflowStage]) {
        return workflowColors[workflowStage];
      }
    }
    
    // Fall back to status-based colors
    const colors = {
      'pending': 'bg-yellow-500/20 text-yellow-400',
      'approved': 'bg-green-500/20 text-green-400',
      'published': 'bg-blue-500/20 text-blue-400',
      'rejected': 'bg-red-500/20 text-red-400'
    };
    return colors[status] || 'bg-gray-500/20 text-gray-400';
  };

  const getDisplayStatus = (status: string, workflowStage?: string) => {
    // If we have a workflow stage, show a more descriptive status
    if (workflowStage) {
      const workflowLabels = {
        // 'awaiting_banner_approval' stage removed - consolidated into 'awaiting_final_approval'
        'queued_for_generation': 'Queued for Generation',
        'queued_for_publishing': 'Queued for Publishing',
        'publishing': 'Publishing',
        'published': 'Published',
        'rejected': 'Rejected',
        'regeneration_in_progress': 'Regeneration in Progress',
        'generating_banner': 'Generating Banner'
      };
      if (workflowLabels[workflowStage]) {
        return workflowLabels[workflowStage];
      }
    }
    
    // Fall back to status
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const getVideoUrl = (article: Article) => {
    // First try to extract from content
    const contentVideoUrl = extractVideoUrl(article.content || '');
    if (contentVideoUrl) return contentVideoUrl;
    
    // If not found in content, construct from video_id
    if (article.video_id) {
      return `https://www.youtube.com/watch?v=${article.video_id}`;
    }
    
    return null;
  };

  const handleEnhanced = () => {
    if (onRefresh) {
      onRefresh();
    }
  };

  return (
    <div className="border border-white/10 rounded-lg overflow-hidden bg-white/5 backdrop-blur-md">
      <Table>
        <TableHeader>
          <TableRow className="border-white/10 hover:bg-white/5">
            <TableHead className="w-12">
              <Checkbox
                checked={isAllSelected}
                onCheckedChange={onToggleSelectAll}
                className="border-white/20"
              />
            </TableHead>
            <TableHead className="text-white w-2/5">Title & Banner</TableHead>
            <TableHead className="text-white w-24">Channel</TableHead>
            <TableHead className="text-white w-24">Source Video</TableHead>
            <TableHead className="text-white w-32">Status</TableHead>
            <TableHead className="text-white w-20">Enhanced</TableHead>
            <TableHead className="text-white w-24">Created</TableHead>
            <TableHead className="text-white w-32">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {articles.map((article) => {
            const videoUrl = getVideoUrl(article);
            const isEnhanced = !!article.enhanced_by;
            
            return (
              <TableRow 
                key={article.id} 
                className="border-white/10 hover:bg-white/5"
              >
                <TableCell>
                  <Checkbox
                    checked={selectedArticles.includes(article.id)}
                    onCheckedChange={() => onToggleSelection(article.id)}
                    className="border-white/20"
                  />
                </TableCell>
                <TableCell className="text-white font-medium w-2/5">
                  <div className="flex items-start gap-3 max-w-[600px]">
                    {/* Display banner for final approval stage */}
                    {article.workflow_stage === 'awaiting_final_approval' && article.featured_image_url && (
                      <div className="flex-shrink-0">
                        <img 
                          src={article.featured_image_url} 
                          alt="Article banner"
                          className="w-16 h-10 object-cover rounded border border-white/20"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      </div>
                    )}
                    
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-white text-sm leading-5 line-clamp-2">
                        {article.title}
                      </div>
                      
                      {/* Show workflow stage info for final approval */}
                      {article.workflow_stage === 'awaiting_final_approval' && (
                        <div className="flex items-center gap-2 mt-1">
                          <Badge className="bg-purple-500/20 text-purple-400 text-xs">
                            Final Review
                          </Badge>
                          {article.featured_image_url ? (
                            <Badge className="bg-green-500/20 text-green-400 text-xs">
                              Banner Ready
                            </Badge>
                          ) : (
                            <Badge className="bg-yellow-500/20 text-yellow-400 text-xs">
                              No Banner
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-gray-300">
                  {article.video_id || 'Unknown'}
                </TableCell>
                <TableCell>
                  {videoUrl ? (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-400 hover:text-red-300 hover:bg-red-500/10 p-2 h-auto"
                        onClick={() => window.open(videoUrl, '_blank')}
                        title="Watch source video"
                      >
                        <Youtube className="w-4 h-4" />
                      </Button>
                      <span className="text-gray-400 text-xs truncate max-w-[100px]">
                        {article.video_id || 'YouTube'}
                      </span>
                    </div>
                  ) : (
                    <span className="text-gray-500 text-xs">No source</span>
                  )}
                </TableCell>
                <TableCell>
                  <Badge className={getStatusBadge(article.status, article.workflow_stage)}>
                    {getDisplayStatus(article.status, article.workflow_stage)}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {isEnhanced ? (
                      <Badge className="bg-green-500/20 text-green-400 text-xs">
                        Claude
                      </Badge>
                    ) : (
                      <Badge className="bg-gray-500/20 text-gray-400 text-xs">
                        Basic
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-gray-300 text-sm">
                  {new Date(article.created_at).toLocaleDateString()}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onViewArticle(article)}
                      className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/10"
                    >
                      <Eye className="w-4 h-4" />
                    </Button>

                    <EnhanceArticleButton
                      articleId={article.id}
                      isEnhanced={isEnhanced}
                      onEnhanced={handleEnhanced}
                    />

                    {article.status === 'approved' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => generateBannerForArticle(article.id, article.title)}
                        disabled={generatingArticles.has(article.id)}
                        className="text-purple-400 hover:text-purple-300 hover:bg-purple-500/10"
                        title="Generate AI Banner"
                      >
                        <Sparkles className="w-4 h-4" />
                      </Button>
                    )}
                    
                    {publishingMode === 'manual' && article.status === 'pending' && (
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onStatusUpdate(article.id, 'approved')}
                          className="text-green-400 hover:text-green-300 hover:bg-green-500/10 text-xs px-2"
                        >
                          Approve
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onStatusUpdate(article.id, 'rejected')}
                          className="text-red-400 hover:text-red-300 hover:bg-red-500/10 text-xs px-2"
                        >
                          Reject
                        </Button>
                      </div>
                    )}

                    {/* Final approval actions */}
                    {article.workflow_stage === 'awaiting_final_approval' && (
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onStatusUpdate(article.id, 'approved')}
                          className="text-green-400 hover:text-green-300 hover:bg-green-500/10 text-xs px-2"
                          title="Give final approval and move to publishing queue"
                        >
                          Final Approve
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onStatusUpdate(article.id, 'rejected')}
                          className="text-red-400 hover:text-red-300 hover:bg-red-500/10 text-xs px-2"
                          title="Reject and send back for revision"
                        >
                          Reject
                        </Button>
                      </div>
                    )}

                    {article.wordpress_post_id && customerWordPressUrl && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => window.open(`${customerWordPressUrl}/?p=${article.wordpress_post_id}`, '_blank')}
                        className="text-purple-400 hover:text-purple-300 hover:bg-purple-500/10"
                        title="View on WordPress"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
};
