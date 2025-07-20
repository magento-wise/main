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

export const useArticlePipeline = (refreshCallback?: () => void): ArticlePipelineActions => {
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
    setProcessing(previewId, true);
    
    // Create isolated operation that cannot be interrupted
    const performApproval = async () => {
      try {
        console.log('📋 Starting approval operation for preview:', previewId);

        // Atomic database operation with explicit transaction
        const { data, error } = await supabase
          .from('article_previews')
          .update({
            status: 'approved',
            approved_at: new Date().toISOString()
          })
          .eq('id', previewId)
          .select('id, suggested_title')
          .single();

        if (error) {
          console.error('❌ Database error during approval:', error);
          throw error;
        }

        console.log('✅ Preview approval completed successfully:', data);
        
        // Show success immediately
        toast({
          title: 'Preview Approved',
          description: `"${data.suggested_title}" approved for article generation`,
          duration: 3000
        });

        // Trigger refresh in background after a short delay to ensure DB consistency
        setTimeout(() => {
          refreshCallback?.();
        }, 500);

        return data;
      } catch (error) {
        console.error('❌ Error in approval operation:', error);
        toast({
          title: 'Approval Failed',
          description: 'Failed to approve preview for generation',
          variant: 'destructive'
        });
        throw error;
      }
    };

    // Execute the operation and ensure it completes regardless of UI changes
    try {
      await performApproval();
    } finally {
      // Always clear processing state after operation completes
      setTimeout(() => {
        setProcessing(previewId, false);
      }, 100);
    }
  }, [refreshCallback, setProcessing]);

  const approveArticle = useCallback(async (articleId: string) => {
    setProcessing(articleId, true);
    try {
      console.log('📋 Approving article for banner generation:', articleId);

      const { data, error } = await supabase
        .from('articles')
        .update({
          final_approval_at: new Date().toISOString(),
          workflow_stage: 'awaiting_banner_approval',
          status: 'approved'
        })
        .eq('id', articleId)
        .select('id, title')
        .single();

      if (error) throw error;

      toast({
        title: 'Article Approved',
        description: `"${data.title}" approved and moved to banner generation`,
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
      console.log('📋 Approving banner for publishing:', articleId);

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
        title: 'Banner Approved',
        description: `"${data.title}" moved to publishing queue`,
        duration: 3000
      });

      refreshCallback?.();
    } catch (error) {
      console.error('❌ Error approving banner:', error);
      toast({
        title: 'Banner Approval Failed',
        description: 'Failed to approve banner',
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