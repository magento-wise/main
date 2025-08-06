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
      
      // Single atomic database call - using only user_id
      console.log('🔧 ApprovalService: Calling approve_preview_unified with params:', {
        p_preview_id: previewId,
        p_user_id: userId,
        p_source: 'approval_service',
        p_session_id: null
      });
      
      const { data, error } = await supabase.rpc('approve_preview_unified', {
        p_preview_id: previewId,
        p_user_id: userId,
        p_source: 'approval_service',
        p_session_id: null
      });
      
      console.log('🔧 ApprovalService: Database response - data:', data, 'error:', error);
      
      if (error) {
        console.error('❌ ApprovalService: Database error:', error);
        
        // Check if it's a 404 error (function not found)
        if (error.code === 'PGRST116' || error.message?.includes('404')) {
          throw new Error('Approval function not found. Please contact support.');
        }
        
        // Check if it's a 400 error (bad request)
        if (error.code === 'PGRST400' || error.message?.includes('400')) {
          throw new Error('Invalid approval request. Please try again.');
        }
        
        throw error;
      }
      
      // The function returns JSON, parse it
      const result = typeof data === 'string' ? JSON.parse(data) : data;
      
      if (result && result.success) {
        console.log('✅ ApprovalService: Approval successful:', result.article_id);
        
        // Trigger article generation if requested
        if (request.autoGenerate && result.article_id) {
          await this.triggerArticleGeneration(result.article_id, request);
        }
        
        return {
          success: true,
          articleId: result.article_id,
          message: result.message || 'Article approved successfully'
        };
      } else {
        console.error('❌ ApprovalService: Approval failed:', result?.message || 'Unknown error');
        return {
          success: false,
          message: result?.message || 'Approval failed due to system error',
          error: 'APPROVAL_FAILED'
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