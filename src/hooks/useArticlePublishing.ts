import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { ArticlePublishingService, PublishingResult } from '@/services/ArticlePublishingService';
import { toast } from '@/hooks/use-toast';

export const useArticlePublishing = () => {
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishingArticleId, setPublishingArticleId] = useState<string | null>(null);

  /**
   * Get current user ID
   */
  const getCurrentUserId = async (): Promise<string | null> => {
    const { data: { user } } = await supabase.auth.getUser();
    return user?.id || null;
  };

  /**
   * Publish a single article
   */
  const publishArticle = useCallback(async (articleId: string): Promise<PublishingResult> => {
    const userId = await getCurrentUserId();
    
    if (!userId) {
      toast({
        title: "Authentication Error",
        description: "Please log in to publish articles",
        variant: "destructive"
      });
      return { success: false, error: "User not authenticated" };
    }

    setIsPublishing(true);
    setPublishingArticleId(articleId);

    try {
      console.log(`🚀 Publishing article ${articleId}`);
      
      // Show publishing started toast
      toast({
        title: "Publishing Started",
        description: "Started publishing 1 article(s).",
      });

      const result = await ArticlePublishingService.publishArticle(articleId, userId);

      if (result.success) {
        toast({
          title: "✅ Published Successfully",
          description: `Article "${result.wordpressPostId ? `(WP ID: ${result.wordpressPostId})` : ''}" has been published to WordPress`,
        });
      } else {
        toast({
          title: "❌ Publishing Failed",
          description: result.error || "Failed to publish article",
          variant: "destructive"
        });
      }

      return result;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown publishing error";
      
      toast({
        title: "❌ Publishing Error",
        description: errorMessage,
        variant: "destructive"
      });

      return {
        success: false,
        error: errorMessage
      };

    } finally {
      setIsPublishing(false);
      setPublishingArticleId(null);
    }
  }, []);

  /**
   * Bulk publish multiple articles
   */
  const bulkPublishArticles = useCallback(async (articleIds: string[]): Promise<{
    success: boolean;
    published: number;
    failed: number;
    errors: string[];
  }> => {
    const userId = await getCurrentUserId();
    
    if (!userId) {
      toast({
        title: "Authentication Error",
        description: "Please log in to publish articles",
        variant: "destructive"
      });
      return { success: false, published: 0, failed: articleIds.length, errors: ["User not authenticated"] };
    }

    if (articleIds.length === 0) {
      return { success: true, published: 0, failed: 0, errors: [] };
    }

    setIsPublishing(true);

    try {
      console.log(`🚀 Bulk publishing ${articleIds.length} articles`);
      
      // Show publishing started toast
      toast({
        title: "Publishing Started",
        description: `Started publishing ${articleIds.length} article(s).`,
      });

      const result = await ArticlePublishingService.bulkPublishArticles(articleIds, userId);

      if (result.success) {
        toast({
          title: "✅ Bulk Publishing Complete",
          description: `Successfully published ${result.published} article(s)`,
        });
      } else {
        toast({
          title: "⚠️ Partial Publishing Complete",
          description: `Published ${result.published} article(s), ${result.failed} failed`,
          variant: "destructive"
        });
      }

      return result;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown bulk publishing error";
      
      toast({
        title: "❌ Bulk Publishing Error",
        description: errorMessage,
        variant: "destructive"
      });

      return {
        success: false,
        published: 0,
        failed: articleIds.length,
        errors: [errorMessage]
      };

    } finally {
      setIsPublishing(false);
    }
  }, []);

  /**
   * Check if a specific article is currently being published
   */
  const isArticlePublishing = useCallback((articleId: string): boolean => {
    return isPublishing && publishingArticleId === articleId;
  }, [isPublishing, publishingArticleId]);

  return {
    publishArticle,
    bulkPublishArticles,
    isPublishing,
    isArticlePublishing,
    publishingArticleId
  };
}; 