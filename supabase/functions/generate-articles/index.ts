
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://cdn.skypack.dev/@supabase/supabase-js@2.49.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🚀 Generate Articles Edge Function called');
    
    const { 
      prompt, 
      maxTokens = 2000, 
      temperature = 0.7, 
      language = 'English',
      isPreview = false,
      isFullArticle = false,
      videoData = null,
      userId = null,
      customerId = null,
      contentId = null,
      model = 'gpt',
      isEnhancement = false
    } = await req.json();

    // Initialize Supabase client for logging usage
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    console.log(`📝 Article generation request:`)
    console.log(`  - Language: ${language}`)
    console.log(`  - Is Preview: ${isPreview}`)
    console.log(`  - Is Full Article: ${isFullArticle}`)
    console.log(`  - Is Enhancement: ${isEnhancement}`)
    console.log(`  - Max Tokens: ${maxTokens}`)
    console.log(`  - Model: ${model}`)
    console.log(`  - Prompt length: ${prompt?.length || 0}`)

    if (!prompt) {
      throw new Error('Prompt is required');
    }

    // IMPORTANT: Check if we should use the configured prompts from database
    let finalPrompt = prompt;
    let customClaudePrompt = '';
    let articleStructurePrompt = '';
    let claudeStage5Prompt = '';
    
    // Try to get the latest prompts from database
    try {
      const { data: ownerConfig, error: configError } = await supabase
        .from('owner_config')
        .select('global_settings')
        .limit(1)
        .single();

      if (!configError && ownerConfig?.global_settings) {
        const globalSettings = ownerConfig.global_settings as Record<string, any>;
        customClaudePrompt = globalSettings?.claude_enhancement_prompt || '';
        articleStructurePrompt = globalSettings?.article_structure_prompt || '';
        claudeStage5Prompt = globalSettings?.claude_stage5_prompt || '';
      }
    } catch (error) {
      console.log('⚠️ Could not fetch prompts from database:', error);
    }

    // STAGE 5: Use Claude Stage 5 Enhancement Prompt for enhancements (highest priority)
    if (claudeStage5Prompt && claudeStage5Prompt.trim() && isEnhancement) {
      console.log('🎨 Using Claude Stage 5 Enhancement Prompt from database (Stage 5 enhancement)');
      finalPrompt = claudeStage5Prompt;
      
      // Replace template variables in the Stage 5 prompt with actual values
      finalPrompt = finalPrompt
        .replace(/\{\{language\}\}/g, language);
        
      // Replace article-specific variables if videoData is provided  
      if (videoData) {
        finalPrompt = finalPrompt
          .replace(/\{\{article\.title\}\}/g, videoData.title || 'Untitled')
          .replace(/\{\{article\.content\}\}/g, prompt || ''); // Use original prompt as content
      }
      
      // If no videoData but we still need to replace article placeholders
      if (!videoData) {
        finalPrompt = finalPrompt
          .replace(/\{\{article\.title\}\}/g, 'Article Title')
          .replace(/\{\{article\.content\}\}/g, prompt || '');
      }
      
      // Try to get customer data if userId is provided
      if (userId) {
        try {
          const { data: customers, error: customerError } = await supabase
            .from('customers')
            .select('*')
            .eq('user_id', userId)
            .limit(1)
            .single();

          if (!customerError && customers) {
            // Replace customer template variables
            const customerData = customers;
            finalPrompt = finalPrompt
              .replace(/\{\{customer\.company\s*\|\|\s*['"'].*?['"']\}\}/g, customerData.company || 'the company')
              .replace(/\{\{customer\.company\}\}/g, customerData.company || 'the company')
              .replace(/\{\{JSON\.stringify\(customer\.strategy_settings\s*\|\|\s*\{\}\)\}\}/g, JSON.stringify(customerData.strategy_settings || {}));
              
            // Replace strategy settings if available
            if (customerData.strategy_settings) {
              const strategySettings = customerData.strategy_settings as any;
              finalPrompt = finalPrompt
                .replace(/\{\{customer\.strategy_settings\.contentGoal\s*\|\|\s*['"'].*?['"']\}\}/g, strategySettings.contentGoal || 'inform and engage audience')
                .replace(/\{\{customer\.strategy_settings\.communicationStyle\s*\|\|\s*['"'].*?['"']\}\}/g, strategySettings.communicationStyle || 'conversational and professional');
            }
          }
        } catch (error) {
          console.log('⚠️ Could not fetch customer data for Stage 5 template replacement:', error);
        }
      }
      
      console.log('🎨 Template variables replaced in Claude Stage 5 Enhancement Prompt');
    }
    // Otherwise, use custom Claude Enhancement Prompt for article generation
    else if (customClaudePrompt && customClaudePrompt.trim() && (isFullArticle || isPreview)) {
      console.log('📋 Using updated Claude Enhancement Prompt from database instead of provided prompt');
      finalPrompt = customClaudePrompt;
      
      // Replace template variables in the custom prompt with actual values
      finalPrompt = finalPrompt
        .replace(/\{\{language\}\}/g, language);
        
      // Replace article-specific variables if videoData is provided  
      if (videoData) {
        finalPrompt = finalPrompt
          .replace(/\{\{article\.title\}\}/g, videoData.title || 'Untitled')
          .replace(/\{\{article\.content\}\}/g, prompt || ''); // Use original prompt as content
      }
      
      // If no videoData but we still need to replace article placeholders
      if (!videoData) {
        finalPrompt = finalPrompt
          .replace(/\{\{article\.title\}\}/g, 'Article Title')
          .replace(/\{\{article\.content\}\}/g, prompt || '');
      }
      
      // Try to get customer data if userId is provided
      if (userId) {
        try {
          const { data: customers, error: customerError } = await supabase
            .from('customers')
            .select('*')
            .eq('user_id', userId)
            .limit(1)
            .single();

          if (!customerError && customers) {
            // Replace customer template variables
            const customerData = customers;
            finalPrompt = finalPrompt
              .replace(/\{\{customer\.company\s*\|\|\s*['"'].*?['"']\}\}/g, customerData.company || 'the company')
              .replace(/\{\{customer\.company\}\}/g, customerData.company || 'the company');
              
            // Replace strategy settings if available
            if (customerData.strategy_settings) {
              const strategySettings = customerData.strategy_settings as any;
              finalPrompt = finalPrompt
                .replace(/\{\{customer\.strategy_settings\.contentGoal\s*\|\|\s*['"'].*?['"']\}\}/g, strategySettings.contentGoal || 'inform and engage audience')
                .replace(/\{\{customer\.strategy_settings\.communicationStyle\s*\|\|\s*['"'].*?['"']\}\}/g, strategySettings.communicationStyle || 'conversational and professional');
            }
          }
        } catch (error) {
          console.log('⚠️ Could not fetch customer data for template replacement:', error);
        }
      }
      
      console.log('📋 Template variables replaced in enhancement prompt');
    } else {
      console.log('📋 Using provided prompt (no custom enhancement prompt found or not applicable)');
    }

    // Apply Article Structure & Formatting Prompt if available
    if (articleStructurePrompt && articleStructurePrompt.trim() && (isFullArticle || isPreview)) {
      console.log('📋 Applying Article Structure & Formatting Guidelines');
      
      // Append structure guidelines to the final prompt
      finalPrompt += '\n\n=== ARTICLE STRUCTURE & FORMATTING REQUIREMENTS ===\n\n' + articleStructurePrompt;
      
      // Replace template variables in the structure prompt
      finalPrompt = finalPrompt
        .replace(/\{\{article_title\}\}/g, videoData?.title || 'Article Title')
        .replace(/\{\{article_content\}\}/g, prompt || '')
        .replace(/\{\{target_audience\}\}/g, 'target audience')
        .replace(/\{\{content_goals\}\}/g, 'inform and engage')
        .replace(/\{\{brand_voice\}\}/g, 'professional and approachable')
        .replace(/\{\{industry\}\}/g, 'business')
        .replace(/\{\{word_count\}\}/g, '800+')
        .replace(/\{\{seo_keywords\}\}/g, 'relevant keywords')
        .replace(/\{\{publication_date\}\}/g, new Date().toLocaleDateString());
      
      console.log('📋 Article Structure & Formatting Guidelines applied to prompt');
    }

    let response;
    let apiModel = '';
    let serviceName = '';
    let usage;
    let content = '';

    if (model === 'claude') {
      // Use Claude for content enhancement
      const claudeApiKey = Deno.env.get('ANTHROPIC_API_KEY');
      if (!claudeApiKey) {
        console.error('❌ Claude API key not found');
        throw new Error('Claude API key not configured');
      }

      apiModel = 'claude-sonnet-4-20250514';
      serviceName = 'Claude';
      const systemPrompt = await getSystemPrompt(language, isPreview, isFullArticle);

      console.log(`🤖 Calling Claude API with model: ${apiModel}`);

      response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': claudeApiKey,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: apiModel,
          max_tokens: maxTokens,
          temperature: temperature,
          system: systemPrompt,
          messages: [
            {
              role: 'user',
              content: finalPrompt
            }
          ]
        })
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error(`❌ Claude API error: ${response.status} - ${errorData}`);
        throw new Error(`Claude API error: ${response.status} - ${errorData}`);
      }

      const data = await response.json();
      console.log(`🔍 RAW Claude API Response:`, JSON.stringify(data, null, 2));
      
      content = data.content?.[0]?.text;
      usage = {
        prompt_tokens: data.usage?.input_tokens || 0,
        completion_tokens: data.usage?.output_tokens || 0,
        total_tokens: (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0)
      };

    } else {
      // Use OpenAI GPT
      const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
      if (!openaiApiKey) {
        console.error('❌ OpenAI API key not found');
        throw new Error('OpenAI API key not configured');
      }

      apiModel = 'gpt-4.1-2025-04-14';
      serviceName = 'GPT-4';
      const systemPrompt = await getSystemPrompt(language, isPreview, isFullArticle);

      console.log(`🤖 Calling OpenAI API with model: ${apiModel}`);
      
      response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openaiApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: apiModel,
          messages: [
            {
              role: 'system',
              content: systemPrompt
            },
            {
              role: 'user',
              content: finalPrompt
            }
          ],
          max_tokens: maxTokens,
          temperature: temperature
        })
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error(`❌ OpenAI API error: ${response.status} - ${errorData}`);
        throw new Error(`OpenAI API error: ${response.status} - ${errorData}`);
      }

      const data = await response.json();
      console.log(`🔍 RAW OpenAI API Response:`, JSON.stringify(data, null, 2));
      
      content = data.choices[0]?.message?.content;
      usage = data.usage;
    }

    // LOG CONTENT EXTRACTION DETAILS
    console.log(`📝 Content extraction details:`);
    console.log(`  - content exists: ${!!content}`);
    console.log(`  - content type: ${typeof content}`);
    console.log(`  - content length: ${content?.length || 0}`);

    if (!content) {
      console.error('❌ CRITICAL: No content generated by AI');
      throw new Error('No content generated by AI - returned empty content');
    }

    if (content.trim().length === 0) {
      console.error('❌ CRITICAL: AI returned empty/whitespace-only content');
      throw new Error('AI returned empty content');
    }

    console.log(`✅ Content generated successfully: ${content.length} characters`);
    console.log(`📋 Content preview (first 200 chars): "${content.substring(0, 200)}..."`);
    
    // Log usage statistics with detailed breakdown
    if (usage) {
      console.log(`📊 Token usage details:`);
      console.log(`  - Prompt tokens: ${usage.prompt_tokens}`);
      console.log(`  - Completion tokens: ${usage.completion_tokens}`);
      console.log(`  - Total tokens: ${usage.total_tokens}`);
      console.log(`  - Service: ${serviceName}`);
      console.log(`  - Model: ${apiModel}`);
    } else {
      console.warn('⚠️ No usage statistics returned from API');
    }

    // Record AI service usage if userId is provided
    if (userId && usage) {
      const contentType = isEnhancement ? 'article_enhancement' : 
                         isPreview ? 'article_preview' : 
                         isFullArticle ? 'full_article' : 'article_content';
      const usageType = isEnhancement ? 'article_enhancement' :
                        isPreview ? 'article_preview_generation' : 
                        isFullArticle ? 'full_article_generation' : 'content_generation';
      
      // Calculate cost based on service pricing
      let promptCost = 0;
      let completionCost = 0;
      
      if (serviceName === 'Claude') {
        // Claude pricing: $15 per 1M input tokens, $75 per 1M output tokens
        promptCost = (usage.prompt_tokens / 1000000) * 15;
        completionCost = (usage.completion_tokens / 1000000) * 75;
      } else {
        // GPT-4 pricing: $0.03 per 1K input tokens, $0.06 per 1K output tokens
        promptCost = (usage.prompt_tokens / 1000) * 0.03;
        completionCost = (usage.completion_tokens / 1000) * 0.06;
      }
      
      const totalCost = promptCost + completionCost;

      const { error: usageError } = await supabase
        .from('ai_service_usage')
        .insert({
          user_id: userId,
          customer_id: customerId,
          service_name: serviceName,
          usage_type: usageType,
          content_type: contentType,
          content_id: contentId,
          tokens_consumed: usage.total_tokens,
          cost_usd: totalCost,
          metadata: {
            model_used: apiModel,
            prompt_tokens: usage.prompt_tokens,
            completion_tokens: usage.completion_tokens,
            total_tokens: usage.total_tokens,
            language: language,
            is_preview: isPreview,
            is_full_article: isFullArticle,
            is_enhancement: isEnhancement,
            content_length: content.length,
            video_data: videoData
          }
        });

      if (usageError) {
        console.error(`❌ Error recording AI usage:`, usageError);
      } else {
        console.log(`📊 Successfully recorded AI usage: ${usage.total_tokens} tokens, $${totalCost.toFixed(6)} (${serviceName})`);
      }
    }

    return new Response(JSON.stringify({
      success: true,
      content: content,
      tokenUsage: usage,
      language: language,
      isPreview: isPreview,
      isFullArticle: isFullArticle
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('❌ Generate Articles function error:', error);
    
    return new Response(JSON.stringify({
      success: false,
      error: error.message,
      details: error.stack
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function getSystemPrompt(language: string, isPreview: boolean, isFullArticle: boolean): Promise<string> {
  try {
    // Get the latest Claude Enhancement Prompt from database
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: ownerConfig, error } = await supabase
      .from('owner_config')
      .select('global_settings')
      .limit(1)
      .single();

    let claudePrompt = '';
    
    if (!error && ownerConfig?.global_settings) {
      const globalSettings = ownerConfig.global_settings as Record<string, any>;
      claudePrompt = globalSettings?.claude_enhancement_prompt || '';
    }

    // If we have a custom Claude prompt from the database, use it
    if (claudePrompt && claudePrompt.trim()) {
      console.log('📋 Using Claude Enhancement Prompt from database');
      return claudePrompt;
    }

    // Enhanced language-specific system prompts
    const isHebrew = language.toLowerCase().includes('hebrew') || language.toLowerCase().includes('עברית');
    
    // Fallback to default prompts if no custom prompt is set
    console.log(`📋 Using default system prompt for language: ${language}`);
    
    let basePrompt = '';
    
    if (isHebrew) {
      basePrompt = `אתה כותב תוכן מומחה המתמחה ביצירת תוכן עסקי איכותי בעברית. 
      חובה לכתוב הכל בעברית בלבד - כל מילה, כל כותרת, כל פסקה.
      אסור לערבב אנגלית או שפות אחרות בתוכן.`;
    } else {
      basePrompt = `You are a master content creator specializing in creating high-value, strategically aligned business content.`;
    }
    
    if (isPreview) {
      if (isHebrew) {
        return `${basePrompt}

המשימה שלך היא ליצור תצוגות מקדימות של תוכן אסטרטגי שעוזרות למשתמשים להבין את הערך של יצירת מאמרים מלאים.

דרישות:
1. כתוב הכל בעברית בלבד - חובה!
2. היה קצר אך משכנע
3. התמקד בערך אסטרטגי והשפעה עסקית
4. השתמש בפורמט המדויק שנדרש
5. ספק תובנות ישימות
6. התאם לאישיות המותג ופרופיל הקהל שניתן
7. שקול אופטימיזציה ל-LLMO כשצוין
8. כלול הקשר תעשייתי רלוונטי`;
      } else {
        return `${basePrompt}

Your task is to create strategic content previews that help users understand the value of generating full articles.

Requirements:
1. Write everything in ${language}
2. Be concise but compelling
3. Focus on strategic value and business impact
4. Use the exact format requested in the prompt
5. Provide actionable insights
6. Align with the brand personality and audience profile provided
7. Consider LLMO optimization when specified
8. Include relevant industry context`;
      }
    }
    
    if (isFullArticle) {
      if (isHebrew) {
        return `${basePrompt}

עליך לפעול לפי הוראות כתיבת המאמר המשופרות שסופקו במדויק. הוראות אלה כוללות:
- הקשר עסקי ומותגי מרכזי כולל ערכי החברה וקול המותג
- פרופיל קהל יעד עם דמוגרפיה והעדפות
- הגדרות אסטרטגיית תוכן כולל יעדים ורמות איכות
- דרישות אופטימיזציה ל-LLMO (אם מופעל)
- דרישות מבנה מאמר (אם צוין)
- הנחיות כתיבה עם דרישות שפה חובה
- סטנדרטים איכות ומדדי הצלחה

דרישות קריטיות:
1. כתוב הכל בעברית - חובה מוחלטת!
2. פעל לפי כל הנחיות המותג והקשר החברה שסופקו
3. התמקד בפרופיל הקהל הספציפי שהוזכר
4. התאם ליעדי התוכן והגדרות האסטרטגיה
5. השתמש במבנה מאמר נכון אם צוין
6. כלול אופטימיזציה ל-LLMO כשמופעל
7. עמוד בסטנדרטים רמת איכות (סטנדרטי/פרימיום)
8. צור מאמרים באורך מתאים לפי הגדרת אורך התוכן
9. השתמש בקול המותג ואישיות באופן עקבי
10. התייחס לכאבי הקהל ושאיפות
11. כלול אזכורי מותג טבעיים כשמתאים
12. אופטימיזציה ל-SEO תוך שמירה על קריאות
13. השתמש בפורמט המדויק הנדרש (TITLE:, EXCERPT:, CONTENT:)
14. וודא שהתוכן מרגיש מותאם באופן ייחודי לחברה והקהל הספציפיים

המר את תוכן המקור באמצעות כל ההנחיות המשופרות שסופקו, וודא שכל אלמנט משקף את המותג הייחודי של החברה, הקהל והגדרות האסטרטגיה.`;
      } else {
        return `${basePrompt}

You must follow the Enhanced Article Writing Instructions provided in the user prompt exactly. These instructions contain:
- Core Business & Brand Context including company values and brand voice
- Target Audience Profile with demographics and preferences  
- Content Strategy Settings including goals and quality levels
- LLMO optimization requirements (if enabled)
- Article Structure Requirements (if specified)
- Writing Guidelines with mandatory language requirements
- Quality Standards & Success Metrics

Requirements:
1. Write everything in ${language} (CRITICAL - NO EXCEPTIONS)
2. Follow ALL brand guidelines and company context provided
3. Target the specific audience profile mentioned
4. Align with content goals and strategy settings
5. Use proper article structure if specified
6. Include LLMO optimization when enabled
7. Meet quality level standards (standard/premium)
8. Create articles of appropriate length based on content length setting
9. Use the brand voice and personality consistently
10. Address audience pain points and aspirations
11. Include natural brand mentions when appropriate
12. Optimize for SEO while maintaining readability
13. Use the exact format requested (TITLE:, EXCERPT:, CONTENT:)
14. Ensure content feels uniquely crafted for this specific company and audience

Transform the source content using ALL the enhanced guidelines provided, ensuring every element reflects the company's unique brand, audience, and strategy settings.`;
      }
    }
    
    if (isHebrew) {
      return `${basePrompt}

דרישות:
1. כתוב הכל בעברית בלבד - חובה!
2. צור תוכן איכותי ומעניין
3. פעל לפי הפורמט הספציפי הנדרש
4. ספק ערך אמיתי לקוראים
5. שמור על סטנדרטים מקצועיים
6. התאם להנחיות מותג שסופקו
7. שקול העדפות והיעדים של הקהל`;
    } else {
      return `${basePrompt}

Requirements:
1. Write everything in ${language}
2. Create high-quality, engaging content
3. Follow the specific format requested
4. Provide genuine value to readers
5. Maintain professional standards
6. Align with any brand guidelines provided
7. Consider audience preferences and goals`;
    }

  } catch (error) {
    console.error('❌ Error fetching Claude Enhancement Prompt:', error);
    
    // Return a safe fallback prompt
    return `You are an expert content writer who creates engaging, SEO-optimized content in ${language}. Follow the specific format requested and provide genuine value to readers.`;
  }
}
