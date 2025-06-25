
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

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
  return (
    <Dialog open={!!article} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-4xl bg-slate-900 border-white/10 max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-white">Article Preview</DialogTitle>
        </DialogHeader>
        
        {article && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-white mb-2">{article.title}</h2>
              <div className="text-sm text-gray-400 mb-4">
                Channel: {article.channel_name || 'Unknown'} | 
                Status: {article.status} | 
                Created: {new Date(article.created_at).toLocaleDateString()}
              </div>
            </div>
            
            {article.featured_image_url && (
              <div className="mb-4">
                <img 
                  src={article.featured_image_url} 
                  alt="Article banner"
                  className="max-w-full h-auto rounded-lg"
                />
              </div>
            )}
            
            {article.excerpt && (
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-white mb-2">Excerpt</h3>
                <p className="text-gray-300">{article.excerpt}</p>
              </div>
            )}
            
            <div>
              <h3 className="text-lg font-semibold text-white mb-2">Content</h3>
              <div 
                className="text-gray-300 prose prose-invert max-w-none"
                dangerouslySetInnerHTML={{ 
                  __html: article.content || 'No content available' 
                }}
              />
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
