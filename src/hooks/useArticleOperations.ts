
import { supabase } from '@/integrations/supabase/client';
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

export const useArticleOperations = (
  setArticles: React.Dispatch<React.SetStateAction<Article[]>>,
  setSelectedArticles: React.Dispatch<React.SetStateAction<string[]>>
) => {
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

  return {
    handleStatusUpdate
  };
};
