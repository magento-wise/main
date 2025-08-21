import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface BulkActionRequest {
  previewIds: string[];
  userId: string;
}

export const useBulkActions = () => {
  const queryClient = useQueryClient();

  const bulkApprove = useMutation({
    mutationFn: async ({ previewIds, userId }: BulkActionRequest) => {
      const results = [];
      
      for (const previewId of previewIds) {
        try {
          // Get preview data
          const { data: preview, error: previewError } = await supabase
            .from('article_previews')
            .select('user_id')
            .eq('id', previewId)
            .single();

          if (previewError || !preview) {
            results.push({ previewId, success: false, error: 'Preview not found' });
            continue;
          }

          // Use ApprovalService for unified approval
          const { ApprovalService } = await import('@/services/ApprovalService');
          
          const result = await ApprovalService.approvePreview({
            previewId,
            userId: preview.user_id,
            autoGenerate: true
          });

          results.push({
            previewId,
            success: result.success,
            error: result.success ? null : result.message
          });

          // Small delay to prevent database overload
          await new Promise(resolve => setTimeout(resolve, 100));
        } catch (error) {
          results.push({
            previewId,
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }

      return results;
    },
    onSuccess: (results) => {
      const successCount = results.filter(r => r.success).length;
      const failureCount = results.filter(r => !r.success).length;
      
      if (successCount > 0) {
        toast.success(`Successfully approved ${successCount} articles`);
      }
      
      if (failureCount > 0) {
        toast.error(`Failed to approve ${failureCount} articles`);
      }
      
      queryClient.invalidateQueries({ queryKey: ['new-suggestions'] });
      queryClient.invalidateQueries({ queryKey: ['articles'] });
    },
    onError: (error) => {
      console.error('Error in bulk approve:', error);
      toast.error('Bulk approval failed');
    }
  });

  const bulkReject = useMutation({
    mutationFn: async (previewIds: string[]) => {
      const { error } = await supabase
        .from('article_previews')
        .update({
          status: 'rejected',
          rejected_at: new Date().toISOString(),
        })
        .in('id', previewIds);

      if (error) throw error;
      
      return previewIds.length;
    },
    onSuccess: (count) => {
      toast.success(`Successfully rejected ${count} articles`);
      queryClient.invalidateQueries({ queryKey: ['new-suggestions'] });
    },
    onError: (error) => {
      console.error('Error in bulk reject:', error);
      toast.error('Bulk rejection failed');
    }
  });

  return {
    bulkApprove,
    bulkReject
  };
};