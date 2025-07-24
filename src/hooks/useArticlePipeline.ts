import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface ArticlePipelineActions {
  approveForGeneration: (previewId: string) => Promise<void>;
  approveArticle: (articleId: string) => Promise<void>;
  approveBanner: (articleId: string) => Promise<void>;
  rejectArticle: (articleId: string) => Promise<void>;
  publishArticle: (articleId: string) => Promise<void>;
  isProcessing: (id: string) => boolean;
}

export const useArticlePipeline = (refreshCallback?: () => void, onProcessingStart?: (id: string, title: string, previewId: string, customerId: string) => void): ArticlePipelineActions => {
  const [processingItems, setProcessingItems] = useState<Set<string>>(new Set());

  const setProcessing = useCallback((id: string, processing: boolean) => {
    setProcessingItems(prev => {
      const newSet = new Set(prev);
      if (processing) {
        newSet.add(id);
      } else {
        newSet.delete(id);
      }
      return newSet;
    });
  }, []);

  const approveForGeneration = useCallback(async (previewId: string) => {
    console.log('🔍 Starting atomic approval process for preview:', previewId);
    setProcessing(previewId, true);
    
    try {
      // First, get the preview data to create the processing article
      const { data: previewData, error: previewError } = await supabase
        .from('article_previews')
        .select('id, suggested_title, customer_id')
        .eq('id', previewId)
        .single();

      if (previewError) {
        console.error('❌ Failed to fetch preview data:', previewError);
        throw previewError;
      }

      // Use the new atomic approval function to avoid trigger conflicts
      console.log('📋 Calling atomic approval function...');
      const { data: result, error } = await supabase.rpc('approve_preview_safely', {
        preview_id: previewId
      });

      if (error) {
        console.error('❌ Atomic approval failed:', error);
        throw error;
      }

      console.log('✅ Atomic approval succeeded:', result);
      
      // Create processing article immediately after approval
      const resultData = result as any;
      const articleTitle = resultData?.preview_title || previewData?.suggested_title || 'Article';
      
      if (onProcessingStart && resultData?.article_id) {
        onProcessingStart(
          resultData.article_id,
          articleTitle,
          previewId,
          previewData.customer_id
        );
      }
      
      // Show success toast
      toast({
        title: "Article approved successfully",
        description: `"${articleTitle}" has been moved to generation queue`,
      });

      // Trigger refresh
      refreshCallback?.();
      
    } catch (error) {
      console.error('❌ Error in atomic approval:', error);
      toast({
        title: 'Approval Failed',
        description: `Failed to approve article: ${error.message}`,
        variant: 'destructive'
      });
      throw error;
    } finally {
      setProcessing(previewId, false);
    }
  }, [refreshCallback, setProcessing, onProcessingStart]);

  const approveArticle = useCallback(async (articleId: string) => {
    setProcessing(articleId, true);
    try {
      console.log('📋 Approving article for publishing queue:', articleId);

      const { data, error } = await supabase
        .from('articles')
        .update({
          final_approval_at: new Date().toISOString(),
          workflow_stage: 'publishing',
          status: 'approved'
        })
        .eq('id', articleId)
        .select('id, title')
        .single();

      if (error) throw error;

      toast({
        title: 'Article Approved! 🎉',
        description: `"${data.title}" moved to publishing queue.`,
        duration: 3000
      });

      refreshCallback?.();
    } catch (error) {
      console.error('❌ Error approving article:', error);
      toast({
        title: 'Approval Failed',
        description: 'Failed to approve article',
        variant: 'destructive'
      });
    } finally {
      setProcessing(articleId, false);
    }
  }, [refreshCallback, setProcessing]);

  const approveBanner = useCallback(async (articleId: string) => {
    setProcessing(articleId, true);
    try {
      console.log('📋 Approving article for publishing:', articleId);

      const { data, error } = await supabase
        .from('articles')
        .update({
          workflow_stage: 'publishing'
        })
        .eq('id', articleId)
        .select('id, title')
        .single();

      if (error) throw error;

      toast({
        title: 'Article Approved for Publishing',
        description: `"${data.title}" moved to publishing queue`,
        duration: 3000
      });

      refreshCallback?.();
    } catch (error) {
      console.error('❌ Error approving article for publishing:', error);
      toast({
        title: 'Publishing Approval Failed',
        description: 'Failed to approve article for publishing',
        variant: 'destructive'
      });
    } finally {
      setProcessing(articleId, false);
    }
  }, [refreshCallback, setProcessing]);

  const rejectArticle = useCallback(async (articleId: string) => {
    setProcessing(articleId, true);
    try {
      console.log('📋 Rejecting article:', articleId);

      const { data, error } = await supabase
        .from('articles')
        .update({
          workflow_stage: 'rejected',
          status: 'rejected'
        })
        .eq('id', articleId)
        .select('id, title')
        .single();

      if (error) throw error;

      toast({
        title: 'Article Rejected',
        description: `"${data.title}" removed from pipeline`,
        duration: 3000
      });

      refreshCallback?.();
    } catch (error) {
      console.error('❌ Error rejecting article:', error);
      toast({
        title: 'Rejection Failed',
        description: 'Failed to reject article',
        variant: 'destructive'
      });
    } finally {
      setProcessing(articleId, false);
    }
  }, [refreshCallback, setProcessing]);

  const publishArticle = useCallback(async (articleId: string) => {
    setProcessing(articleId, true);
    try {
      console.log('📋 Publishing article:', articleId);

      const { data, error } = await supabase
        .from('articles')
        .update({
          workflow_stage: 'published',
          status: 'published',
          published_at: new Date().toISOString()
        })
        .eq('id', articleId)
        .select('id, title')
        .single();

      if (error) throw error;

      toast({
        title: 'Article Published',
        description: `"${data.title}" has been published`,
        duration: 3000
      });

      refreshCallback?.();
    } catch (error) {
      console.error('❌ Error publishing article:', error);
      toast({
        title: 'Publishing Failed',
        description: 'Failed to publish article',
        variant: 'destructive'
      });
    } finally {
      setProcessing(articleId, false);
    }
  }, [refreshCallback, setProcessing]);

  const isProcessing = useCallback((id: string) => {
    return processingItems.has(id);
  }, [processingItems]);

  return {
    approveForGeneration,
    approveArticle,
    approveBanner,
    rejectArticle,
    publishArticle,
    isProcessing
  };
};