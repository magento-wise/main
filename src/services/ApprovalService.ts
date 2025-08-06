import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface ApprovalRequest {
  previewId: string;
  userId: string;
  forceRegenerate?: boolean;
  priority?: 'low' | 'normal' | 'high' | 'urgent';
  autoGenerate?: boolean;
}

export interface ApprovalResult {
  success: boolean;
  articleId?: string;
  message: string;
  error?: string;
}

export class ApprovalService {
  private static processingSet = new Set<string>();
  
  /**
   * Main approval method - replaces all existing approval paths
   */
  static async approvePreview(request: ApprovalRequest): Promise<ApprovalResult> {
    const { previewId, userId } = request;
    
    // Prevent duplicate processing
    if (this.processingSet.has(previewId)) {
      return {
        success: false,
        message: 'Preview is already being processed',
        error: 'ALREADY_PROCESSING'
      };
    }
    
    this.processingSet.add(previewId);
    
    try {
      console.log(`🎯 ApprovalService: Starting approval for preview ${previewId}`);
      
      // Single atomic database call - using new unified approval system
      console.log('🔧 ApprovalService: Calling approve_preview_unified with params:', {
        p_preview_id: previewId,
        p_source: 'approval_service',
        p_session_id: `session_${userId}_${Date.now()}`
      });
      
      const { data, error } = await supabase.rpc('approve_preview_unified', {
        p_preview_id: previewId,
        p_source: 'approval_service',
        p_session_id: `session_${userId}_${Date.now()}`
      });
      
      console.log('🔧 ApprovalService: Database response - data:', data, 'error:', error);
      
      if (error) {
        console.error('❌ ApprovalService: Database error:', error);
        throw error;
      }
      
      // The new unified function returns JSONB directly
      const result = data;
      
      if (result.success) {
        console.log('✅ ApprovalService: Approval successful:', result.article_id);
        
        // Trigger article generation if requested
        if (request.autoGenerate && result.article_id) {
          await this.triggerArticleGeneration(result.article_id, request);
        }
        
        return {
          success: true,
          articleId: result.article_id,
          message: result.message || 'Preview approved successfully'
        };
      } else {
        console.error('❌ ApprovalService: Approval failed:', result.message);
        return {
          success: false,
          message: result.message || 'Approval failed',
          error: result.error || 'APPROVAL_FAILED'
        };
      }
      
    } catch (error) {
      console.error('❌ ApprovalService: Exception:', error);
      return {
        success: false,
        message: 'Approval failed due to system error',
        error: error instanceof Error ? error.message : 'UNKNOWN_ERROR'
      };
    } finally {
      this.processingSet.delete(previewId);
    }
  }
  
  /**
   * Trigger article generation after approval
   */
  private static async triggerArticleGeneration(articleId: string, request: ApprovalRequest) {
    try {
      console.log('🚀 ApprovalService: Triggering article generation...');
      
      const { error } = await supabase.functions.invoke('generate-full-article', {
        body: {
          article_id: articleId,
          user_id: request.userId,
          priority: request.priority || 'normal',
          triggered_by: 'approval_service'
        }
      });
      
      if (error) {
        console.error('❌ Article generation trigger failed:', error);
      } else {
        console.log('✅ Article generation triggered successfully');
      }
    } catch (error) {
      console.error('❌ Exception triggering article generation:', error);
    }
  }
  
  /**
   * Batch approval for multiple previews
   */
  static async approvePreviews(
    previewIds: string[],
    userId: string
  ): Promise<ApprovalResult[]> {
    const results: ApprovalResult[] = [];
    
    for (const previewId of previewIds) {
      const result = await this.approvePreview({
        previewId,
        userId,
        priority: 'normal',
        autoGenerate: true
      });
      
      results.push(result);
      
      // Small delay to prevent database overload
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    return results;
  }
}

// Convenience wrapper functions for easy migration
export const approvePreview = async (
  previewId: string, 
  userId: string
): Promise<boolean> => {
  const result = await ApprovalService.approvePreview({
    previewId,
    userId,
    autoGenerate: true
  });
  
  if (result.success) {
    toast.success(result.message);
    return true;
  } else {
    toast.error(result.message);
    return false;
  }
}; 