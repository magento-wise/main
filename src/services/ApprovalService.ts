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
      
      // Call the existing function that the database suggests
      console.log('🔧 ApprovalService: Calling approve_preview_safely with params:', {
        preview_id: previewId
      });
      
      const { data, error } = await supabase.rpc('approve_preview_safely', {
        preview_id: previewId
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
   * Trigger article generation after approval using direct database function and queue processor
   */
  private static async triggerArticleGeneration(articleId: string, request: ApprovalRequest) {
    try {
      console.log('🚀 ApprovalService: Triggering article generation via database function...');
      
      // Use the direct database function to update status
      const { data, error } = await supabase.rpc('trigger_article_generation_directly', {
        p_article_id: articleId
      });
      
      if (error) {
        console.error('❌ Article generation trigger failed:', error);
        return;
      } else {
        console.log('✅ Article generation triggered successfully via database function:', data);
      }
      
      // Now trigger the queue processor to immediately process the article
      console.log('🔄 ApprovalService: Triggering queue processor...');
      
      try {
        const { data: processorResult, error: processorError } = await supabase.functions.invoke('process-queued-articles', {
          body: {}
        });
        
        if (processorError) {
          console.error('❌ Queue processor trigger failed:', processorError);
        } else {
          console.log('✅ Queue processor triggered successfully:', processorResult);
        }
      } catch (processorException) {
        console.error('❌ Exception triggering queue processor:', processorException);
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