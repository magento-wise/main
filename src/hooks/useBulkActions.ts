import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useBulkSelection } from '@/contexts/BulkSelectionContext';
import { useRejectedCountRefresh } from './useRejectedCountRefresh';

type BulkActionType = 'approve' | 'reject' | 'move_to_next' | 'delete';
type StageType = 'new_suggestions' | 'awaiting_final_approval' | 'publishing' | 'published';

interface BulkActionResult {
  success: boolean;
  processed: number;
  failed: number;
  errors: string[];
}

export const useBulkActions = (stage: StageType) => {
  const queryClient = useQueryClient();
  const { selectedItems, clearSelection, setIsProcessing } = useBulkSelection();
  const { refreshRejectedCount } = useRejectedCountRefresh();

  const bulkMutation = useMutation({
    mutationFn: async ({ action, itemIds }: { action: BulkActionType; itemIds: string[] }) => {
      setIsProcessing(true);
      const results: BulkActionResult = {
        success: true,
        processed: 0,
        failed: 0,
        errors: []
      };

      for (const itemId of itemIds) {
        try {
          await performSingleAction(action, itemId, stage);
          results.processed++;
        } catch (error: any) {
          results.failed++;
          results.errors.push(`${itemId}: ${error.message || error}`);
        }
      }

      return { ...results, action };
    },
    onSuccess: async (results) => {
      const { processed, failed, errors, action } = results;
      
      if (processed > 0) {
        toast.success(`Successfully processed ${processed} item${processed > 1 ? 's' : ''}`);
      }
      
      if (failed > 0) {
        toast.error(`Failed to process ${failed} item${failed > 1 ? 's' : ''}`, {
          description: errors.slice(0, 3).join(', ')
        });
      }

      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['new-suggestions'] });
      queryClient.invalidateQueries({ queryKey: ['articles'] });
      queryClient.invalidateQueries({ queryKey: ['publishing-queue'] });
      
      // Refresh rejected count if any delete or reject operations were performed
      if (action === 'delete' || action === 'reject') {
        await refreshRejectedCount();
      }
      
      clearSelection();
    },
    onError: (error: any) => {
      toast.error('Bulk operation failed', {
        description: error.message || 'An unexpected error occurred'
      });
    },
    onSettled: () => {
      setIsProcessing(false);
    }
  });

  const performBulkAction = (action: BulkActionType) => {
    if (selectedItems.size === 0) {
      toast.error('No items selected');
      return;
    }

    const itemIds = Array.from(selectedItems);
    bulkMutation.mutate({ action, itemIds });
  };

  return {
    performBulkAction,
    isLoading: bulkMutation.isPending,
    bulkApprove: () => performBulkAction('approve'),
    bulkReject: () => performBulkAction('reject'),
    bulkMoveToNext: () => performBulkAction('move_to_next'),
    bulkDelete: () => performBulkAction('delete')
  };
};

async function performSingleAction(action: BulkActionType, itemId: string, stage: StageType) {
  switch (stage) {
    case 'new_suggestions':
      return performNewSuggestionsAction(action, itemId);
    case 'awaiting_final_approval':
      return performFinalApprovalAction(action, itemId);
    case 'publishing':
      return performPublishingAction(action, itemId);
    case 'published':
      return performPublishedAction(action, itemId);
    default:
      throw new Error(`Unknown stage: ${stage}`);
  }
}

async function performNewSuggestionsAction(action: BulkActionType, previewId: string) {
  switch (action) {
    case 'approve':
      // Use unified approval service
      const { ApprovalService } = await import('@/services/ApprovalService');
      
      // Get current user and customer info
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');
      
      const { data: preview } = await supabase
        .from('article_previews')
        .select('customer_id')
        .eq('id', previewId)
        .single();
      
      if (!preview) throw new Error('Preview not found');
      
      const result = await ApprovalService.approvePreview({
        previewId,
        userId: user.id,
        customerId: preview.customer_id,
        autoGenerate: true
      });
      
      if (!result.success) throw new Error(result.message);
      break;

    case 'reject':
      const { error: rejectError } = await supabase
        .from('article_previews')
        .update({
          status: 'rejected',
          rejected_at: new Date().toISOString(),
        })
        .eq('id', previewId);

      if (rejectError) throw rejectError;
      break;

    case 'delete':
      const { error: deleteError } = await supabase
        .from('article_previews')
        .delete()
        .eq('id', previewId);

      if (deleteError) throw deleteError;
      break;

    default:
      throw new Error(`Unsupported action for new suggestions: ${action}`);
  }
}

async function performFinalApprovalAction(action: BulkActionType, articleId: string) {
  switch (action) {
    case 'approve':
      const { error: approveError } = await supabase
        .from('articles')
        .update({
          final_approval_at: new Date().toISOString(),
          workflow_stage: 'publishing'
        })
        .eq('id', articleId);

      if (approveError) throw approveError;
      break;

    case 'reject':
      const { error: rejectError } = await supabase
        .from('articles')
        .update({
          workflow_stage: 'draft',
          status: 'draft'
        })
        .eq('id', articleId);

      if (rejectError) throw rejectError;
      break;

    case 'delete':
      const { error: deleteError } = await supabase
        .from('articles')
        .delete()
        .eq('id', articleId);

      if (deleteError) throw deleteError;
      break;

    default:
      throw new Error(`Unsupported action for final approval: ${action}`);
  }
}

async function performPublishingAction(action: BulkActionType, queueId: string) {
  switch (action) {
    case 'approve':
      // Move to immediate publishing
      const { error: publishError } = await supabase
        .from('publishing_queue')
        .update({
          status: 'publishing',
          scheduled_date: new Date().toISOString()
        })
        .eq('id', queueId);

      if (publishError) throw publishError;
      break;

    case 'reject':
      // Remove from publishing queue
      const { error: rejectError } = await supabase
        .from('publishing_queue')
        .update({
          status: 'cancelled'
        })
        .eq('id', queueId);

      if (rejectError) throw rejectError;
      break;

    case 'delete':
      const { error: deleteError } = await supabase
        .from('publishing_queue')
        .delete()
        .eq('id', queueId);

      if (deleteError) throw deleteError;
      break;

    default:
      throw new Error(`Unsupported action for publishing: ${action}`);
  }
}

async function performPublishedAction(action: BulkActionType, articleId: string) {
  switch (action) {
    case 'delete':
      const { error: deleteError } = await supabase
        .from('articles')
        .delete()
        .eq('id', articleId);

      if (deleteError) throw deleteError;
      break;

    default:
      throw new Error(`Unsupported action for published articles: ${action}`);
  }
}