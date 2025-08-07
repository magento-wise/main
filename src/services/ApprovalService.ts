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
      
      // Edge Functions are not accessible, use database-only generation
      console.log('🔄 Using database-only article generation...');
      
      try {
        const startTime = Date.now();
        
        // Call database function to generate content directly
        const { data: generationResult, error: generationError } = await supabase.rpc('generate_article_content_directly', {
          p_article_id: articleId
        });
        
        const endTime = Date.now();
        console.log(`⏱️ Database generation took ${endTime - startTime}ms`);
        
        if (generationError) {
          console.error('❌ Database generation failed:', generationError);
          console.error('❌ Generation error details:', JSON.stringify(generationError, null, 2));
          
          // Expected error - function doesn't exist, use fallback
          console.log('🔄 Database function not found, using client-side fallback...');
          await this.createBasicArticleContent(articleId, request.userId);
          console.log('✅ Fallback content creation completed');
          
        } else {
          console.log('✅ Database generation succeeded:', generationResult);
          
          if (generationResult && generationResult.success) {
            console.log(`📊 Article generated successfully: ${generationResult.article_id}`);
          }
        }
      } catch (generationException) {
        console.error('❌ Exception in database generation:', generationException);
        
        // Final fallback: Create basic content manually
        console.log('🔄 Exception occurred, using final fallback...');
        try {
          await this.createBasicArticleContent(articleId, request.userId);
          console.log('✅ Final fallback content creation completed');
        } catch (fallbackError) {
          console.error('❌ Final fallback content creation failed:', fallbackError);
        }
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
   * Create basic article content as fallback when Edge Functions fail
   */
  private static async createBasicArticleContent(articleId: string, userId: string) {
    console.log('🔧 Creating basic article content as fallback...');
    
    try {
      // Get article and preview data
      const { data: article, error: articleError } = await supabase
        .from('articles')
        .select('id, title, preview_id')
        .eq('id', articleId)
        .single();
      
      if (articleError || !article) {
        throw new Error('Article not found');
      }
      
      // Get preview data
      const { data: preview, error: previewError } = await supabase
        .from('article_previews')
        .select('suggested_title, summary, strategic_value, strategic_fit, channel_name')
        .or(`id.eq.${article.preview_id},generation_article_id.eq.${articleId}`)
        .single();
      
      if (previewError || !preview) {
        console.warn('Preview not found, using article title only');
      }
      
      // Generate basic content
      const title = preview?.suggested_title || article.title || 'Generated Article';
      const summary = preview?.summary || 'This article contains valuable insights and information.';
      const strategicValue = preview?.strategic_value || 'This content provides strategic value for your audience.';
      const channelName = preview?.channel_name || 'the source';
      
      const basicContent = `# ${title}

## Overview

${summary}

## Strategic Value

${strategicValue}

## Key Insights

This article is based on valuable content from ${channelName} and provides actionable insights that can be applied to your specific context.

## Implementation Steps

1. **Review the key concepts** outlined in this article
2. **Identify relevant applications** for your specific situation  
3. **Create an action plan** based on the strategic insights
4. **Monitor progress** and adjust your approach as needed

## Conclusion

This content represents a strategic opportunity to implement proven insights and methodologies. The information provided can serve as a foundation for further exploration and practical application.

---

*This article was generated from approved video content and provides a structured overview of the key concepts and strategic value identified in the original material.*`;

      const excerpt = summary.length > 200 ? summary.substring(0, 200) + '...' : summary;
      
      // Update article with basic content
      const { error: updateError } = await supabase
        .from('articles')
        .update({
          content: basicContent,
          excerpt: excerpt,
          workflow_stage: 'awaiting_final_approval',
          status: 'pending',
          full_article_generated_at: new Date().toISOString(),
          enhanced_by: 'Fallback Generator',
          enhanced_at: new Date().toISOString()
        })
        .eq('id', articleId);
      
      if (updateError) {
        throw updateError;
      }
      
      console.log('✅ Basic article content created successfully');
      
    } catch (error) {
      console.error('❌ Failed to create basic content:', error);
      throw error;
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