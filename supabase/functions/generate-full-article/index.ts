import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface GenerationRequest {
  preview_id?: string;
  previewId?: string;
  article_id?: string;
  articleId?: string;
  customer_id?: string;
  user_id?: string;
  userId?: string;
  forceRegenerate?: boolean;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  let supabaseClient;
  let targetArticleId = null;
  
  try {
    supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const requestBody: GenerationRequest = await req.json();
    
    console.log('🚀 Starting article generation');
    console.log('📋 Raw request body:', JSON.stringify(requestBody, null, 2));
    
    // Handle both camelCase and snake_case parameter formats
    const preview_id = requestBody.preview_id || requestBody.previewId;
    const article_id = requestBody.article_id || requestBody.articleId;
    const user_id = requestBody.user_id || requestBody.userId;
    let customer_id = requestBody.customer_id;

    console.log('📋 Extracted params:', { preview_id, article_id, user_id, customer_id });
    
    if (!user_id) {
      throw new Error('user_id is required but not provided');
    }

    let preview = null;

    // Handle different call scenarios
    if (preview_id) {
      // Standard flow: preview-based generation
      const { data: previewData, error: previewError } = await supabaseClient
        .from('article_previews')
        .select('*')
        .eq('id', preview_id)
        .single();

      if (previewError || !previewData) {
        throw new Error(`Preview not found: ${previewError?.message}`);
      }
      
      preview = previewData;
      targetArticleId = preview.generation_article_id;
      
      if (!targetArticleId) {
        throw new Error('Preview does not have a linked article ID');
      }
    } else if (article_id) {
      // Direct article generation (for retry scenarios)
      targetArticleId = article_id;
      
      // Try to find associated preview for context
      const { data: previewData } = await supabaseClient
        .from('article_previews')
        .select('*')
        .eq('generation_article_id', article_id)
        .maybeSingle();
        
      preview = previewData; // May be null, that's okay for retries
    } else {
      throw new Error('Either preview_id or article_id must be provided');
    }

    console.log('✅ Target article ID:', targetArticleId);
    console.log('📄 Preview context:', preview ? 'Available' : 'Not available (direct retry)');

    // 2. Fetch customer_id if not provided and fetch customer strategy and brand settings
    if (!customer_id && user_id) {
      console.log('🔍 Customer ID not provided, fetching from user_id:', user_id);
      const { data: customerData, error: customerLookupError } = await supabaseClient
        .from('customers')
        .select('id')
        .eq('user_id', user_id)
        .single();
      
      if (customerLookupError || !customerData) {
        throw new Error(`Could not find customer for user: ${customerLookupError?.message}`);
      }
      
      customer_id = customerData.id;
      console.log('✅ Found customer_id:', customer_id);
    }

    const { data: customer, error: customerError } = await supabaseClient
      .from('customers')
      .select('*')
      .eq('id', customer_id)
      .single();

    if (customerError || !customer) {
      throw new Error(`Customer not found: ${customerError?.message}`);
    }

    // 3. Update article status to generating
    const { error: updateError } = await supabaseClient
      .from('articles')
      .update({ 
        status: 'generating',
        workflow_stage: 'generating_full_article'
      })
      .eq('id', targetArticleId);

    if (updateError) {
      console.error('Error updating article status:', updateError);
      throw new Error(`Failed to update article status: ${updateError.message}`);
    }

    // 4. Generate article using user's AI integrations
    const generatedContent = await generateArticleContent(preview, customer, supabaseClient, user_id);

    // 5. Update article with generated content
    const { error: contentUpdateError } = await supabaseClient
      .from('articles')
      .update({
        content: generatedContent.content,
        title: generatedContent.title,
        excerpt: generatedContent.excerpt,
        status: 'ready_for_review',
        workflow_stage: 'awaiting_final_approval',
        full_article_generated_at: new Date().toISOString(),
        analytics_data: {
          word_count: generatedContent.wordCount,
          quality_score: generatedContent.qualityScore,
          reading_time_minutes: Math.ceil(generatedContent.wordCount / 200),
          ai_enhancement: true,
          ai_provider: generatedContent.aiProvider,
          generation_completed_at: new Date().toISOString()
        }
      })
      .eq('id', targetArticleId);

    if (contentUpdateError) {
      throw new Error(`Failed to save generated content: ${contentUpdateError.message}`);
    }

    console.log('✅ Article generation completed successfully');

    return new Response(
      JSON.stringify({ 
        success: true, 
        article_id: targetArticleId,
        word_count: generatedContent.wordCount,
        quality_score: generatedContent.qualityScore
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ Article generation failed:', error);
    console.error('❌ Error details:', error.stack || error);
    
    // Update the article status to failed so it can be retried
    try {
      if (targetArticleId) {
        await supabaseClient
          .from('articles')
          .update({ 
            status: 'generation_failed',
            workflow_stage: 'generation_failed'
          })
          .eq('id', targetArticleId);
      }
    } catch (updateError) {
      console.error('Failed to update article status to failed:', updateError);
    }
    
    return new Response(
      JSON.stringify({ 
        error: error.message,
        details: error.stack,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

async function generateArticleContent(preview: any, customer: any, supabaseClient: any, userId: string) {
  // Get user's personal API keys from their AI integrations
  console.log('🔑 Starting API key fetch for user:', userId);
  console.log('🔑 User ID type:', typeof userId);
  console.log('🔑 User ID length:', userId?.length);
  
  const { data: userApiKeys, error: apiKeysError } = await supabaseClient
    .from('user_api_keys')
    .select('api_provider, api_key, is_active, user_id')
    .eq('user_id', userId)
    .eq('is_active', true);

  console.log('🔍 Raw API keys query result:', {
    data: userApiKeys,
    error: apiKeysError,
    dataLength: userApiKeys?.length || 0
  });

  if (apiKeysError) {
    console.error('❌ Error fetching API keys:', apiKeysError);
    throw new Error(`Failed to fetch user API keys: ${apiKeysError.message}`);
  }

  console.log('🔍 Detailed API keys found:');
  userApiKeys?.forEach((key, index) => {
    console.log(`  [${index}] Provider: "${key.api_provider}", Active: ${key.is_active}, HasKey: ${!!key.api_key}, UserID: ${key.user_id}`);
  });

  // Extract all available AI provider keys with exact and partial matches
  const openaiApiKey = userApiKeys?.find(key => {
    const provider = key.api_provider.toLowerCase();
    const match = provider === 'openai' || provider.includes('openai');
    console.log(`🔍 OpenAI check: "${key.api_provider}" -> ${match}`);
    return match;
  })?.api_key;

  const anthropicApiKey = userApiKeys?.find(key => {
    const provider = key.api_provider.toLowerCase();
    const matchClaude = provider === 'claude' || provider.includes('claude');
    const matchAnthropic = provider === 'anthropic' || provider.includes('anthropic');
    const match = matchClaude || matchAnthropic;
    console.log(`🔍 Claude/Anthropic check: "${key.api_provider}" -> claude:${matchClaude}, anthropic:${matchAnthropic}, match:${match}`);
    return match;
  })?.api_key;

  const xaiApiKey = userApiKeys?.find(key => {
    const provider = key.api_provider.toLowerCase();
    const match = provider === 'xai' || provider === 'grok' || provider.includes('xai') || provider.includes('grok');
    console.log(`🔍 xAI/Grok check: "${key.api_provider}" -> ${match}`);
    return match;
  })?.api_key;

  const deepseekApiKey = userApiKeys?.find(key => {
    const provider = key.api_provider.toLowerCase();
    const match = provider === 'deepseek' || provider.includes('deepseek');
    console.log(`🔍 DeepSeek check: "${key.api_provider}" -> ${match}`);
    return match;
  })?.api_key;

  const geminiApiKey = userApiKeys?.find(key => {
    const provider = key.api_provider.toLowerCase();
    const match = provider === 'gemini' || provider === 'google' || provider.includes('gemini') || provider.includes('google');
    console.log(`🔍 Gemini/Google check: "${key.api_provider}" -> ${match}`);
    return match;
  })?.api_key;

  console.log('🔑 Final API provider results:');
  console.log('  - OpenAI:', !!openaiApiKey, openaiApiKey ? '(key found)' : '(no key)');
  console.log('  - Anthropic:', !!anthropicApiKey, anthropicApiKey ? '(key found)' : '(no key)');
  console.log('  - xAI/Grok:', !!xaiApiKey);
  console.log('  - DeepSeek:', !!deepseekApiKey);
  console.log('  - Gemini:', !!geminiApiKey);

  if (!openaiApiKey && !anthropicApiKey && !xaiApiKey && !deepseekApiKey && !geminiApiKey) {
    console.error('❌ No AI API keys found after all checks!');
    console.error('Available keys in database:', userApiKeys?.map(k => k.api_provider));
    throw new Error('No AI API keys configured. Please add at least one AI API key (OpenAI, Anthropic, xAI, DeepSeek, or Gemini) in Settings > AI Tools.');
  }

  const brandVoice = customer.brand_settings?.brand_voice || 'Professional and engaging';
  const targetAudience = customer.audience_aspirations || 'General business audience';
  
  // Get Claude AI Enhancement Prompt from your prompt center
  console.log('🎯 Fetching Claude AI Enhancement Prompt from prompt center...');
  const { data: enhancementPromptData, error: promptError } = await supabaseClient
    .from('platform_default_prompts')
    .select('prompt_content')
    .eq('prompt_type', 'claude_enhancement')
    .eq('is_active', true)
    .maybeSingle();

  if (promptError) {
    console.error('❌ Error fetching Claude enhancement prompt:', promptError);
  }

  console.log('🎯 Claude prompt source:', enhancementPromptData ? 'Prompt Center' : 'Fallback Default');
  if (enhancementPromptData) {
    console.log('✅ Using Claude AI Enhancement Prompt from your Prompt Center');
  } else {
    console.log('⚠️ No Claude enhancement prompt found in Prompt Center, using fallback');
  }

  // Extract user's personalized strategy settings
  const strategySettings = customer.strategy_settings || {};
  console.log('🧠 User strategy settings found:', Object.keys(strategySettings).length > 0);
  
  // Build comprehensive user strategy context
  const userContentGoals = strategySettings.contentGoals || [];
  const userTargetAudience = strategySettings.targetAudience || targetAudience;
  const userToneStyle = strategySettings.toneStyle || [];
  const userMessageStyle = strategySettings.messageStyle || [];
  const userCommunicationStyle = strategySettings.communicationStyle || brandVoice;
  const userContentDepth = strategySettings.contentDepth || 'comprehensive';
  const userContentLength = strategySettings.contentLength || 'long-form';
  const userAudienceProfile = strategySettings.audienceProfile || {};
  const userCampaignStrategy = strategySettings.campaignStrategy || '';
  const userVisualDesign = strategySettings.visualDesign || {};

  console.log('📊 Strategy breakdown:', {
    contentGoals: userContentGoals.length,
    hasTargetAudience: !!userTargetAudience,
    toneStyles: userToneStyle.length,
    messageStyles: userMessageStyle.length,
    hasCommunicationStyle: !!userCommunicationStyle,
    hasAudienceProfile: Object.keys(userAudienceProfile).length > 0
  });

  // Use your custom Claude enhancement prompt from prompt center, or fallback to basic
  const claudePrompt = enhancementPromptData?.prompt_content || `
You are an expert content writer specializing in creating comprehensive, publication-ready articles that drive engagement and conversions.

USER'S PERSONALIZED STRATEGY:
${userContentGoals.length > 0 ? `- **Content Goals**: ${userContentGoals.join(', ')}` : ''}
${userTargetAudience ? `- **Target Audience**: ${userTargetAudience}` : ''}
${userToneStyle.length > 0 ? `- **Tone & Style**: ${userToneStyle.join(', ')}` : ''}
${userMessageStyle.length > 0 ? `- **Message Psychology**: ${userMessageStyle.join(', ')}` : ''}
${userCommunicationStyle ? `- **Communication Style**: ${userCommunicationStyle}` : ''}
${userContentDepth ? `- **Content Depth**: ${userContentDepth}` : ''}
${userContentLength ? `- **Content Length Target**: ${userContentLength}` : ''}
${userAudienceProfile.professionalLevel ? `- **Professional Level**: ${userAudienceProfile.professionalLevel}` : ''}
${userAudienceProfile.companySize ? `- **Company Size Focus**: ${userAudienceProfile.companySize}` : ''}
${userAudienceProfile.techSavviness ? `- **Tech Savviness**: ${userAudienceProfile.techSavviness}` : ''}
${userCampaignStrategy ? `- **Campaign Strategy**: ${userCampaignStrategy}` : ''}
${userVisualDesign.business_industry ? `- **Industry**: ${userVisualDesign.business_industry}` : ''}

BRAND IDENTITY:
- **Brand Voice**: ${brandVoice}
- **Company**: ${customer.company || 'Professional services'}
${userVisualDesign.brand_color_1 ? `- **Primary Brand Color**: ${userVisualDesign.brand_color_1}` : ''}
${userVisualDesign.design_style ? `- **Design Style**: ${userVisualDesign.design_style}` : ''}

ARTICLE GENERATION REQUIREMENTS:
1. Write a complete, ready-to-publish article of 1800-2500 words
2. Create an engaging, SEO-optimized title that aligns with user's content goals
3. Include a compelling introduction that hooks the specified target audience
4. Structure with clear headings and subheadings
5. Apply the user's tone and message psychology preferences
6. Add actionable insights matching the user's content depth preference
7. Include a strong conclusion with call-to-action that supports their campaign strategy
8. Write in the specified communication style and brand voice
9. Optimize for the user's target audience and professional level
10. Make it valuable and shareable content that achieves the user's content goals

ARTICLE FORMAT:
- Title: [Compelling, SEO-optimized title aligned with content goals]
- Introduction: [2-3 paragraphs that hook the target audience using preferred message style]
- Main sections with H2/H3 headings
- Practical examples and insights matching content depth preference
- Actionable takeaways relevant to audience professional level
- Strong conclusion supporting campaign strategy
- Call-to-action aligned with content goals

Focus on creating high-quality, valuable content that serves the user's specific strategy goals and resonates with their defined target audience.
`;

  // Build final prompt with article context and user strategy
  let contextSection = '';
  if (preview) {
    contextSection = `
CURRENT ARTICLE CONTEXT:
- **Original Title**: ${preview.suggested_title}
- **Summary**: ${preview.summary}
- **Strategic Value**: ${preview.strategic_value}
- **Strategic Fit**: ${preview.strategic_fit}
- **Video Title**: ${preview.video_title}
- **Source Channel**: ${preview.channel_name}

APPLY USER'S PERSONALIZED STRATEGY:
${userContentGoals.length > 0 ? `✅ **Content Goals**: ${userContentGoals.join(', ')}` : ''}
${userTargetAudience ? `🎯 **Target Audience**: ${userTargetAudience}` : ''}
${userToneStyle.length > 0 ? `🎨 **Tone & Style**: ${userToneStyle.join(', ')}` : ''}
${userMessageStyle.length > 0 ? `🧠 **Message Psychology**: ${userMessageStyle.join(', ')}` : ''}
${userCommunicationStyle ? `💬 **Communication Style**: ${userCommunicationStyle}` : ''}
${userContentDepth ? `📊 **Content Depth**: ${userContentDepth}` : ''}
${userContentLength ? `📏 **Length Target**: ${userContentLength}` : ''}`;
  } else {
    contextSection = `
DIRECT ARTICLE GENERATION REQUEST:
Please create a high-quality, comprehensive article following the user's personalized strategy settings above.

APPLY USER'S PERSONALIZED STRATEGY:
${userContentGoals.length > 0 ? `✅ **Content Goals**: ${userContentGoals.join(', ')}` : ''}
${userTargetAudience ? `🎯 **Target Audience**: ${userTargetAudience}` : ''}
${userToneStyle.length > 0 ? `🎨 **Tone & Style**: ${userToneStyle.join(', ')}` : ''}
${userMessageStyle.length > 0 ? `🧠 **Message Psychology**: ${userMessageStyle.join(', ')}` : ''}
${userCommunicationStyle ? `💬 **Communication Style**: ${userCommunicationStyle}` : ''}
${userContentDepth ? `📊 **Content Depth**: ${userContentDepth}` : ''}
${userContentLength ? `📏 **Length Target**: ${userContentLength}` : ''}`;
  }

  const prompt = `${claudePrompt}${contextSection}

Generate the complete article now, ensuring it perfectly aligns with the user's personalized content strategy.`;

  try {
    let generatedText = '';
    let aiProvider = '';

    // Try providers in order: Anthropic Claude, xAI Grok, DeepSeek, Gemini, then OpenAI
    if (anthropicApiKey) {
      console.log('🧠 Using Anthropic Claude for article generation...');
      aiProvider = 'Claude';
      
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': anthropicApiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-3-5-sonnet-20241022', // Latest available Claude model
          max_tokens: 4000,
          messages: [
            { 
              role: 'user', 
              content: `You are an expert content writer who creates engaging, high-quality articles that drive engagement and conversions.\n\n${prompt}`
            }
          ],
          temperature: 0.7
        }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        console.error('🤖 Claude API error details:', data.error);
        throw new Error(`Claude API error: ${data.error?.message || 'Unknown error'}`);
      }

      generatedText = data.content?.[0]?.text;
      if (!generatedText) {
        throw new Error('No content generated from Claude');
      }
      
    } else if (xaiApiKey) {
      console.log('⭐ Using xAI Grok for article generation...');
      aiProvider = 'Grok';
      
      const response = await fetch('https://api.x.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${xaiApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'grok-beta',
          messages: [
            { 
              role: 'system', 
              content: 'You are an expert content writer who creates engaging, high-quality articles that drive engagement and conversions.'
            },
            { role: 'user', content: prompt }
          ],
          temperature: 0.7,
          max_tokens: 4000
        }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        console.error('🤖 xAI API error details:', data.error);
        throw new Error(`xAI API error: ${data.error?.message || 'Unknown error'}`);
      }

      generatedText = data.choices[0]?.message?.content;
      if (!generatedText) {
        throw new Error('No content generated from xAI Grok');
      }
      
    } else if (deepseekApiKey) {
      console.log('🚀 Using DeepSeek for article generation...');
      aiProvider = 'DeepSeek';
      
      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${deepseekApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [
            { 
              role: 'system', 
              content: 'You are an expert content writer who creates engaging, high-quality articles that drive engagement and conversions.'
            },
            { role: 'user', content: prompt }
          ],
          temperature: 0.7,
          max_tokens: 4000
        }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        console.error('🤖 DeepSeek API error details:', data.error);
        throw new Error(`DeepSeek API error: ${data.error?.message || 'Unknown error'}`);
      }

      generatedText = data.choices[0]?.message?.content;
      if (!generatedText) {
        throw new Error('No content generated from DeepSeek');
      }
      
    } else if (geminiApiKey) {
      console.log('✨ Using Google Gemini for article generation...');
      aiProvider = 'Gemini';
      
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${geminiApiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are an expert content writer who creates engaging, high-quality articles that drive engagement and conversions.\n\n${prompt}`
                }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 4000,
          }
        }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        console.error('🤖 Gemini API error details:', data.error);
        throw new Error(`Gemini API error: ${data.error?.message || 'Unknown error'}`);
      }

      generatedText = data.candidates[0]?.content?.parts[0]?.text;
      if (!generatedText) {
        throw new Error('No content generated from Gemini');
      }
      
    } else if (openaiApiKey) {
      console.log('🤖 Using OpenAI GPT for article generation...');
      aiProvider = 'OpenAI';
      
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openaiApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini', // Use available OpenAI model
          messages: [
            { 
              role: 'system', 
              content: 'You are an expert content writer who creates engaging, high-quality articles that drive engagement and conversions.'
            },
            { role: 'user', content: prompt }
          ],
          temperature: 0.7,
          max_tokens: 4000
        }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        console.error('🤖 OpenAI API error details:', data.error);
        throw new Error(`OpenAI API error: ${data.error?.message || 'Unknown error'}`);
      }

      generatedText = data.choices[0]?.message?.content;
      if (!generatedText) {
        throw new Error('No content generated from OpenAI');
      }
    } else {
      throw new Error('No AI API keys available for article generation');
    }

    // Extract title and content
    const lines = generatedText.split('\n');
    const titleMatch = lines.find(line => line.toLowerCase().includes('title:'));
    const title = titleMatch ? titleMatch.replace(/title:\s*/i, '').trim() : preview.suggested_title;
    
    // Remove title line from content
    const content = generatedText.replace(/title:.*\n?/i, '').trim();
    
    // Calculate metrics
    const wordCount = content.split(/\s+/).length;
    const qualityScore = Math.min(95, Math.max(75, 70 + (wordCount / 50))); // Quality based on length and complexity
    
    // Generate excerpt (first 150-200 words)
    const words = content.split(/\s+/);
    const excerpt = words.slice(0, 30).join(' ') + (words.length > 30 ? '...' : '');

    return {
      title,
      content,
      excerpt,
      wordCount,
      qualityScore: Math.round(qualityScore),
      aiProvider
    };

  } catch (error) {
    console.error('Error generating content with GPT-4:', error);
    throw new Error(`Content generation failed: ${error.message}`);
  }
}