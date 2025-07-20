import { supabase } from "@/integrations/supabase/client";

interface ApiKeys {
  openai?: string;
  anthropic?: string;
  youtube?: string;
}

interface VideoData {
  id: string;
  title: string;
  transcript?: string;
  channel_name?: string;
  video_url?: string;
}

interface GenerationResult {
  title: string;
  content: string;
  excerpt?: string;
}

export class DirectApiGeneration {
  
  /**
   * Get stored API keys for the user (checks global owner keys first, then user-specific keys)
   */
  static async getStoredApiKeys(userId: string): Promise<ApiKeys> {
    // First, try to get global API keys from owner_config
    const { data: ownerConfig, error: ownerError } = await supabase
      .from('owner_config')
      .select('openai_api_key, claude_api_key')
      .limit(1)
      .maybeSingle();
    
    if (ownerError) {
      console.error('Error fetching owner config:', ownerError);
    }
    
    // If we have global keys, use them
    if (ownerConfig && (ownerConfig.openai_api_key || ownerConfig.claude_api_key)) {
      console.log('Using global API keys from owner config');
      return {
        openai: ownerConfig.openai_api_key || undefined,
        anthropic: ownerConfig.claude_api_key || undefined,
        youtube: undefined // YouTube keys are still user-specific
      };
    }
    
    // Fallback to user-specific API keys
    console.log('No global keys found, checking user-specific keys for user:', userId);
    const { data: keys, error } = await supabase
      .from('user_api_keys')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true);
    
    if (error) {
      console.error('Error fetching user API keys:', error);
      return {};
    }
    
