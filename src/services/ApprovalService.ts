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
      console.log('📋 Request details:', { previewId, userId: request.userId, autoGenerate: request.autoGenerate });
      
      // Call the existing function that the database suggests
      console.log('🔧 ApprovalService: Calling approve_preview_safely...');
      
      const { data, error } = await supabase.rpc('approve_preview_safely', {
        preview_id: previewId
      });
      
      console.log('🔧 ApprovalService: Database response received');
      console.log('📊 Data:', data);
      console.log('📊 Error:', error);
      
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
      console.log('🚀 ApprovalService: Starting article generation process...');
      console.log('📋 Article ID:', articleId);
      console.log('📋 User ID:', request.userId);
      
      // Use the direct database function to update status
      console.log('🔧 Calling trigger_article_generation_directly...');
      const { data, error } = await supabase.rpc('trigger_article_generation_directly', {
        p_article_id: articleId
      });
      
      if (error) {
        console.error('❌ Database function failed:', error);
        console.error('❌ Error details:', JSON.stringify(error, null, 2));
        return;
      } else {
        console.log('✅ Database function succeeded:', data);
      }
      
      // Add a small delay to ensure database changes are committed
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Now trigger the unified-article-generation function directly
      console.log('🔄 Calling unified-article-generation Edge Function...');
      
      try {
        const startTime = Date.now();
        const { data: generationResult, error: generationError } = await supabase.functions.invoke('unified-article-generation', {
          body: {
            user_id: request.userId,
            article_id: articleId
          }
        });
        const endTime = Date.now();
        
        console.log(`⏱️ Edge Function call took ${endTime - startTime}ms`);
        
        if (generationError) {
          console.error('❌ Article generation failed:', generationError);
          console.error('❌ Generation error details:', JSON.stringify(generationError, null, 2));
        } else {
          console.log('✅ Article generation succeeded:', generationResult);
          
          // Check if the article was actually generated
          if (generationResult && generationResult.success) {
            console.log(`📊 Article generated successfully: ${generationResult.article_id}`);
          } else {
            console.warn('⚠️ Article generation may have failed - check result');
          }
        }
      } catch (generationException) {
        console.error('❌ Exception calling article generation:', generationException);
        console.error('❌ Exception details:', JSON.stringify(generationException, null, 2));
      }
      
      // Final verification - check if article status changed
      console.log('🔍 Verifying article status after processing...');
      try {
        const { data: articleCheck, error: checkError } = await supabase
          .from('articles')
          .select('id, workflow_stage, status, content')
          .eq('id', articleId)
          .single();
        
        if (checkError) {
          console.error('❌ Error checking article status:', checkError);
        } else {
          console.log('📊 Article status after processing:', {
            workflow_stage: articleCheck.workflow_stage,
            status: articleCheck.status,
            has_content: !!articleCheck.content,
            content_length: articleCheck.content?.length || 0
          });
        }
      } catch (checkException) {
        console.error('❌ Exception checking article status:', checkException);
      }
      
    } catch (error) {
      console.error('❌ Exception in triggerArticleGeneration:', error);
      console.error('❌ Full error details:', JSON.stringify(error, null, 2));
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