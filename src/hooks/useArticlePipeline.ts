import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface PreviewData {
  id: string;
  suggested_title: string;
  user_id: string;
}

interface ApprovalRequest {
  previewId: string;
  userId: string;
  autoGenerate?: boolean;
}

export const useArticlePipeline = () => {
  const queryClient = useQueryClient();

  const approvePreview = useMutation({
    mutationFn: async ({ previewId, userId, autoGenerate = true }: ApprovalRequest) => {
      // Get preview data
      const { data: previewData, error: previewError } = await supabase
        .from('article_previews')
        .select('id, suggested_title, user_id')
        .eq('id', previewId)
        .single();

      if (previewError || !previewData) {
        throw new Error('Preview not found');
      }

      // Use ApprovalService for unified approval
      const { ApprovalService } = await import('@/services/ApprovalService');
      
      const result = await ApprovalService.approvePreview({
        previewId,
        userId: previewData.user_id,
        autoGenerate
      });

      if (!result.success) {
        throw new Error(result.message);
      }

      return {
        previewId,
        articleId: result.articleId,
        title: previewData.suggested_title,
        userId: previewData.user_id
      };
    },
    onSuccess: (data) => {
      toast.success('Article preview approved successfully!');
      queryClient.invalidateQueries({ queryKey: ['new-suggestions'] });
      queryClient.invalidateQueries({ queryKey: ['articles'] });
    },
    onError: (error) => {
      console.error('Error approving preview:', error);
      toast.error('Failed to approve article preview');
    }
  });

  const rejectPreview = useMutation({
    mutationFn: async (previewId: string) => {
      const { error } = await supabase
        .from('article_previews')
        .update({
          status: 'rejected',
          rejected_at: new Date().toISOString(),
        })
        .eq('id', previewId);

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Article preview rejected');
      queryClient.invalidateQueries({ queryKey: ['new-suggestions'] });
    },
    onError: (error) => {
      console.error('Error rejecting preview:', error);
      toast.error('Failed to reject article preview');
    }
  });

  return {
    approvePreview,
    rejectPreview
  };
};