
import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Eye, ExternalLink, Youtube, Edit, Trash2, Sparkles } from 'lucide-react';
import { EnhanceArticleButton } from './EnhanceArticleButton';
import { extractVideoUrl } from '@/utils/contentUtils';
import { useArticleBannerGeneration } from '@/hooks/useArticleBannerGeneration';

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

  const getStatusBadge = (status: string) => {
    const colors = {
      'pending': 'bg-yellow-500/20 text-yellow-400',
      'approved': 'bg-green-500/20 text-green-400',
      'published': 'bg-blue-500/20 text-blue-400',
      'rejected': 'bg-red-500/20 text-red-400'
    };
    return colors[status] || 'bg-gray-500/20 text-gray-400';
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
            <TableHead className="text-white">Title</TableHead>
            <TableHead className="text-white">Channel</TableHead>
            <TableHead className="text-white">Source Video</TableHead>
            <TableHead className="text-white">Status</TableHead>
            <TableHead className="text-white">Enhanced</TableHead>
            <TableHead className="text-white">Created</TableHead>
            <TableHead className="text-white">Actions</TableHead>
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
                <TableCell className="text-white font-medium">
                  <div className="max-w-[300px] truncate">
                    {article.title}
                  </div>
                </TableCell>
                <TableCell className="text-gray-300">
                  {article.channel_name || 'Unknown'}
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
                        {article.channel_name || 'YouTube'}
                      </span>
                    </div>
                  ) : (
                    <span className="text-gray-500 text-xs">No source</span>
                  )}
                </TableCell>
                <TableCell>
                  <Badge className={getStatusBadge(article.status)}>
                    {article.status}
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
