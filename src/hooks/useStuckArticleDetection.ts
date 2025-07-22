import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface StuckArticle {
  id: string;
  title: string;
  workflow_stage: string;
  status: string;
  stuck_duration_minutes: number;
  last_updated: string;
  stage_display_name: string;
  can_retry: boolean;
  preview_id?: string;
}

interface StuckArticleDetectionResult {
  stuckArticles: StuckArticle[];
  totalStuck: number;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  retryArticle: (articleId: string) => Promise<boolean>;
  retryBulkArticles: (articleIds: string[]) => Promise<{ success: number; failed: number; errors: string[] }>;
}

const STUCK_THRESHOLD_MINUTES = 15;

const getStageDisplayName = (workflow_stage: string, status: string): string => {
  switch (workflow_stage) {
    case 'queued_for_generation':
      return 'Content Generation Queue';
    case 'generating':
      return 'Generating Full Article';
    case 'awaiting_final_approval':
      return 'Final Approval';
    case 'awaiting_banner_approval':
      return 'Banner Approval';
    case 'generating_banner':
      return 'Banner Generation';
    case 'publishing':
      return 'Publishing Queue';
    default:
      return `${workflow_stage} (${status})`;
  }
};

const canRetryStage = (workflow_stage: string): boolean => {
  return ['queued_for_generation', 'generating', 'generating_banner', 'awaiting_banner_approval', 'awaiting_final_approval'].includes(workflow_stage);
};

