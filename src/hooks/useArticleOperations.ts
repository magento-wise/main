
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { publishArticleToWordPress } from '@/utils/wordpressApiUtils';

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
      // Get the article data first
      const { data: article, error: articleError } = await supabase
        .from('articles')
        .select('*')
        .eq('id', id)
        .single();

      if (articleError || !article) {
        throw new Error('Article not found');
      }

      // If trying to publish, check for WordPress credentials first
      if (newStatus === 'published') {
        console.log('Attempting to publish article to WordPress...');
        
        // Get customer WordPress credentials
        const { data: customer, error: customerError } = await supabase
          .from('customers')
          .select('wordpress_url, wordpress_username, wordpress_password')
          .eq('id', article.customer_id)
          .single();

        if (customerError || !customer) {
          throw new Error('Customer not found');
        }

        // Check if WordPress credentials are configured
        if (!customer.wordpress_url || !customer.wordpress_username || !customer.wordpress_password) {
          toast({
            title: "WordPress Not Configured",
            description: "Please configure your WordPress connection in Settings > Integrations before publishing articles.",
            variant: "destructive"
          });
          return;
        }

        // Attempt to publish to WordPress
        const publishResult = await publishArticleToWordPress(article.customer_id, {
          title: article.title,
          content: article.content || '',
          excerpt: article.excerpt,
          status: 'publish'
        });

        if (!publishResult.success) {
          toast({
            title: "WordPress Publishing Failed",
            description: `Failed to publish to WordPress: ${publishResult.error}`,
            variant: "destructive"
          });
          return;
        }

        // Update article with WordPress post ID if successful
        const { error: updateError } = await supabase
          .from('articles')
          .update({ 
            status: newStatus,
            wordpress_post_id: publishResult.data?.id,
            published_at: new Date().toISOString()
          })
          .eq('id', id);

        if (updateError) throw updateError;

        toast({
          title: "Success",
          description: `Article published to WordPress successfully! Post ID: ${publishResult.data?.id}`,
        });
      } else {
        // For non-publish status updates, just update the status
        const { error } = await supabase
          .from('articles')
          .update({ status: newStatus })
          .eq('id', id);

        if (error) throw error;

        toast({
          title: "Success",
          description: `Article status updated to ${newStatus}`,
        });
      }

      // Update local state
      setArticles(prev =>
        prev.map(articleItem =>
          articleItem.id === id ? { 
            ...articleItem, 
            status: newStatus,
            published_at: newStatus === 'published' ? new Date().toISOString() : articleItem.published_at
          } : articleItem
        )
      );
      setSelectedArticles(prev => prev.filter(articleId => articleId !== id));

    } catch (error: any) {
      console.error('Error updating article status:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to update article status",
        variant: "destructive"
      });
    }
  };

  return {
    handleStatusUpdate
  };
};
