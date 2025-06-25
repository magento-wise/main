import { useState } from 'react';
import { Eye, Check, X, ExternalLink, MoreHorizontal, Image, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cleanArticleTitle, extractExcerpt, validateCustomerPreferencesIntegration } from '@/utils/contentUtils';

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
  customerWordPressUrl
}: ArticleTableProps) => {
  const [selectedBanner, setSelectedBanner] = useState<{ url: string; title: string } | null>(null);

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

  const getPreferencesScore = (article: Article) => {
    if (!article.analytics_data?.strategy_settings_used) {
      return null;
    }
    
    const validation = validateCustomerPreferencesIntegration(
      article, 
      article.analytics_data.strategy_settings_used
    );
    
    return validation.score;
  };

  const getPreferencesScoreColor = (score: number | null) => {
    if (score === null) return 'bg-gray-500/20 text-gray-400';
    if (score >= 80) return 'bg-green-500/20 text-green-400';
    if (score >= 60) return 'bg-yellow-500/20 text-yellow-400';
    return 'bg-red-500/20 text-red-400';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const truncateText = (text: string, maxLength: number = 100) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  const getWordPressPostUrl = (wordpressPostId: number) => {
    if (!customerWordPressUrl || !wordpressPostId) return null;
    
    // Remove trailing slash and construct the post URL
    const baseUrl = customerWordPressUrl.replace(/\/$/, '');
    return `${baseUrl}/?p=${wordpressPostId}`;
  };

  const openBannerPreview = (article: Article) => {
    if (article.featured_image_url) {
      setSelectedBanner({
        url: article.featured_image_url,
        title: cleanArticleTitle(article.title)
      });
    }
  };

  const handleViewArticle = (article: Article) => {
    console.log('=== ARTICLE PREVIEW DEBUG ===');
    console.log('Article data:', article);
    console.log('onViewArticle function:', onViewArticle);
    console.log('Is onViewArticle a function?', typeof onViewArticle === 'function');
    console.log('Article ID:', article.id);
    console.log('Article title:', article.title);
    console.log('Article content length:', article.content?.length || 0);
    console.log('=== END DEBUG ===');
    
    if (typeof onViewArticle === 'function') {
      onViewArticle(article);
    } else {
      console.error('onViewArticle is not a function!');
    }
  };

  return (
    <>
      <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-white/10 hover:bg-white/5">
              <TableHead className="w-12 text-gray-300">
                <Checkbox
                  checked={isAllSelected}
                  onCheckedChange={onToggleSelectAll}
                  className="border-white/20"
                />
              </TableHead>
              <TableHead className="text-gray-300">Title</TableHead>
              <TableHead className="text-gray-300">Channel</TableHead>
              <TableHead className="text-gray-300">Status</TableHead>
              <TableHead className="text-gray-300">Preferences</TableHead>
              <TableHead className="text-gray-300">Banner</TableHead>
              <TableHead className="text-gray-300">WordPress</TableHead>
              <TableHead className="text-gray-300">Created</TableHead>
              <TableHead className="text-gray-300">Published</TableHead>
              <TableHead className="text-gray-300 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {articles.map((article) => {
              // Clean the article data for display
              const cleanTitle = cleanArticleTitle(article.title);
              const cleanExcerpt = article.excerpt ? 
                extractExcerpt(article.excerpt, 80) : 
                extractExcerpt(article.content || '', 80);
              
              const preferencesScore = getPreferencesScore(article);
              const wordpressUrl = getWordPressPostUrl(article.wordpress_post_id || 0);

              return (
                <TableRow 
                  key={article.id} 
                  className="border-b border-white/10 hover:bg-white/5"
                >
                  <TableCell>
                    <Checkbox
                      checked={selectedArticles.includes(article.id)}
                      onCheckedChange={() => onToggleSelection(article.id)}
                      className="border-white/20"
                    />
                  </TableCell>
                  
                  <TableCell className="max-w-xs">
                    <div>
                      <div className="font-medium text-white text-sm">
                        {truncateText(cleanTitle, 60)}
                      </div>
                      {cleanExcerpt && (
                        <div className="text-xs text-gray-400 mt-1">
                          {cleanExcerpt}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  
                  <TableCell>
                    <span className="text-sm text-gray-300">
                      {article.channel_name || 'Unknown'}
                    </span>
                  </TableCell>
                  
                  <TableCell>
                    <Badge className={getStatusColor(article.status)}>
                      {article.status}
                    </Badge>
                  </TableCell>
                  
                  <TableCell>
                    {preferencesScore !== null ? (
                      <Badge className={getPreferencesScoreColor(preferencesScore)}>
                        {preferencesScore}%
                      </Badge>
                    ) : (
                      <Badge className="bg-gray-500/20 text-gray-400">
                        N/A
                      </Badge>
                    )}
                  </TableCell>

                  <TableCell>
                    {article.featured_image_url ? (
                      <Button
                        onClick={() => openBannerPreview(article)}
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-purple-400 hover:text-purple-300 hover:bg-purple-500/10"
                        title="Preview banner"
                      >
                        <Image className="h-4 w-4" />
                      </Button>
                    ) : (
                      <span className="text-xs text-gray-500">No banner</span>
                    )}
                  </TableCell>

                  <TableCell>
                    {wordpressUrl ? (
                      <Button
                        onClick={() => window.open(wordpressUrl, '_blank')}
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10"
                        title="View article on WordPress"
                      >
                        <Globe className="h-4 w-4" />
                      </Button>
                    ) : (
                      <span className="text-xs text-gray-500">Not published</span>
                    )}
                  </TableCell>
                  
                  <TableCell>
                    <span className="text-sm text-gray-300">
                      {formatDate(article.created_at)}
                    </span>
                  </TableCell>
                  
                  <TableCell>
                    <span className="text-sm text-gray-300">
                      {article.published_at ? formatDate(article.published_at) : '-'}
                    </span>
                  </TableCell>
                  
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        onClick={() => {
                          console.log('Preview button clicked for article:', article.title);
                          handleViewArticle(article);
                        }}
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-white/10"
                        title="Preview article"
                        disabled={!onViewArticle}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      
                      {publishingMode === 'manual' && article.status === 'pending' && (
                        <>
                          <Button
                            onClick={() => onStatusUpdate(article.id, 'published')}
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-green-400 hover:text-green-300 hover:bg-green-500/10"
                            title="Approve and publish"
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button
                            onClick={() => onStatusUpdate(article.id, 'rejected')}
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                            title="Reject article"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                      
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-white/10"
                            title="More actions"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-slate-900 border-white/10">
                          <DropdownMenuItem onClick={() => handleViewArticle(article)}>
                            View Details
                          </DropdownMenuItem>
                          {article.status === 'pending' && (
                            <>
                              <DropdownMenuItem onClick={() => onStatusUpdate(article.id, 'published')}>
                                Approve & Publish
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => onStatusUpdate(article.id, 'rejected')}>
                                Reject
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Banner Preview Modal */}
      <Dialog open={!!selectedBanner} onOpenChange={() => setSelectedBanner(null)}>
        <DialogContent className="max-w-4xl bg-slate-900 border-white/10">
          <DialogHeader>
            <DialogTitle className="text-white">Article Banner Preview</DialogTitle>
            <p className="text-gray-300 text-sm">{selectedBanner?.title}</p>
          </DialogHeader>
          
          {selectedBanner && (
            <div className="flex justify-center p-4">
              <img 
                src={selectedBanner.url} 
                alt={`Banner for ${selectedBanner.title}`}
                className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-lg"
                onError={(e) => {
                  e.currentTarget.src = '/placeholder.svg';
                }}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