export const useStuckArticleDetection = (): StuckArticleDetectionResult => {
  const { user } = useAuth();
  const [stuckArticles, setStuckArticles] = useState<StuckArticle[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const detectStuckArticles = async () => {
    if (!user) return;

    setIsLoading(true);
    setError(null);

    try {
      // Get customer ID
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!customer) {
        setStuckArticles([]);
        return;
      }

      // Query for potentially stuck articles
      const { data: articles } = await supabase
        .from('articles')
        .select(`
          id, 
          title, 
          workflow_stage, 
          status,
          preview_id,
          created_at,
          queued_for_generation_at,
          full_article_generated_at,
          final_approval_at
        `)
        .eq('customer_id', customer.id)
        .in('workflow_stage', [
          'queued_for_generation',
          'generating', 
          'awaiting_final_approval',
          'awaiting_banner_approval',
          'generating_banner',
          'publishing'
        ])
        .neq('status', 'published');

      // Process articles to detect stuck ones
      const stuck: StuckArticle[] = [];
      const now = new Date();

      articles?.forEach(article => {
        let lastUpdated = new Date(article.created_at);
        
        // Determine the most recent timestamp based on workflow stage
        if (article.workflow_stage === 'queued_for_generation' && article.queued_for_generation_at) {
          lastUpdated = new Date(article.queued_for_generation_at);
        } else if (article.workflow_stage === 'awaiting_final_approval' && article.full_article_generated_at) {
          lastUpdated = new Date(article.full_article_generated_at);
        } else if (article.workflow_stage === 'awaiting_banner_approval' && article.final_approval_at) {
          lastUpdated = new Date(article.final_approval_at);
        }

        const diffMs = now.getTime() - lastUpdated.getTime();
        const diffMinutes = Math.floor(diffMs / 60000);

        if (diffMinutes >= STUCK_THRESHOLD_MINUTES) {
          stuck.push({
            id: article.id,
            title: article.title,
            workflow_stage: article.workflow_stage,
            status: article.status,
            stuck_duration_minutes: diffMinutes,
            last_updated: lastUpdated.toISOString(),
            stage_display_name: getStageDisplayName(article.workflow_stage, article.status),
            can_retry: canRetryStage(article.workflow_stage),
            preview_id: article.preview_id
          });
        }
      });

      setStuckArticles(stuck);
    } catch (err) {
      console.error('Error detecting stuck articles:', err);
      setError('Failed to detect stuck articles');
    } finally {
      setIsLoading(false);
    }
  };

  const retryArticle = async (articleId: string): Promise<boolean> => {
    try {
      const article = stuckArticles.find(a => a.id === articleId);
      if (!article) return false;

      // Get customer ID
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user?.id)
        .single();

      if (!customer) return false;

      // Call the appropriate retry function based on workflow stage
      if (article.workflow_stage === 'queued_for_generation' || article.workflow_stage === 'generating') {
        // Trigger article generation using Supabase client for proper authentication
        const { data, error } = await supabase.functions.invoke('unified-article-generation', {
          body: {
            article_id: articleId,
            user_id: user?.id,
            customer_id: customer.id,
            retry: true
          }
        });

        if (error) {
          console.error('Article generation retry error:', error);
          return false;
        }

        return true;
      } else if (article.workflow_stage === 'generating_banner' || article.workflow_stage === 'awaiting_banner_approval') {
        // Trigger banner generation using Supabase client for proper authentication
        const { data, error } = await supabase.functions.invoke('auto-banner-generation', {
          body: {
            articleId: articleId,
            userId: user?.id,
            customerId: customer.id,
            retry: true
          }
        });

        if (error) {
          console.error('Banner generation retry error:', error);
          return false;
        }

        return true;
      } else if (article.workflow_stage === 'awaiting_final_approval') {
        // Trigger banner generation for articles stuck in final approval stage
        const { data, error } = await supabase.functions.invoke('auto-banner-generation', {
          body: {
            articleId: articleId,
            userId: user?.id,
            customerId: customer.id,
            retry: true
          }
        });

        if (error) {
          console.error('Banner generation retry error for final approval stage:', error);
          return false;
        }

        return true;
      }

      return false;
    } catch (error) {
      console.error('Error retrying article:', error);
      return false;
    }
  };

  const retryBulkArticles = async (articleIds: string[]): Promise<{ success: number; failed: number; errors: string[] }> => {
    const results = { success: 0, failed: 0, errors: [] as string[] };
    
    // Add throttling to prevent system overload
    const RETRY_DELAY_MS = 2000; // 2 seconds between retries
    const BATCH_SIZE = 3; // Process 3 articles at a time
    
    console.log(`Starting bulk retry for ${articleIds.length} articles with ${RETRY_DELAY_MS}ms delay between batches`);
    
    // Process articles in batches to prevent overload
    for (let i = 0; i < articleIds.length; i += BATCH_SIZE) {
      const batch = articleIds.slice(i, i + BATCH_SIZE);
      
      // Process current batch
      const batchPromises = batch.map(async (articleId) => {
        try {
          const success = await retryArticle(articleId);
          if (success) {
            results.success++;
            console.log(`✅ Successfully retried article: ${articleId}`);
          } else {
            results.failed++;
            results.errors.push(`Failed to retry article: ${articleId}`);
            console.log(`❌ Failed to retry article: ${articleId}`);
          }
        } catch (error) {
          results.failed++;
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          results.errors.push(`Error retrying article ${articleId}: ${errorMessage}`);
          console.error(`🚨 Error retrying article ${articleId}:`, error);
        }
      });
      
      // Wait for current batch to complete
      await Promise.all(batchPromises);
      
      // Add delay between batches (except for the last batch)
      if (i + BATCH_SIZE < articleIds.length) {
        console.log(`⏳ Waiting ${RETRY_DELAY_MS}ms before processing next batch...`);
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
      }
    }
    
    return results;
  };

  // Auto-refresh every 60 seconds
  useEffect(() => {
    if (user) {
      detectStuckArticles();
      const interval = setInterval(detectStuckArticles, 60000);
      return () => clearInterval(interval);
    }
  }, [user]);

  return {
    stuckArticles,
    totalStuck: stuckArticles.length,
    isLoading,
    error,
    refetch: detectStuckArticles,
    retryArticle,
    retryBulkArticles
  };
};