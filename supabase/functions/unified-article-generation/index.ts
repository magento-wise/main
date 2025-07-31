import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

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
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { user_id, customer_id, article_id, preview_ids } = await req.json();

    if (!user_id || !customer_id) {
      throw new Error('Missing required parameters: user_id and customer_id');
    }

    console.log(`Processing article generation for user ${user_id}, customer ${customer_id}`);

    // Case 1: Generate content for an existing article (from queued_for_generation stage)
    if (article_id) {
      console.log(`Generating content for existing article: ${article_id}`);
      
      const { data: article, error: articleError } = await supabaseClient
        .from('articles')
        .select('*')
        .eq('id', article_id)
        .eq('customer_id', customer_id)
        .single();

      if (articleError || !article) {
        console.error('Error fetching article:', articleError);
        throw new Error('Article not found');
      }

      // Find the related preview using the direct preview_id relationship
      let preview = null;
      
      if (article.preview_id) {
        const { data: previewData, error: previewError } = await supabaseClient
          .from('article_previews')
          .select('*')
          .eq('id', article.preview_id)
          .maybeSingle();

        if (previewError) {
          console.error('Error fetching preview by ID:', previewError);
        } else {
          preview = previewData;
        }
      }
      
      // If no preview found by ID, try to find by video_id and title as fallback
      if (!preview) {
        const { data: fallbackPreview, error: fallbackError } = await supabaseClient
          .from('article_previews')
          .select('*')
          .eq('video_id', article.video_id)
          .eq('customer_id', customer_id)
          .maybeSingle();

        if (fallbackError) {
          console.error('Error fetching fallback preview:', fallbackError);
        } else {
          preview = fallbackPreview;
        }
      }
      
      // If still no preview found, create a minimal preview object for generation
      if (!preview) {
        console.warn('No preview found, creating minimal preview data for article generation');
        preview = {
          suggested_title: article.title,
          summary: `Article content for: ${article.title}`,
          strategic_value: 'Valuable content for audience engagement',
          channel_name: article.channel_name || 'Unknown Channel',
          video_title: article.title,
          video_id: article.video_id
        };
      }

      // Generate content for the existing article
      const generatedContent = await generateArticleContent(supabaseClient, preview, customer_id, user_id);
      
      // Update the article with generated content
      const { error: updateError } = await supabaseClient
        .from('articles')
        .update({
          content: generatedContent.content,
          excerpt: generatedContent.excerpt,
          workflow_stage: 'awaiting_final_approval',
          full_article_generated_at: new Date().toISOString(),
          status: 'pending',
          enhanced_by: 'Claude', // Mark as enhanced by Claude
          enhanced_at: new Date().toISOString()
        })
        .eq('id', article_id);

      if (updateError) {
        console.error('Error updating article:', updateError);
        throw new Error('Failed to update article');
      }

      // Trigger banner generation for the article
      console.log(`Triggering banner generation for article: ${article_id}`);
      try {
        const { error: bannerError } = await supabaseClient.functions.invoke('auto-banner-generation', {
          body: {
            articleId: article_id,
            userId: user_id,
            customerId: customer_id
          }
        });

        if (bannerError) {
          console.error('Banner generation failed:', bannerError);
          // Don't fail the whole process if banner generation fails
        } else {
          console.log(`Banner generation triggered successfully for article: ${article_id}`);
        }
      } catch (bannerGenError) {
        console.error('Error triggering banner generation:', bannerGenError);
        // Continue without failing the main process
      }

      console.log(`Successfully generated content for article: ${article.title}`);
      
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Article content generated successfully',
          article_id: article_id
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Case 2: Generate articles from approved previews (original functionality)
    if (preview_ids && preview_ids.length > 0) {
      console.log(`Generating articles from ${preview_ids.length} previews`);
      
      const { data: previews, error: previewError } = await supabaseClient
        .from('article_previews')
        .select('*')
        .in('id', preview_ids)
        .eq('user_id', user_id)
        .eq('status', 'approved');

      if (previewError) {
        console.error('Error fetching previews:', previewError);
        throw new Error('Failed to fetch approved previews');
      }

      if (!previews || previews.length === 0) {
        throw new Error('No approved previews found');
      }

      const generatedArticles = [];

      for (const preview of previews) {
        try {
          const generatedContent = await generateArticleContent(supabaseClient, preview, customer_id, user_id);
          
          // Create new article
          const { data: article, error: articleError } = await supabaseClient
            .from('articles')
            .insert({
              customer_id: customer_id,
              title: preview.suggested_title,
              content: generatedContent.content,
              excerpt: generatedContent.excerpt,
              status: 'pending',
              workflow_stage: 'awaiting_final_approval',
              channel_name: preview.channel_name,
              video_id: preview.video_id,
              full_article_generated_at: new Date().toISOString(),
              enhanced_by: 'Claude', // Mark as enhanced by Claude
              enhanced_at: new Date().toISOString()
            })
            .select()
            .single();

          if (articleError) {
            console.error('Error creating article:', articleError);
            throw new Error('Failed to create article');
          }

          // Update preview status
          const { error: updateError } = await supabaseClient
            .from('article_previews')
            .update({ 
              status: 'published',
              article_id: article.id 
            })
            .eq('id', preview.id);

          if (updateError) {
            console.error('Error updating preview:', updateError);
          }

          // Trigger banner generation for the new article
          console.log(`Triggering banner generation for new article: ${article.id}`);
          try {
            const { error: bannerError } = await supabaseClient.functions.invoke('auto-banner-generation', {
              body: {
                articleId: article.id,
                userId: user_id,
                customerId: customer_id
              }
            });

            if (bannerError) {
              console.error('Banner generation failed for new article:', bannerError);
              // Don't fail the whole process if banner generation fails
            } else {
              console.log(`Banner generation triggered successfully for new article: ${article.id}`);
            }
          } catch (bannerGenError) {
            console.error('Error triggering banner generation for new article:', bannerGenError);
            // Continue without failing the main process
          }

          generatedArticles.push(article);
          console.log(`Successfully generated article: ${article.title}`);

        } catch (error) {
          console.error(`Error processing preview ${preview.id}:`, error);
        }
      }

      if (generatedArticles.length === 0) {
        throw new Error('Failed to generate any articles');
      }

      return new Response(
        JSON.stringify({ 
          success: true, 
          generated_count: generatedArticles.length,
          articles: generatedArticles 
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    throw new Error('Either article_id or preview_ids must be provided');

  } catch (error) {
    console.error('Error in unified-article-generation function:', error);
    return new Response(
      JSON.stringify({ 
        error: error.message || 'An unexpected error occurred',
        success: false 
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

async function generateArticleContent(supabaseClient: any, preview: any, customer_id: string, user_id: string) {
  console.log(`Generating content for preview: ${preview.suggested_title}`);

  // Get customer's content strategy settings
  const { data: customer, error: customerError } = await supabaseClient
    .from('customers')
    .select('strategy_settings, brand_settings')
    .eq('id', customer_id)
    .single();

  if (customerError) {
    console.error('Error fetching customer settings:', customerError);
    throw new Error('Failed to fetch customer settings');
  }

  // Fetch all user prompt overrides
  const { data: userPromptOverrides, error: userPromptError } = await supabaseClient
    .from('user_prompt_overrides')
    .select('*')
    .eq('user_id', user_id)
    .eq('customer_id', customer_id)
    .eq('prompt_type', 'content_generation')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (userPromptError) {
    console.error('Error fetching user prompt overrides:', userPromptError);
  }

  // Get transcript data - try to get video transcript or use preview summary
  let transcript = preview.summary || '';
  
  // Define the hierarchical prompt system inline (since edge functions need to be self-contained)
  const platformDefaults = {
    speakerAttribution: false,
    speakerRule: "Write as if the user discovered these insights personally through their own research and experience. Never reference the original speaker unless explicitly requested by user override.",
    minimumWordCount: 1500,
    seoOptimization: true,
    includeActionableSteps: true,
    extractAllMetrics: true,
    defaultLanguage: 'English',
    defaultContentDepth: 'stepByStep',
    requireIntroduction: true,
    requireConclusion: true,
    coreForbiddenActions: [
      "Never add information not explicitly mentioned in the transcript",
      "Never mention the speaker's name unless user specifically requests speaker attribution",
      "Never reference 'watching a video' or 'in this video' - write as personal insights",
      "Never create shallow or surface-level content - always provide depth and value",
      "Never ignore the user's strategic content goals and target audience",
      "Never compromise on content quality for speed or convenience",
      "Never use generic templates - always customize for the specific content and user"
    ],
    qualityStandards: [
      "Content must be immediately actionable and valuable to the target audience",
      "Include specific metrics, data points, and examples from the transcript",
      "Provide step-by-step implementation guidance where relevant",
      "Maintain professional tone while matching user's communication style",
      "Ensure content supports the user's strategic business objectives",
      "Create content that establishes thought leadership and authority",
      "Include relevant internal linking opportunities and SEO optimization"
    ],
    brandingGuidelines: [
      "Position the user as the expert and thought leader in their field",
      "Align content with the user's brand voice and messaging strategy",
      "Include appropriate calls-to-action that support business goals",
      "Maintain consistency with user's established content themes",
      "Support the user's content marketing and lead generation objectives",
      "Create content that enhances the user's professional reputation"
    ]
  };

  // Build user strategy settings from customer data and user overrides
  const userStrategySettings = {
    ...customer?.strategy_settings,
    customInstructions: userPromptOverrides?.[0]?.custom_prompt_content || undefined
  };
  console.log('🎯 Using simplified prompt system');
  console.log(`Found ${userPromptOverrides?.length || 0} user prompt overrides`);

  // Build a comprehensive prompt using the platform defaults and user settings
  let prompt = `## ⚠️ CRITICAL INSTRUCTION HIERARCHY ⚠️

**PRIORITY SYSTEM:**
🔴 **USER PREFERENCES** (HIGHEST PRIORITY) - Must be followed even if conflicting with platform rules
🟡 **PLATFORM DEFAULTS** (MEDIUM PRIORITY) - Apply only where user hasn't specified preferences  
🟢 **GENERAL GUIDELINES** (LOWEST PRIORITY) - Fallback for anything not specified above

**CONFLICT RESOLUTION RULE:** User preferences ALWAYS override platform defaults and general guidelines.

## 🔴 USER PREFERENCES (HIGHEST PRIORITY)`;

  // Add user overrides if any
  if (userStrategySettings.customInstructions) {
    prompt += `\n\n**CUSTOM INSTRUCTIONS OVERRIDE (ABSOLUTE PRIORITY):**\n${userStrategySettings.customInstructions}`;
  }

  if (userStrategySettings.minimumWordCount) {
    prompt += `\n\n**WORD COUNT OVERRIDE:** Target word count: ${userStrategySettings.minimumWordCount} words`;
  }

  if (userStrategySettings.language) {
    prompt += `\n\n**LANGUAGE OVERRIDE:** Write ENTIRELY in: ${userStrategySettings.language}`;
  }

  if (userStrategySettings.speakerAttribution !== undefined) {
    if (userStrategySettings.speakerAttribution) {
      prompt += `\n\n**SPEAKER ATTRIBUTION OVERRIDE:** INCLUDE speaker attribution and credit the original expert`;
    } else {
      prompt += `\n\n**SPEAKER ATTRIBUTION OVERRIDE:** DO NOT mention the speaker or reference watching a video`;
    }
  }

  prompt += `\n\n## 🟡 PLATFORM DEFAULTS (MEDIUM PRIORITY)
Apply these rules ONLY where user hasn't specified overrides:

**CORE BUSINESS RULES:**`;
  platformDefaults.coreForbiddenActions.forEach(action => {
    prompt += `\n- ${action}`;
  });

  prompt += `\n\n**QUALITY STANDARDS:**`;
  platformDefaults.qualityStandards.forEach(standard => {
    prompt += `\n- ${standard}`;
  });

  prompt += `\n\n**BRANDING GUIDELINES:**`;
  platformDefaults.brandingGuidelines.forEach(guideline => {
    prompt += `\n- ${guideline}`;
  });

  prompt += `\n\n## 📄 CONTENT TO PROCESS

**SOURCE TRANSCRIPT:**
${transcript.substring(0, 4000)}${transcript.length > 4000 ? '...[truncated]' : ''}

**TRANSCRIPT LENGTH:** ${transcript.length} characters`;

  if (preview) {
    prompt += `\n\n**ARTICLE PREVIEW DATA:**`;
    if (preview.suggested_title) {
      prompt += `\n- Suggested Title: ${preview.suggested_title}`;
    }
    if (preview.summary) {
      prompt += `\n- Summary: ${preview.summary}`;
    }
    if (preview.strategic_value) {
      prompt += `\n- Strategic Value: ${preview.strategic_value}`;
    }
  }

  prompt += `\n\n## ✅ FINAL OUTPUT REQUIREMENTS

Create a complete, high-quality article that:
- Follows the instruction hierarchy exactly as specified above
- Extracts all valuable insights from the transcript
- Meets the specified word count and quality standards
- Aligns with strategic content goals
- Maintains professional writing standards

Provide the complete article content now.`;

  console.log(`✅ Using simplified prompt system`);
  console.log(`🔧 Applied user settings: ${Object.keys(userStrategySettings).length} settings found`);

  // Fetch API keys from platform_api_keys table (where /integrations/ai-tools stores them)
  const { data: openaiKeys, error: openaiError } = await supabaseClient
    .from('platform_api_keys')
    .select('api_key, status')
    .eq('provider', 'openai')
    .eq('user_id', user_id)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1);

  const { data: googleKeys, error: googleError } = await supabaseClient
    .from('platform_api_keys')
    .select('api_key, status')
    .eq('provider', 'gemini')
    .eq('user_id', user_id)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1);

  console.log('🔍 API keys query result:', {
    openai: { data: openaiKeys, error: openaiError },
    google: { data: googleKeys, error: googleError }
  });

  // Use OpenAI key first, fallback to Google, then to environment variable
  let apiKey = openaiKeys?.[0]?.api_key || googleKeys?.[0]?.api_key || Deno.env.get('OPENAI_API_KEY');
  
  if (!apiKey) {
    throw new Error('No API key found in database or environment');
  }

  console.log('🔑 Using API key:', apiKey.substring(0, 10) + '...');

  // Generate article content using OpenAI with the hierarchical prompt
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages: [
        { 
          role: 'system', 
          content: 'You are an expert content writer that follows user instructions precisely and creates high-quality, engaging articles.'
        },
        { 
          role: 'user', 
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 3000,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.status}`);
  }

  const aiResponse = await response.json();
  let generatedContent = aiResponse.choices[0].message.content;

  // 🎨 CLAUDE AI ENHANCEMENT STEP
  console.log('🎨 Starting Claude AI enhancement process...');
  
  try {
    // Get Claude API key - check platform_api_keys first, then owner_config, then environment
    let anthropicApiKey = null;
    
    // First, try to get from platform_api_keys table (where /integrations/ai-tools stores them)
    const { data: platformKeys, error: platformError } = await supabaseClient
      .from('platform_api_keys')
      .select('api_key')
      .eq('provider', 'anthropic')
      .eq('status', 'active')
      .eq('user_id', user_id)
      .order('created_at', { ascending: false })
      .limit(1);

    if (!platformError && platformKeys?.[0]?.api_key) {
      anthropicApiKey = platformKeys[0].api_key;
      console.log('🔑 Claude API key found in platform_api_keys table');
    } else {
      // Fallback to owner_config table
      const { data: ownerConfigs, error: configError } = await supabaseClient
        .from('owner_config')
        .select('claude_api_key')
        .order('created_at', { ascending: false })
        .limit(1);

      if (!configError && ownerConfigs?.[0]?.claude_api_key) {
        anthropicApiKey = ownerConfigs[0].claude_api_key;
        console.log('🔑 Claude API key found in owner_config table');
      } else {
        // Final fallback to environment variable
        anthropicApiKey = Deno.env.get('ANTHROPIC_API_KEY');
        if (anthropicApiKey) {
          console.log('🔑 Claude API key found in environment variable');
        }
      }
    }
    
    if (anthropicApiKey) {
      console.log('🔑 Proceeding with Claude enhancement');
      
      // Get customer data for enhancement context
      const { data: customer, error: customerError } = await supabaseClient
        .from('customers')
        .select('*')
        .eq('id', customer_id)
        .single();

      if (customerError) {
        console.warn('⚠️ Could not fetch customer data for Claude enhancement:', customerError);
      } else {
        // Get Claude Enhancement Prompt from Prompt Center
        let enhancementPrompt = '';
        try {
          const { data: ownerConfigs, error: configError } = await supabaseClient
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
          article: { title: preview.suggested_title, content: generatedContent },
          language: customer.strategy_settings?.language || 'English'
        });

        console.log(`📡 Sending enhancement request to Claude...`);

        // Call Claude API
        const claudeResponse = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${anthropicApiKey}`,
            'Content-Type': 'application/json',
            'anthropic-version': '2023-06-01'
          },
          body: JSON.stringify({
            model: 'claude-3-5-sonnet-20241022',
            max_tokens: 3000,
            temperature: 0.3,
            messages: [
              { role: 'user', content: enhancementPrompt }
            ]
          }),
        });

        if (claudeResponse.ok) {
          const claudeData = await claudeResponse.json();
          const claudeContent = claudeData.content[0].text;
          
          console.log(`📝 Claude response received (${claudeContent.length} chars)`);

          // Parse enhanced content
          const titleMatch = claudeContent.match(/ENHANCED_TITLE:\s*(.+?)(?=ENHANCED_CONTENT:|$)/s);
          const contentMatch = claudeContent.match(/ENHANCED_CONTENT:\s*(.+)$/s);

          const enhancedTitle = titleMatch ? titleMatch[1].trim() : preview.suggested_title;
          const enhancedContent = contentMatch ? contentMatch[1].trim() : generatedContent;

          // Validate enhanced content quality
          if (enhancedContent && enhancedContent.length > 100) {
            console.log('✅ Claude enhancement successful, using enhanced content');
            generatedContent = enhancedContent;
          } else {
            console.warn('⚠️ Enhanced content appears invalid, using original GPT content');
          }
        } else {
          console.warn('⚠️ Claude API error, using original GPT content');
        }
      }
    } else {
      console.log('⚠️ No Claude API key found, skipping enhancement');
    }
  } catch (error) {
    console.error('❌ Claude enhancement error:', error);
    console.log('⚠️ Continuing with original GPT content');
  }

  // Create excerpt from first 200 characters
  const excerpt = generatedContent.substring(0, 200).trim() + '...';

  return {
    content: generatedContent,
    excerpt: excerpt
  };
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
  customer: any;
  article: { title: string; content: string };
  language: string;
}): string {
  let processedTemplate = template;
  
  // Replace customer variables
  processedTemplate = processedTemplate.replace(/\{\{customer\.company\s*\|\|\s*['"`].*?['"`]\}\}/g, context.customer.company || 'the company');
  processedTemplate = processedTemplate.replace(/\{\{language\}\}/g, context.language);
  
  // Replace article variables
  processedTemplate = processedTemplate.replace(/\{\{article\.title\}\}/g, context.article.title);
  processedTemplate = processedTemplate.replace(/\{\{article\.content\}\}/g, context.article.content);
  
  return processedTemplate;
}