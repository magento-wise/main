import { useState, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { ArticlePublishingService, PublishingResult } from '@/services/ArticlePublishingService';
import { supabase } from '@/integrations/supabase/client';

export const useArticlePublishing = () => {
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishingArticleId, setPublishingArticleId] = useState<string | null>(null);
  const { toast } = useToast();

  const publishArticle = useCallback(async (articleId: string): Promise<PublishingResult> => {
    if (isPublishing) {
      toast({
        title: "Already Publishing",
        description: "Please wait for the current publishing operation to complete.",
        variant: "destructive"
      });
      return { success: false, error: "Already publishing" };
    }

    setIsPublishing(true);
    setPublishingArticleId(articleId);

    try {
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        throw new Error('User not authenticated');
      }

      console.log(`🚀 Publishing article ${articleId}`);
      
      // Show publishing started toast
      toast({
        title: "Publishing Started",
        description: "Started publishing 1 article(s).",
      });

      const result = await ArticlePublishingService.publishArticle(articleId, user.id);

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
  }, [isPublishing, toast]);

  const bulkPublishArticles = useCallback(async (articleIds: string[]): Promise<PublishingResult[]> => {
    if (isPublishing) {
      toast({
        title: "Already Publishing",
        description: "Please wait for the current publishing operation to complete.",
        variant: "destructive"
      });
      return [];
    }

    setIsPublishing(true);

    try {
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        throw new Error('User not authenticated');
      }

      console.log(`🚀 Bulk publishing ${articleIds.length} articles`);
      
      toast({
        title: "Bulk Publishing Started",
        description: `Started publishing ${articleIds.length} article(s).`,
      });

      const results = await ArticlePublishingService.bulkPublishArticles(articleIds, user.id);

      // Count successes and failures
      const successCount = results.filter(r => r.success).length;
      const failureCount = results.filter(r => !r.success).length;

      if (failureCount === 0) {
        toast({
          title: "✅ Bulk Publishing Complete",
          description: `Successfully published all ${successCount} articles to WordPress`,
        });
      } else if (successCount === 0) {
        toast({
          title: "❌ Bulk Publishing Failed",
          description: `Failed to publish any of the ${articleIds.length} articles`,
          variant: "destructive"
        });
      } else {
        toast({
          title: "⚠️ Partial Publishing Complete",
          description: `Published ${successCount} articles, ${failureCount} failed`,
          variant: "destructive"
        });
      }

      return results;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown publishing error";
      
      toast({
        title: "❌ Bulk Publishing Error",
        description: errorMessage,
        variant: "destructive"
      });

      return articleIds.map(() => ({
        success: false,
        error: errorMessage
      }));

    } finally {
      setIsPublishing(false);
    }
  }, [isPublishing, toast]);

  const isArticlePublishing = useCallback((articleId: string): boolean => {
    return isPublishing && publishingArticleId === articleId;
  }, [isPublishing, publishingArticleId]);

  return {
    publishArticle,
    bulkPublishArticles,
    isPublishing,
    isArticlePublishing
  };
}; 