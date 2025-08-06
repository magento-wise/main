import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface EnhancedApprovalRequest {
  previewId: string;
  userId: string;
  customerId?: string;
  forceRegenerate?: boolean;
  priority?: 'low' | 'normal' | 'high' | 'urgent';
  autoGenerate?: boolean;
  enableClaudeEnhancement?: boolean;
}

export interface EnhancedApprovalResult {
  success: boolean;
  articleId?: string;
  message: string;
  error?: string;
  enhancementStatus?: 'pending' | 'processing' | 'completed' | 'failed';
}

export class EnhancedApprovalService {
  private static processingSet = new Set<string>();
  
  /**
   * Enhanced approval method with Claude AI enhancement
   */
  static async approveAndEnhance(request: EnhancedApprovalRequest): Promise<EnhancedApprovalResult> {
    const { previewId, userId, enableClaudeEnhancement = true } = request;
    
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
      console.log(`🎯 EnhancedApprovalService: Starting approval with enhancement for preview ${previewId}`);
      
      // Step 1: Get the preview data
      const { data: preview, error: previewError } = await supabase
        .from('article_previews')
        .select('*')
        .eq('id', previewId)
        .single();
      
      if (previewError || !preview) {
        throw new Error('Preview not found or error loading preview data');
      }
      
      // Step 1.5: Get customer information separately
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id, company, strategy_settings, website_analysis_data, brand_settings, wordpress_url')
        .eq('id', preview.customer_id)
        .single();
      
      if (customerError) {
        console.warn('⚠️ Customer data not found, using defaults:', customerError.message);
      }
      
      if (previewError || !preview) {
        throw new Error('Preview not found or error loading preview data');
      }
      
      console.log('🔧 EnhancedApprovalService: Preview data loaded:', {
        previewId,
        customerId: preview.customer_id,
        title: preview.suggested_title
      });
      
      // Step 2: Get Claude enhancement prompt
      const claudePrompt = await this.getClaudeEnhancementPrompt();
      
      // Step 3: Approve the preview using existing service
      const { ApprovalService } = await import('@/services/ApprovalService');
      
      const approvalResult = await ApprovalService.approvePreview({
        previewId,
        userId,
        autoGenerate: false, // We'll handle generation ourselves
        priority: request.priority || 'normal'
      });
      
      if (!approvalResult.success) {
        throw new Error(approvalResult.message);
      }
      
      console.log('✅ EnhancedApprovalService: Preview approved, article created:', approvalResult.articleId);
      
      // Step 4: Trigger enhanced article generation with Claude
      if (enableClaudeEnhancement && approvalResult.articleId) {
        try {
          await this.triggerEnhancedArticleGeneration({
            articleId: approvalResult.articleId,
            previewId,
            customerId: preview.customer_id,
            userId,
            claudePrompt,
            customerData: customer || {},
            previewData: preview
          });
        } catch (enhancementError) {
          console.error('❌ Enhanced article generation failed:', enhancementError);
          console.log('🔄 Falling back to standard approval without enhancement');
          
          // Update article to indicate enhancement failed but approval succeeded
          await supabase
            .from('articles')
            .update({
              workflow_stage: 'awaiting_final_approval',
              status: 'approved',
              enhancement_error: enhancementError instanceof Error ? enhancementError.message : 'Unknown error'
            })
            .eq('id', approvalResult.articleId);
        }
      }
      
      return {
        success: true,
        articleId: approvalResult.articleId,
        message: 'Article approved and enhancement started',
        enhancementStatus: 'processing'
      };
      
    } catch (error) {
      console.error('❌ EnhancedApprovalService: Exception:', error);
      console.error('❌ EnhancedApprovalService: Error details:', {
        previewId,
        userId,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
        errorStack: error instanceof Error ? error.stack : undefined
      });
      return {
        success: false,
        message: 'Enhanced approval failed due to system error',
        error: error instanceof Error ? error.message : 'UNKNOWN_ERROR'
      };
    } finally {
      this.processingSet.delete(previewId);
    }
  }
  
  /**
   * Get Claude enhancement prompt from the Prompt Center
   */
  private static async getClaudeEnhancementPrompt(): Promise<string> {
    try {
      // Get the Claude enhancement prompt from owner_config
      const { data: ownerConfigArray, error } = await supabase
        .from('owner_config')
        .select('global_settings')
        .order('created_at', { ascending: false })
        .limit(1);

      if (error) {
        console.error('Error loading Claude prompt:', error);
        throw error;
      }

      const data = ownerConfigArray?.[0];
      if (data?.global_settings) {
        const globalSettings = data.global_settings as Record<string, any>;
        const claudePrompt = globalSettings?.claude_enhancement_prompt;
        
        if (claudePrompt && typeof claudePrompt === 'string') {
          return claudePrompt;
        }
      }
      
      // Return default prompt if none found
      return `You are a master content enhancement specialist who transforms articles using comprehensive business context and advanced content strategies.

## CRITICAL ENHANCEMENT RULES:
1. **PRESERVE CORE MESSAGE**: Maintain the original article's key insights and intent
2. **ENHANCE WITH CONTEXT**: Use the provided customer context to personalize and improve content
3. **STRATEGIC ALIGNMENT**: Ensure all enhancements align with the customer's brand, audience, and content goals
4. **QUALITY ELEVATION**: Transform content to meet the specified quality standards

## Customer Business Context:
- **Company**: {{customer.company || 'the company'}}
- **Industry**: {{customer.website_analysis_data.industry || customer.strategy_settings.industry || 'Business'}}
- **Brand Personality**: {{customer.website_analysis_data.brand_personality || customer.brand_settings.brand_personality || 'Professional and approachable'}}
- **Brand Voice**: {{customer.brand_settings.brand_voice || customer.website_analysis_data.tone_of_voice || 'Expert but accessible'}}
- **Target Audience**: {{customer.strategy_settings.targetAudience || customer.strategy_settings.audienceProfile || 'business professionals'}}
- **Primary Content Goal**: {{customer.strategy_settings.contentGoal || 'inform and engage audience'}}
- **Communication Style**: {{customer.strategy_settings.communicationStyle || 'conversational and professional'}}
- **Content Quality Level**: {{customer.strategy_settings.qualityLevel || 'standard'}}
- **Language**: {{language}}

## Original Article to Enhance:
**Title**: {{article.title}}
**Content**: {{article.content}}

## Enhancement Instructions:

### 1. Content Quality Enhancement
- Include 3-4 actionable takeaways
- Add practical examples
- Include relevant data points
- Provide clear implementation steps

### 2. Brand & Voice Alignment
- Transform tone to match the customer's communication style
- Reflect brand personality
- Write for target audience
- Include natural brand mentions

### 3. Structure & Format Enhancement
- Use proper H2 and H3 headings for SEO
- Create engaging introduction and conclusion
- Ensure smooth transitions between sections
- Optimize for readability and engagement

Please enhance the article while maintaining its core message and improving its quality, alignment, and structure.`;
      
    } catch (error) {
      console.error('Error getting Claude enhancement prompt:', error);
      throw error;
    }
  }
  
  /**
   * Trigger enhanced article generation with Claude AI
   */
  private static async triggerEnhancedArticleGeneration(params: {
    articleId: string;
    previewId: string;
    customerId: string;
    userId: string;
    claudePrompt: string;
    customerData: any;
    previewData: any;
  }) {
    try {
      console.log('🚀 EnhancedApprovalService: Triggering enhanced article generation...');
      
      // Prepare the enhancement data
      const enhancementData = {
        article_id: params.articleId,
        preview_id: params.previewId,
        user_id: params.userId,
        customer_id: params.customerId,
        claude_prompt: params.claudePrompt,
        customer_data: params.customerData,
        preview_data: params.previewData,
        triggered_by: 'enhanced_approval_service',
        priority: 'high'
      };
      
      console.log('🔧 EnhancedApprovalService: Enhancement data prepared:', {
        articleId: params.articleId,
        previewId: params.previewId,
        customerId: params.customerId
      });
      
      // Call the enhanced article generation function
      const { data, error } = await supabase.functions.invoke('enhanced-article-generation', {
        body: enhancementData
      });
      
      if (error) {
        console.error('❌ Enhanced article generation trigger failed:', error);
        throw error;
      }
      
      console.log('✅ EnhancedApprovalService: Enhanced article generation triggered successfully:', data);
      
      // Update article status to indicate enhancement is in progress
      await supabase
        .from('articles')
        .update({
          workflow_stage: 'awaiting_final_approval',
          status: 'enhancement_in_progress',
          enhancement_started_at: new Date().toISOString()
        })
        .eq('id', params.articleId);
      
    } catch (error) {
      console.error('❌ Exception triggering enhanced article generation:', error);
      
      // Update article status to indicate enhancement failed
      await supabase
        .from('articles')
        .update({
          workflow_stage: 'awaiting_final_approval',
          status: 'enhancement_failed',
          enhancement_error: error instanceof Error ? error.message : 'Unknown error'
        })
        .eq('id', params.articleId);
      
      throw error;
    }
  }
  
  /**
   * Batch enhanced approval for multiple previews
   */
  static async approveAndEnhancePreviews(
    previewIds: string[],
    userId: string,
    enableClaudeEnhancement: boolean = true
  ): Promise<EnhancedApprovalResult[]> {
    const results: EnhancedApprovalResult[] = [];
    
    for (const previewId of previewIds) {
      const result = await this.approveAndEnhance({
        previewId,
        userId,
        enableClaudeEnhancement,
        priority: 'normal'
      });
      
      results.push(result);
      
      // Small delay to prevent database overload
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    
    return results;
  }
}

// Convenience wrapper functions for easy migration
export const approveAndEnhancePreview = async (
  previewId: string, 
  userId: string,
  enableClaudeEnhancement: boolean = true
): Promise<boolean> => {
  const result = await EnhancedApprovalService.approveAndEnhance({
    previewId,
    userId,
    enableClaudeEnhancement
  });
  
  if (result.success) {
    toast.success(result.message);
    return true;
  } else {
    toast.error(result.message);
    return false;
  }
}; 