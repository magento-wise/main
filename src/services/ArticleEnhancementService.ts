
import { supabase } from '@/integrations/supabase/client';
import { generateUserPrompt } from '@/components/prompt-center/utils/promptGenerator';

export interface EnhancementConfig {
  customerId: string;
  articleId: string;
  originalContent: string;
  originalTitle: string;
  customer: any;
}

export class ArticleEnhancementService {
  static async shouldEnhanceArticle(customerId: string): Promise<boolean> {
    try {
      const { data: customer, error } = await supabase
        .from('customers')
        .select('auto_enhance, plan')
        .eq('id', customerId)
        .single();

      if (error || !customer) {
        console.log('Customer not found or error:', error);
        return false;
      }

      // Only enhance for premium customers with auto_enhance enabled
      return customer.plan === 'premium' && customer.auto_enhance === true;
    } catch (error) {
      console.error('Error checking enhancement eligibility:', error);
      return false;
    }
  }

  static async enhanceArticle(config: EnhancementConfig): Promise<{
    enhanced: boolean;
    title?: string;
    content?: string;
    error?: string;
  }> {
    console.log(`🎨 Starting enhancement for article ${config.articleId}`);
    
    try {
      // Generate enhancement prompt based on customer strategy
      const basePrompt = generateUserPrompt(config.customer);
      
      const enhancementPrompt = `${basePrompt}

## ARTICLE ENHANCEMENT TASK

You are enhancing an AI-generated article to make it significantly better while maintaining the core message and structure. The original article was created by GPT, and you need to elevate it to premium quality.

### Original Article:
**Title:** ${config.originalTitle}
**Content:** ${config.originalContent}

### Enhancement Instructions:
1. **Improve Flow & Structure**: Enhance paragraph transitions, logical flow, and overall readability
2. **Enrich Content**: Add more valuable insights, examples, and actionable advice where appropriate
3. **Optimize Language**: Use more engaging, professional language that matches the brand voice
4. **Maintain Intent**: Keep the original message and key points intact
5. **Add Value**: Include additional relevant information that makes the article more comprehensive

### Output Format:
Provide the enhanced article in this exact format:

ENHANCED_TITLE: [Improved version of the title]
ENHANCED_CONTENT: [The complete enhanced article content]

Remember: Write everything in ${config.customer.strategy_settings?.language || 'English'} as specified in the strategy settings.`;

      console.log(`📝 Calling Claude enhancement for article ${config.articleId}`);

      // Call Claude via Supabase Edge Function
      const { data, error } = await supabase.functions.invoke('generate-articles', {
        body: {
          prompt: enhancementPrompt,
          maxTokens: 3000,
          temperature: 0.3,
          isEnhancement: true,
          model: 'claude',
          language: config.customer.strategy_settings?.language || 'English'
        }
      });

      if (error) {
        console.error('❌ Claude enhancement API error:', error);
        return { 
          enhanced: false, 
          error: error.message,
          title: config.originalTitle,
          content: config.originalContent
        };
      }

      if (!data || !data.content) {
        console.error('❌ No content returned from Claude enhancement');
        return { 
          enhanced: false, 
          error: 'No content returned from Claude',
          title: config.originalTitle,
          content: config.originalContent
        };
      }

      const enhancedContent = data.content || '';
      const { title, content } = this.parseEnhancedResponse(enhancedContent, config.originalTitle, config.originalContent);

      // Validate that we got meaningful enhanced content
      if (!title || !content || content.length < 100) {
        console.error('❌ Enhanced content appears invalid or too short');
        return { 
          enhanced: false, 
          error: 'Invalid enhanced content received',
          title: config.originalTitle,
          content: config.originalContent
        };
      }

      // Update the article with enhanced content
      console.log(`💾 Saving enhanced article ${config.articleId}`);
      const { error: updateError } = await supabase
        .from('articles')
        .update({
          title,
          content,
          enhanced_by: 'Claude',
          enhanced_at: new Date().toISOString()
        })
        .eq('id', config.articleId);

      if (updateError) {
        console.error('❌ Error updating enhanced article:', updateError);
        return { 
          enhanced: false, 
          error: 'Failed to save enhanced article',
          title: config.originalTitle,
          content: config.originalContent
        };
      }

      console.log(`✅ Successfully enhanced article ${config.articleId} with Claude`);
      return { enhanced: true, title, content };

    } catch (error) {
      console.error('❌ Article enhancement error:', error);
      
      // Return original content as fallback
      return { 
        enhanced: false, 
        error: `Enhancement process failed: ${error.message}`,
        title: config.originalTitle,
        content: config.originalContent
      };
    }
  }

  private static parseEnhancedResponse(response: string, fallbackTitle: string, fallbackContent: string): {
    title: string;
    content: string;
  } {
    try {
      const titleMatch = response.match(/ENHANCED_TITLE:\s*(.+?)(?=ENHANCED_CONTENT:|$)/s);
      const contentMatch = response.match(/ENHANCED_CONTENT:\s*(.+)$/s);

      const title = titleMatch ? titleMatch[1].trim() : fallbackTitle;
      const content = contentMatch ? contentMatch[1].trim() : fallbackContent;

      // Validate parsed content
      if (!title || !content || content.length < 50) {
        console.warn('⚠️ Parsed enhanced content appears invalid, using fallback');
        return {
          title: fallbackTitle,
          content: fallbackContent
        };
      }

      return { title, content };
    } catch (error) {
      console.error('❌ Error parsing enhanced response:', error);
      return {
        title: fallbackTitle,
        content: fallbackContent
      };
    }
  }

  static async enhanceArticleFromPreview(previewId: string): Promise<boolean> {
    try {
      console.log(`🔍 Checking enhancement eligibility for preview ${previewId}`);
      
      // Get the preview data
      const { data: preview, error: previewError } = await supabase
        .from('article_previews')
        .select('*, customer_id')
        .eq('id', previewId)
        .single();

      if (previewError || !preview) {
        console.error('❌ Preview not found:', previewError);
        return false;
      }

      // Check if customer is eligible for enhancement
      const shouldEnhance = await this.shouldEnhanceArticle(preview.customer_id);
      if (!shouldEnhance) {
        console.log(`ℹ️ Customer ${preview.customer_id} not eligible for enhancement`);
        return false;
      }

      console.log(`✅ Preview ${previewId} is eligible for enhancement`);
      return true;
    } catch (error) {
      console.error('❌ Enhancement check error:', error);
      return false;
    }
  }
}
