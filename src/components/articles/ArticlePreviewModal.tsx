
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ExternalLink, Youtube } from 'lucide-react';
import { extractVideoUrl } from '@/utils/contentUtils';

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

interface ArticlePreviewModalProps {
  article: Article | null;
  onClose: () => void;
}

export const ArticlePreviewModal = ({ article, onClose }: ArticlePreviewModalProps) => {
  if (!article) return null;

  const videoUrl = extractVideoUrl(article.content || '');

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-500/20 text-green-400';
      case 'published': return 'bg-blue-500/20 text-blue-400';
      case 'rejected': return 'bg-red-500/20 text-red-400';
      default: return 'bg-yellow-500/20 text-yellow-400';
    }
  };

  return (
    <Dialog open={!!article} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-slate-900 border-slate-700">
        <DialogHeader className="space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <DialogTitle className="text-xl font-bold text-white mb-2">
                {article.title}
              </DialogTitle>
              <div className="flex items-center gap-4 text-sm text-gray-400">
                <span>Channel: {article.channel_name || 'Unknown'}</span>
                <Badge className={getStatusColor(article.status)}>
                  {article.status}
                </Badge>
                <span>{new Date(article.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
          
          {/* Source Video Link */}
          {videoUrl && (
            <div className="flex items-center gap-2 p-3 bg-slate-800 rounded-lg border border-slate-700">
              <Youtube className="w-5 h-5 text-red-500" />
              <span className="text-gray-300 text-sm">Source Video:</span>
              <Button
                variant="link"
                size="sm"
                className="text-blue-400 hover:text-blue-300 p-0 h-auto"
                onClick={() => window.open(videoUrl, '_blank')}
              >
                Watch Original Video
                <ExternalLink className="w-3 h-3 ml-1" />
              </Button>
            </div>
          )}
        </DialogHeader>

        <div className="space-y-4">
          {article.excerpt && (
            <div className="p-4 bg-slate-800 rounded-lg border border-slate-700">
              <h4 className="font-semibold text-white mb-2">Excerpt</h4>
              <p className="text-gray-300 text-sm leading-relaxed">{article.excerpt}</p>
            </div>
          )}

          <div className="p-4 bg-slate-800 rounded-lg border border-slate-700">
            <h4 className="font-semibold text-white mb-4">Content</h4>
            <div className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">
              {article.content || 'No content available.'}
            </div>
          </div>

          {article.featured_image_url && (
            <div className="p-4 bg-slate-800 rounded-lg border border-slate-700">
              <h4 className="font-semibold text-white mb-2">Featured Image</h4>
              <img 
                src={article.featured_image_url} 
                alt="Featured image"
                className="max-w-full h-auto rounded-lg"
              />
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
