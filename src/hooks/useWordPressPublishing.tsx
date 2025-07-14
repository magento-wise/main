import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { createWordPressClient, WordPressPost } from '@/utils/WordPressApiClient';

export interface PublishingResult {
  success: boolean;
  postId?: number;
  postUrl?: string;
  error?: string;
}

export const useWordPressPublishing = () => {
  const [isPublishing, setIsPublishing] = useState(false);
  const { toast } = useToast();

  const publishToWordPress = async (articleId: string): Promise<PublishingResult> => {
    setIsPublishing(true);
    
    try {
      // Get article data
      const { data: article, error: articleError } = await supabase
        .from('articles')
        .select('*')
        .eq('id', articleId)
        .single();

      if (articleError || !article) {
        throw new Error('Article not found');
      }

      // Get customer's WordPress credentials
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('wordpress_url, wordpress_username, wordpress_password, wordpress_default_category')
        .eq('id', article.customer_id)
        .single();

      if (customerError || !customer) {
        throw new Error('Customer not found');
      }

      if (!customer.wordpress_url || !customer.wordpress_username || !customer.wordpress_password) {
        throw new Error('WordPress credentials not configured. Please set up your WordPress connection in settings.');
      }

      // Get article banner if exists
      const { data: banner } = await supabase
        .from('article_banners')
        .select('banner_url')
        .eq('article_id', articleId)
        .single();

      // Create WordPress client
      const wpClient = createWordPressClient(
        customer.wordpress_url,
        customer.wordpress_username,
        customer.wordpress_password
      );

      // Prepare post data
      const postData: WordPressPost = {
        title: article.title,
        content: article.content || '',
        status: 'publish',
        excerpt: article.excerpt || undefined,
        categories: customer.wordpress_default_category ? [parseInt(customer.wordpress_default_category)] : undefined
      };

      // Apply custom publishing settings if they exist
      const articleData = article as any;
      if (articleData.wordpress_settings) {
        const settings = articleData.wordpress_settings;
        if (settings.category) postData.categories = [settings.category];
        if (settings.excerpt) postData.excerpt = settings.excerpt;
        if (settings.status) postData.status = settings.status;
        if (settings.author) postData.author = settings.author;
      }

      // Upload banner as featured image if exists
      let featuredImageId: number | undefined;
      if (banner?.banner_url) {
        try {
          // Download banner and upload to WordPress
          const response = await fetch(banner.banner_url);
          const blob = await response.blob();
          const file = new File([blob], 'featured-image.jpg', { type: 'image/jpeg' });
          
          const mediaResult = await wpClient.uploadMedia(file, `${article.title} - Featured Image`);
          if (mediaResult.success && mediaResult.data) {
            featuredImageId = mediaResult.data.id;
            postData.featured_media = featuredImageId;
          }
        } catch (mediaError) {
          console.warn('Failed to upload featured image:', mediaError);
          // Continue without featured image
        }
      }

      // Create the post
      const result = await wpClient.createPost(postData);

      if (!result.success || !result.data) {
        throw new Error(result.error || 'Failed to create WordPress post');
      }

      const wpPost = result.data;

      // Update article in database
      const { error: updateError } = await supabase
        .from('articles')
        .update({
          status: 'published',
          published_at: new Date().toISOString(),
          wordpress_post_id: wpPost.id,
          wordpress_url: wpPost.link,
          workflow_stage: 'published'
        })
        .eq('id', articleId);

      if (updateError) {
        console.error('Failed to update article status:', updateError);
        // Don't throw here as the post was successfully created
      }

      // Log the publishing event
      await supabase
        .from('publishing_queue')
        .update({
          status: 'published',
          published_at: new Date().toISOString(),
          wordpress_post_id: wpPost.id
        })
        .eq('article_id', articleId);

      toast({
        title: "Published successfully!",
        description: `Article "${article.title}" has been published to ${customer.wordpress_url}`,
      });

      return {
        success: true,
        postId: wpPost.id,
        postUrl: wpPost.link
      };

    } catch (error: any) {
      console.error('Publishing error:', error);
      
      toast({
        title: "Publishing failed",
        description: error.message || 'An unexpected error occurred',
        variant: "destructive"
      });

      // Log the failed attempt
      await supabase
        .from('publishing_queue')
        .update({
          status: 'failed',
          error_message: error.message
        })
        .eq('article_id', articleId);

      return {
        success: false,
        error: error.message
      };
    } finally {
      setIsPublishing(false);
    }
  };

  const schedulePublishing = async (articleId: string, scheduledDate: Date): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('articles')
        .update({
          scheduled_publish_at: scheduledDate.toISOString()
        })
        .eq('id', articleId);

      if (error) throw error;

      toast({
        title: "Scheduled successfully",
        description: `Article will be published on ${scheduledDate.toLocaleDateString()} at ${scheduledDate.toLocaleTimeString()}`,
      });

      return true;
    } catch (error: any) {
      toast({
        title: "Scheduling failed",
        description: error.message,
        variant: "destructive"
      });
      return false;
    }
  };

  const removeFromQueue = async (articleId: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('articles')
        .update({
          workflow_stage: 'awaiting_banner_approval'
        })
        .eq('id', articleId);

      if (error) throw error;

      // Remove from publishing queue
      await supabase
        .from('publishing_queue')
        .delete()
        .eq('article_id', articleId);

      toast({
        title: "Removed from queue",
        description: "Article has been moved back to banner approval stage",
      });

      return true;
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
      return false;
    }
  };

  return {
    publishToWordPress,
    schedulePublishing,
    removeFromQueue,
    isPublishing
  };
};