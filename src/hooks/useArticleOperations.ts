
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
  workflow_stage: 'draft' | 'processing' | 'awaiting_final_approval' | 'awaiting_banner_approval' | 'generating_banner' | 'publishing' | 'published';
  featured_image_url?: string;
  wordpress_post_id?: number;
  created_at: string;
  published_at?: string;
  final_approval_at?: string;
  analytics_data?: {
    strategy_settings_used?: any;
    generation_metadata?: any;
  };
}

// New WordPress publishing function that works with the DevTools approach
const publishToWordPressNew = async (articleData: { title: string; content: string; excerpt?: string }) => {
  try {
    // Get WordPress credentials from user_wp_credentials table (new approach)
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    console.log('Fetching WordPress credentials for user:', user.id);

    // Get the most recent active WordPress connection
    const { data: wpCredentials, error: wpError } = await supabase
      .from('user_wp_credentials')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'connected')
      .order('updated_at', { ascending: false })
      .limit(1)
      .single();

    console.log('WordPress credentials query result:', { wpCredentials, wpError });

    if (wpError) {
      console.error('Error fetching WordPress credentials:', wpError);
      throw new Error(`Database error: ${wpError.message}`);
    }

    if (!wpCredentials) {
      throw new Error('WordPress connection not found. Please connect your WordPress site in Integrations page first.');
    }

    console.log('Using WordPress credentials:', {
      url: wpCredentials.wp_url,
      username: wpCredentials.wp_username,
      hasPassword: !!wpCredentials.wp_password
    });

    // Clean URL and prepare authentication
    const cleanUrl = wpCredentials.wp_url.replace(/\/$/, '');
    const credentials = btoa(`${wpCredentials.wp_username}:${wpCredentials.wp_password}`);

    // Prepare post data with proper typing
    const postData: { title: string; content: string; status: string; excerpt?: string } = {
      title: articleData.title,
      content: articleData.content,
      status: 'publish'
    };

    if (articleData.excerpt) {
      postData.excerpt = articleData.excerpt;
    }

    console.log('Publishing post to WordPress:', postData);

    // Make WordPress API request
    const response = await fetch(`${cleanUrl}/wp-json/wp/v2/posts`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${credentials}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(postData)
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`WordPress API error: ${response.status} - ${errorData}`);
    }

    const result = await response.json();
    console.log('WordPress post created successfully:', result);

    return {
      success: true,
      data: result
    };

  } catch (error: any) {
    console.error('WordPress publishing failed:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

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

      // If trying to publish, attempt to publish to WordPress
      if (newStatus === 'published') {
        console.log('Attempting to publish article to WordPress...');
        
        // Use the new WordPress publishing method
        const publishResult = await publishToWordPressNew({
          title: article.title,
          content: article.content || '',
          excerpt: article.excerpt
        });

        if (!publishResult.success) {
          toast({
            title: "WordPress Publishing Failed",
            description: publishResult.error || "Failed to publish to WordPress",
            variant: "destructive"
          });
          return;
        }

        // Update article with WordPress post ID if successful
        const { error: updateError } = await supabase
          .from('articles')
          .update({ 
            status: newStatus,
            workflow_stage: 'published',
            wordpress_post_id: publishResult.data?.id,
            published_at: new Date().toISOString()
          })
          .eq('id', id);

        if (updateError) throw updateError;

        toast({
          title: "Success! 🚀",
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
            workflow_stage: newStatus === 'published' ? 'published' : articleItem.workflow_stage,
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
