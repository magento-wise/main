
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
        .select('plan, auto_enhance')
        .eq('id', customerId)
        .single();

      if (error || !customer) {
        console.log('Customer not found or error:', error);
        return false;
      }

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

      // Call Claude via Supabase Edge Function
      const { data, error } = await supabase.functions.invoke('generate-articles', {
        body: {
          prompt: enhancementPrompt,
          maxTokens: 3000,
          temperature: 0.3,
          isEnhancement: true,
          model: 'claude', // Use Claude for enhancement
          language: config.customer.strategy_settings?.language || 'English'
        }
      });

      if (error) {
        console.error('Enhancement error:', error);
        return { enhanced: false, error: error.message };
      }

      const enhancedContent = data.content || '';
      const { title, content } = this.parseEnhancedResponse(enhancedContent, config.originalTitle, config.originalContent);

      // Update the article with enhanced content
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
        console.error('Error updating enhanced article:', updateError);
        return { enhanced: false, error: 'Failed to save enhanced article' };
      }

      console.log(`✅ Enhanced article ${config.articleId} with Claude`);
      return { enhanced: true, title, content };

    } catch (error) {
      console.error('Article enhancement error:', error);
      return { enhanced: false, error: 'Enhancement process failed' };
    }
  }

  private static parseEnhancedResponse(response: string, fallbackTitle: string, fallbackContent: string): {
    title: string;
    content: string;
  } {
    const titleMatch = response.match(/ENHANCED_TITLE:\s*(.+?)(?=ENHANCED_CONTENT:|$)/s);
    const contentMatch = response.match(/ENHANCED_CONTENT:\s*(.+)$/s);

    return {
      title: titleMatch ? titleMatch[1].trim() : fallbackTitle,
      content: contentMatch ? contentMatch[1].trim() : fallbackContent
    };
  }

  static async enhanceArticleFromPreview(previewId: string): Promise<boolean> {
    try {
      // Get the preview data
      const { data: preview, error: previewError } = await supabase
        .from('article_previews')
        .select('*, customer_id')
        .eq('id', previewId)
        .single();

      if (previewError || !preview) {
        console.error('Preview not found:', previewError);
        return false;
      }

      // Check if customer is eligible for enhancement
      const shouldEnhance = await this.shouldEnhanceArticle(preview.customer_id);
      if (!shouldEnhance) {
        console.log('Customer not eligible for enhancement');
        return false;
      }

      // Get customer data for enhancement prompt
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('*')
        .eq('id', preview.customer_id)
        .single();

      if (customerError || !customer) {
        console.error('Customer not found:', customerError);
        return false;
      }

      return true; // Enhancement eligibility confirmed
    } catch (error) {
      console.error('Enhancement check error:', error);
      return false;
    }
  }
}
