import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export class CleanApprovalService {
  private static processingSet = new Set<string>();

  static async approveAndGenerate(previewId: string, userId?: string) {
    if (this.processingSet.has(previewId)) {
      return { success: false, message: 'Already processing' };
    }

    this.processingSet.add(previewId);

    try {
      console.log('🚀 CleanApprovalService: Starting approval for preview:', previewId);

      // Use the correct RPC function that triggers full AI generation
      const { data: result, error } = await supabase.rpc(
        'approve_preview_standalone',
        { 
          p_preview_id: previewId,
          p_user_id: userId
        }
      );

      if (error || !result?.success) {
        console.error('❌ Database function failed:', error || result?.error);
        throw new Error(result?.error || error?.message || 'Failed to process preview');
      }

      console.log('✅ Preview approved and AI generation triggered:', result);

      toast.success('Preview Approved! 🎉', {
        description: "AI is now generating your full article...",
      });

      return {
        success: true,
        article_id: result.article_id,
        message: 'AI generation started successfully'
      };

    } catch (error: any) {
      console.error('❌ CleanApprovalService error:', error);
      
      toast.error('Approval Failed', {
        description: error.message || 'An unexpected error occurred',
      });

      return { success: false, message: error.message || 'Unknown error' };
    } finally {
      this.processingSet.delete(previewId);
    }
  }

  static isProcessing(previewId: string): boolean {
    return this.processingSet.has(previewId);
  }

  static async bulkApproveAndGenerate(previewIds: string[]) {
    const results = [];
    
    for (const previewId of previewIds) {
      const result = await this.approveAndGenerate(previewId);
      results.push({ previewId, ...result });
      
      // Small delay to prevent overwhelming the system
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    const successCount = results.filter(r => r.success).length;
    const totalCount = results.length;
    
    if (successCount === totalCount) {
      toast.success(`All ${totalCount} previews approved! AI generation started 🎉`);
    } else {
      toast.error(`${successCount}/${totalCount} previews approved successfully`);
    }
    
    return results;
  }
}