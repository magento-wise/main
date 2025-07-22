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
  return ['queued_for_generation', 'generating', 'generating_banner', 'awaiting_banner_approval'].includes(workflow_stage);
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
        // Trigger article generation
        const response = await fetch('https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/unified-article-generation', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k`
          },
          body: JSON.stringify({
            article_id: articleId,
            user_id: user?.id,
            customer_id: customer.id,
            retry: true
          })
        });

        return response.ok;
      } else if (article.workflow_stage === 'generating_banner' || article.workflow_stage === 'awaiting_banner_approval') {
        // Trigger banner generation
        const response = await fetch('https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/auto-banner-generation', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k`
          },
          body: JSON.stringify({
            articleId: articleId,
            userId: user?.id,
            customerId: customer.id,
            retry: true
          })
        });

        return response.ok;
      }

      return false;
    } catch (error) {
      console.error('Error retrying article:', error);
      return false;
    }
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
    retryArticle
  };
};