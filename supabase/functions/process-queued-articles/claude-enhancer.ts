
import { CustomerData } from './types.ts';

export async function shouldEnhanceArticle(customerId: string): Promise<boolean> {
  // Enhancement is now enabled for ALL customers
  return true;
}

export async function enhanceArticleWithClaude(
  articleId: string,
  originalTitle: string,
  originalContent: string,
  customer: CustomerData,
  supabase: any
): Promise<{ title: string; content: string } | null> {
  try {
    console.log(`🎨 Starting Claude enhancement for article ${articleId}`);
    
    const strategySettings = customer.strategy_settings || {};
    const language = strategySettings.language || 'English';
    
    // Get the configurable Claude Enhancement Prompt from Prompt Center
    let enhancementPrompt = '';
    try {
      const { data: ownerConfigs, error: configError } = await supabase
        .from('owner_config')
        .select('global_settings')
        .order('created_at', { ascending: false })
        .limit(1);

      if (configError) {
        console.warn('⚠️ Could not fetch Claude Enhancement Prompt, using default');
      }

      const globalSettings = ownerConfigs?.[0]?.global_settings as Record<string, any>;
      const customPrompt = globalSettings?.claude_enhancement_prompt;
      
      if (customPrompt && typeof customPrompt === 'string') {
        console.log('📋 Using configurable Claude Enhancement Prompt from Prompt Center');
        enhancementPrompt = customPrompt;
      } else {
        console.log('📋 Using default Claude Enhancement Prompt');
        enhancementPrompt = getDefaultClaudePrompt();
      }
    } catch (error) {
      console.warn('⚠️ Error fetching Claude Enhancement Prompt:', error);
      enhancementPrompt = getDefaultClaudePrompt();
    }

    // Process template variables in the prompt
    enhancementPrompt = processClaudePromptTemplate(enhancementPrompt, {
      customer,
      article: { title: originalTitle, content: originalContent },
      language
    });

    console.log(`📡 Sending enhancement request to Claude for article ${articleId}`);

    const { data, error } = await supabase.functions.invoke('generate-articles', {
      body: {
        prompt: enhancementPrompt,
        maxTokens: 3000,
        temperature: 0.3,
        model: 'claude',
        language: language,
        isEnhancement: true
      }
    });

    if (error) {
      console.error('❌ Claude API error:', error);
      return null;
    }

    if (!data || !data.content) {
      console.error('❌ No content returned from Claude');
      return null;
    }

    const response = data.content || '';
    console.log(`📝 Claude response received for article ${articleId} (${response.length} chars)`);

    const titleMatch = response.match(/ENHANCED_TITLE:\s*(.+?)(?=ENHANCED_CONTENT:|$)/s);
    const contentMatch = response.match(/ENHANCED_CONTENT:\s*(.+)$/s);

    const enhancedTitle = titleMatch ? titleMatch[1].trim() : originalTitle;
    const enhancedContent = contentMatch ? contentMatch[1].trim() : originalContent;

    // Validate enhanced content quality
    if (!enhancedTitle || !enhancedContent || enhancedContent.length < 100) {
      console.warn('⚠️ Enhanced content appears invalid, will use original');
      return null;
    }

    // Update the article with enhanced content
    console.log(`💾 Updating article ${articleId} with enhanced content`);
    const { error: updateError } = await supabase
      .from('articles')
      .update({
        title: enhancedTitle,
        content: enhancedContent,
        enhanced_by: 'Claude',
        enhanced_at: new Date().toISOString()
      })
      .eq('id', articleId);

    if (updateError) {
      console.error('❌ Error updating enhanced article:', updateError);
      return null;
    }

    console.log(`✅ Article ${articleId} enhanced successfully with Claude`);
    return { title: enhancedTitle, content: enhancedContent };

  } catch (error) {
    console.error('❌ Claude enhancement error:', error);
    return null;
  }
}

// Default Claude Enhancement Prompt (fallback)
function getDefaultClaudePrompt(): string {
  return `You are a master content enhancement specialist who transforms articles using comprehensive business context and advanced content strategies.

## CRITICAL ENHANCEMENT RULES:
1. **PRESERVE CORE MESSAGE**: Maintain the original article's key insights and intent
2. **ENHANCE WITH CONTEXT**: Use the provided customer context to personalize and improve content
3. **STRATEGIC ALIGNMENT**: Ensure all enhancements align with the customer's brand, audience, and content goals
4. **QUALITY ELEVATION**: Transform content to meet the specified quality standards

## Customer Business Context:
- **Company**: {{customer.company || 'the company'}}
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
- Write for target audience
- Include 2-3 natural brand mentions for "{{customer.company || 'the company'}}"

### 3. Structure & Format Enhancement
- Use proper H2 and H3 headings for SEO
- Create engaging introduction and conclusion
- Ensure smooth transitions between sections
- Add bullet points and numbered lists for readability
- Include specific examples and implementation steps
- **Language**: Write the entire response in {{language}}

**CRITICAL**: The enhanced content must feel uniquely crafted for {{customer.company || 'the company'}}.

Format response as:
ENHANCED_TITLE: [Improved SEO-optimized title aligned with brand voice]
ENHANCED_CONTENT: [Complete enhanced content following all guidelines above]`;
}