    return {
      openai: keys.find(k => k.api_provider === 'openai')?.api_key,
      anthropic: keys.find(k => k.api_provider === 'anthropic')?.api_key,
      youtube: keys.find(k => k.api_provider === 'youtube')?.api_key
    };
  }
  
  /**
   * Build prompt for article generation
   */
  static buildPrompt(videoData: VideoData): string {
    return `Generate a comprehensive article based on this YouTube video:

Title: ${videoData.title}
Channel: ${videoData.channel_name || 'Unknown'}
${videoData.transcript ? `Transcript: ${videoData.transcript}` : ''}

Please create:
1. A compelling title (different from the video title)
2. A brief excerpt/summary (2-3 sentences)
3. A full article (800-1200 words) with:
   - Clear introduction
   - Well-structured body with subheadings
   - Conclusion
   - SEO-optimized content

Return the response as JSON in this format:
{
  "title": "Article Title",
  "excerpt": "Brief summary...",
  "content": "Full article content with HTML formatting..."
}`;
  }
  
  /**
   * Try OpenAI API with fallback models
   */
  static async tryOpenAI(apiKey: string, prompt: string): Promise<GenerationResult> {
    const models = ['gpt-4.1-2025-04-14', 'gpt-4o', 'gpt-4o-mini'];
    
    for (const model of models) {
      try {
        console.log(`Attempting OpenAI generation with model: ${model}`);
        
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model,
            messages: [
              { 
                role: 'system', 
                content: 'You are an expert content writer specializing in creating engaging articles from video content. Always respond with valid JSON format.' 
              },
              { role: 'user', content: prompt }
            ],
            temperature: 0.7,
            max_tokens: 4000
          })
        });
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error(`OpenAI ${model} failed:`, response.status, errorText);
          continue; // Try next model
        }
        
        const data = await response.json();
        const content = data.choices[0].message.content;
        
        // Try to parse as JSON, fallback to structured text
        try {
          const parsed = JSON.parse(content);
          console.log(`OpenAI ${model} succeeded`);
          return parsed;
        } catch {
          // If not JSON, create structured response
          console.log(`OpenAI ${model} succeeded with text format`);
          return {
            title: 'Generated Article',
            content: content,
            excerpt: content.substring(0, 200) + '...'
          };
        }
        
      } catch (error) {
        console.error(`OpenAI ${model} error:`, error);
        continue; // Try next model
      }
    }
    
    throw new Error('All OpenAI models failed');
  }
  
  /**
   * Try Anthropic API with fallback models
   */
  static async tryAnthropic(apiKey: string, prompt: string): Promise<GenerationResult> {
    const models = ['claude-3-5-sonnet-20241022', 'claude-3-haiku-20240307', 'claude-3-sonnet-20240229'];
    
    for (const model of models) {
      try {
        console.log(`Attempting Anthropic generation with model: ${model}`);
        
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'x-api-key': apiKey,
            'Content-Type': 'application/json',
            'anthropic-version': '2023-06-01'
          },
          body: JSON.stringify({
            model,
            max_tokens: 4000,
            messages: [
              { role: 'user', content: prompt }
            ]
          })
        });
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error(`Anthropic ${model} failed:`, response.status, errorText);
          continue; // Try next model
        }
        
        const data = await response.json();
        const content = data.content[0].text;
        
        // Try to parse as JSON, fallback to structured text
        try {
          const parsed = JSON.parse(content);
          console.log(`Anthropic ${model} succeeded`);
          return parsed;
        } catch {
          // If not JSON, create structured response
          console.log(`Anthropic ${model} succeeded with text format`);
          return {
            title: 'Generated Article',
            content: content,
            excerpt: content.substring(0, 200) + '...'
          };
        }
        
      } catch (error) {
        console.error(`Anthropic ${model} error:`, error);
        continue; // Try next model
      }
    }
    
    throw new Error('All Anthropic models failed');
  }
  
  /**
   * Generate article using direct API calls with fallback
   */
  static async generateArticle(videoData: VideoData, userId: string): Promise<GenerationResult> {
    console.log('Starting direct API generation for:', videoData.id);
    
    // Get stored API keys
    const apiKeys = await this.getStoredApiKeys(userId);
    console.log('Available API keys:', {
      openai: !!apiKeys.openai,
      anthropic: !!apiKeys.anthropic,
      youtube: !!apiKeys.youtube
    });
    
    if (!apiKeys.openai && !apiKeys.anthropic) {
      throw new Error('No API keys found. Please add OpenAI or Anthropic API keys in Settings > AI Tools.');
    }
    
    const prompt = this.buildPrompt(videoData);
    
    // Try OpenAI first, then fallback to Anthropic
    if (apiKeys.openai) {
      try {
        console.log('Trying OpenAI...');
        return await this.tryOpenAI(apiKeys.openai, prompt);
      } catch (error) {
        console.log('OpenAI failed, trying Anthropic...');
      }
    }
    
    if (apiKeys.anthropic) {
      try {
        console.log('Trying Anthropic...');
        return await this.tryAnthropic(apiKeys.anthropic, prompt);
      } catch (error) {
        console.log('Anthropic also failed');
        throw error;
      }
    }
    
    throw new Error('All AI providers failed to generate content');
  }
  
  /**
   * Save generated article to database
   */
  static async saveGeneratedArticle(
    content: GenerationResult, 
    articleId: string, 
    userId: string
  ): Promise<void> {
    console.log('Saving generated article to database...');
    
    const { error } = await supabase
      .from('articles')
      .update({
        title: content.title,
        content: content.content,
        excerpt: content.excerpt,
        status: 'completed', // Valid status value from constraint
        workflow_stage: 'awaiting_final_approval',
        full_article_generated_at: new Date().toISOString()
      })
      .eq('id', articleId);
    
    if (error) {
      console.error('Error saving article:', error);
      throw new Error(`Failed to save article: ${error.message}`);
    }
    
    console.log('Article saved successfully');
  }
  
  /**
   * Complete article generation process using the proper edge function
   */
  static async generateAndSaveArticle(
    articleId: string, 
    previewId: string | undefined, 
    userId: string
  ): Promise<void> {
    try {
      console.log('Starting proper article generation with custom prompts...');
      
      // Get customer ID first
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id, strategy_settings')
        .eq('user_id', userId)
        .single();
      
      if (customerError || !customer) {
        throw new Error('Customer not found');
      }

      // Get article data
      const { data: article, error: articleError } = await supabase
        .from('articles')
        .select('*')
        .eq('id', articleId)
        .single();
      
      if (articleError || !article) {
        throw new Error('Article not found');
      }

      // Update article status to generating
      await supabase
        .from('articles')
        .update({ 
          status: 'generating',
          workflow_stage: 'full_generation'
        })
        .eq('id', articleId);

      // Create a preview entry if one doesn't exist
      let previewIdToUse = previewId;
      if (!previewIdToUse) {
        const { data: newPreview, error: previewError } = await supabase
          .from('article_previews')
          .insert({
            video_id: article.video_id,
            channel_name: article.channel_name,
            suggested_title: article.title,
            summary: 'Manual generation',
            strategic_value: 'Manual generation',
            strategic_fit: 'Manual generation',
            status: 'approved',
            user_id: userId,
            generation_article_id: articleId
          })
          .select('id')
          .single();
        
        if (previewError) {
          console.error('Error creating preview:', previewError);
          throw new Error('Failed to create preview entry');
        }
        
        previewIdToUse = newPreview.id;
      }

      // Call the proper unified-article-generation edge function that includes custom prompts
      const { data: result, error: generationError } = await supabase.functions.invoke('unified-article-generation', {
        body: {
          user_id: userId,
          customer_id: customer.id,
          preview_ids: [previewIdToUse],
          isFullArticle: true,
          language: (customer?.strategy_settings as any)?.language || 'auto-detect'
        }
      });

      if (generationError) {
        console.error('Edge function error:', generationError);
        throw new Error(`Generation failed: ${generationError.message}`);
      }

      console.log('Article generation completed successfully using proper edge function');
      
    } catch (error) {
      console.error('Error in generateAndSaveArticle:', error);
      
      // Update article status to error
      await supabase
        .from('articles')
        .update({ 
          status: 'failed',
          workflow_stage: 'error'
        })
        .eq('id', articleId);
      
      throw error;
    }
  }
}