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
    console.log('🔍 DEBUGGING: Starting approval process for preview:', previewId);
    setProcessing(previewId, true);
    
    // Create isolated operation that cannot be interrupted
    const performApproval = async () => {
      try {
        console.log('📋 DEBUGGING: Performing approval operation for preview:', previewId);

        // Step 1: Check current state before update
        console.log('🔍 DEBUGGING: Checking current preview state...');
        const { data: currentPreview, error: currentError } = await supabase
          .from('article_previews')
          .select('*')
          .eq('id', previewId)
          .single();

        if (currentError) {
          console.error('❌ DEBUGGING: Error fetching current preview:', currentError);
          throw currentError;
        }

        console.log('📊 DEBUGGING: Current preview state:', {
          id: currentPreview.id,
          status: currentPreview.status,
          generation_article_id: currentPreview.generation_article_id,
          approved_at: currentPreview.approved_at,
          moved_to_generation_at: currentPreview.moved_to_generation_at
        });

        // Step 2: Verify user authentication
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
          console.error('❌ DEBUGGING: Authentication error:', authError);
          throw new Error('User not authenticated');
        }
        console.log('✅ DEBUGGING: User authenticated:', user.id);

        // Step 3: Check RLS permissions by attempting a test query
        console.log('🔍 DEBUGGING: Testing RLS permissions...');
        const { data: testData, error: testError } = await supabase
          .from('article_previews')
          .select('id')
          .eq('user_id', user.id)
          .eq('id', previewId);

        if (testError) {
          console.error('❌ DEBUGGING: RLS permission test failed:', testError);
          throw testError;
        }
        console.log('✅ DEBUGGING: RLS permissions OK, can access preview');

        // Step 4: Perform the actual update with comprehensive logging
        console.log('🔄 DEBUGGING: Executing database update...');
        const updateData = {
          status: 'approved',
          approved_at: new Date().toISOString()
        };
        console.log('📝 DEBUGGING: Update data:', updateData);

        const { data, error } = await supabase
          .from('article_previews')
          .update(updateData)
          .eq('id', previewId)
          .select('id, suggested_title, status, approved_at, generation_article_id')
          .single();

        console.log('📊 DEBUGGING: Database update response:', { data, error });

        if (error) {
          console.error('❌ DEBUGGING: Database update failed:', error);
          throw error;
        }

        console.log('✅ DEBUGGING: Database update successful:', data);

        // Step 5: Verify the update persisted immediately
        console.log('🔍 DEBUGGING: Verifying update persistence...');
        await new Promise(resolve => setTimeout(resolve, 100)); // Small delay

        const { data: verifyData, error: verifyError } = await supabase
          .from('article_previews')
          .select('*')
          .eq('id', previewId)
          .single();

        if (verifyError) {
          console.error('❌ DEBUGGING: Verification query failed:', verifyError);
        } else {
          console.log('📊 DEBUGGING: Verified state after update:', {
            id: verifyData.id,
            status: verifyData.status,
            approved_at: verifyData.approved_at,
            generation_article_id: verifyData.generation_article_id
          });
        }

        // Step 6: Show success message
        toast({
          title: 'Preview Approved',
          description: `"${data.suggested_title}" approved for article generation`,
          duration: 3000
        });

        // Step 7: Schedule verification check after refresh
        setTimeout(async () => {
          console.log('🔍 DEBUGGING: Post-refresh verification check...');
          const { data: postRefreshData, error: postRefreshError } = await supabase
            .from('article_previews')
            .select('*')
            .eq('id', previewId)
            .single();

          if (postRefreshError) {
            console.error('❌ DEBUGGING: Post-refresh verification failed:', postRefreshError);
          } else {
            console.log('📊 DEBUGGING: State after refresh:', {
              id: postRefreshData.id,
              status: postRefreshData.status,
              approved_at: postRefreshData.approved_at,
              generation_article_id: postRefreshData.generation_article_id,
              persistenceCheck: postRefreshData.status === 'approved' ? '✅ PERSISTED' : '❌ REVERTED'
            });
          }
        }, 1000);

        // Trigger refresh in background
        setTimeout(() => {
          console.log('🔄 DEBUGGING: Triggering data refresh...');
          refreshCallback?.();
        }, 500);

        return data;
      } catch (error) {
        console.error('❌ DEBUGGING: Error in approval operation:', error);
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