// Process template variables in the Claude Enhancement Prompt
function processClaudePromptTemplate(template: string, context: {
  customer: CustomerData;
  article: { title: string; content: string };
  language: string;
}): string {
  let processedPrompt = template;
  
  // Replace customer context variables
  processedPrompt = processedPrompt.replace(/\{\{customer\.company \|\| 'the company'\}\}/g, context.customer.company || 'the company');
  processedPrompt = processedPrompt.replace(/\{\{customer\.company\}\}/g, context.customer.company || 'the company');
  
  // Replace article variables
  processedPrompt = processedPrompt.replace(/\{\{article\.title\}\}/g, context.article.title);
  processedPrompt = processedPrompt.replace(/\{\{article\.content\}\}/g, context.article.content);
  
  // Replace language variable
  processedPrompt = processedPrompt.replace(/\{\{language\}\}/g, context.language);
  
  // Handle strategy settings if referenced
  if (context.customer.strategy_settings) {
    const settings = context.customer.strategy_settings;
    
    // Common strategy settings replacements
    processedPrompt = processedPrompt.replace(/\{\{customer\.strategy_settings\.contentGoal \|\| '[^']*'\}\}/g, settings.contentGoal || 'inform and engage audience');
    processedPrompt = processedPrompt.replace(/\{\{customer\.strategy_settings\.communicationStyle \|\| '[^']*'\}\}/g, settings.communicationStyle || 'conversational and professional');
    processedPrompt = processedPrompt.replace(/\{\{customer\.strategy_settings\.targetAudience \|\| '[^']*'\}\}/g, settings.targetAudience || 'business professionals');
    processedPrompt = processedPrompt.replace(/\{\{customer\.strategy_settings\.qualityLevel \|\| '[^']*'\}\}/g, settings.qualityLevel || 'standard');
    
    // Handle enableLLMO conditional
    if (settings.enableLLMO) {
      processedPrompt = processedPrompt.replace(/\{\{#if customer\.strategy_settings\.enableLLMO\}\}(.*?)\{\{\/if\}\}/gs, '$1');
    } else {
      processedPrompt = processedPrompt.replace(/\{\{#if customer\.strategy_settings\.enableLLMO\}\}(.*?)\{\{\/if\}\}/gs, '');
    }
    
    // Handle quality level conditionals
    if (settings.qualityLevel === 'premium') {
      processedPrompt = processedPrompt.replace(/\{\{#if \(eq customer\.strategy_settings\.qualityLevel 'premium'\)\}\}(.*?)\{\{else\}\}(.*?)\{\{\/if\}\}/gs, '$1');
    } else {
      processedPrompt = processedPrompt.replace(/\{\{#if \(eq customer\.strategy_settings\.qualityLevel 'premium'\)\}\}(.*?)\{\{else\}\}(.*?)\{\{\/if\}\}/gs, '$2');
    }
  }
  
  // Handle website analysis data if available
  if (context.customer.website_analysis_data) {
    const webData = context.customer.website_analysis_data;
    processedPrompt = processedPrompt.replace(/\{\{customer\.website_analysis_data\.industry \|\| customer\.strategy_settings\.industry \|\| '[^']*'\}\}/g, webData.industry || 'Business');
    processedPrompt = processedPrompt.replace(/\{\{customer\.website_analysis_data\.brand_personality \|\| customer\.brand_settings\.brand_personality \|\| '[^']*'\}\}/g, webData.brand_personality || 'Professional and approachable');
  }
  
  // Handle brand settings if available
  if (context.customer.brand_settings) {
    const brandData = context.customer.brand_settings;
    processedPrompt = processedPrompt.replace(/\{\{customer\.brand_settings\.brand_voice \|\| customer\.website_analysis_data\.tone_of_voice \|\| '[^']*'\}\}/g, brandData.brand_voice || 'Expert but accessible');
  }
  
  return processedPrompt;
}
