import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

// AI Model Fallback Configuration
const MODEL_FALLBACKS = {
  anthropic: [
    { model: "claude-3-5-sonnet-20241022", name: "Claude 3.5 Sonnet", tier: "primary" },
    { model: "claude-3-haiku-20240307", name: "Claude 3 Haiku", tier: "secondary" },
    { model: "claude-3-sonnet-20240229", name: "Claude 3 Sonnet", tier: "emergency" }
  ],
  openai: [
    { model: "gpt-4.1-2025-04-14", name: "GPT-4.1", tier: "primary" },
    { model: "gpt-4o", name: "GPT-4o", tier: "secondary" },
    { model: "gpt-4o-mini", name: "GPT-4o Mini", tier: "emergency" }
  ]
};

// Error types that should trigger fallback
const FALLBACK_ERROR_TYPES = [
  'model_not_found',
  'invalid_model',
  'model_overloaded',
  'rate_limit_exceeded',
  'insufficient_quota',
  'service_unavailable',
  'timeout'
];

interface ModelAttempt {
  provider: string;
  model: string;
  modelName: string;
  tier: string;
  success: boolean;
  error?: string;
  responseTime?: number;
  timestamp: string;
}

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
  test_mode?: boolean;
  preview?: any;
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
    
    // Handle test mode first
    if (requestBody.test_mode) {
      console.log('🧪 Running in test mode - checking API key access only');
      
      const testResult = await testApiKeyAccess(supabaseClient, requestBody.user_id);
      
      return new Response(
        JSON.stringify({
          test_mode: true,
          success: true,
          message: 'API key access test completed',
          ...testResult
        }),
        { 
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }
    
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
  // Try user's personal API keys first, then fall back to Supabase secrets
  console.log('🔑 Starting API key fetch - trying user keys first, then backup secrets...');
  
  const { data: userApiKeys, error: apiKeysError } = await supabaseClient
    .from('user_api_keys')
    .select('api_provider, api_key, is_active, user_id')
    .eq('user_id', userId)
    .eq('is_active', true);

  console.log('🔍 User API keys query result:', {
    data: userApiKeys,
    error: apiKeysError,
    dataLength: userApiKeys?.length || 0
  });

  if (apiKeysError) {
    console.warn('⚠️ Warning fetching user API keys:', apiKeysError);
  }

  // Extract user's personal API keys
  let openaiApiKey = userApiKeys?.find(key => {
    const provider = key.api_provider.toLowerCase();
    return provider === 'openai' || provider.includes('openai');
  })?.api_key;

  let anthropicApiKey = userApiKeys?.find(key => {
    const provider = key.api_provider.toLowerCase();
    const matchClaude = provider === 'claude' || provider.includes('claude');
    const matchAnthropic = provider === 'anthropic' || provider.includes('anthropic');
    return matchClaude || matchAnthropic;
  })?.api_key;

  console.log('🔑 User\'s personal API keys found:');
  console.log('  - OpenAI:', !!openaiApiKey ? '✅ Available' : '❌ Not found');
  console.log('  - Anthropic:', !!anthropicApiKey ? '✅ Available' : '❌ Not found');

  // Fall back to Supabase secrets if no user keys found
  if (!openaiApiKey && !anthropicApiKey) {
    console.log('🔄 No user API keys found, checking Supabase secrets as backup...');
    
    const backupOpenaiKey = Deno.env.get('OPENAI_API_KEY');
    const backupAnthropicKey = Deno.env.get('ANTHROPIC_API_KEY');
    
    if (backupOpenaiKey) {
      openaiApiKey = backupOpenaiKey;
      console.log('🔑 Using backup OpenAI key from Supabase secrets');
    }
    
    if (backupAnthropicKey) {
      anthropicApiKey = backupAnthropicKey;
      console.log('🔑 Using backup Anthropic key from Supabase secrets');
    }
  } else {
    console.log('✅ Using user\'s personal API keys from /integrations/ai-tools');
  }

  console.log('🔑 Final API keys status:');
  console.log('  - OpenAI:', !!openaiApiKey ? '✅ Ready' : '❌ Missing');
  console.log('  - Anthropic:', !!anthropicApiKey ? '✅ Ready' : '❌ Missing');

  if (!openaiApiKey && !anthropicApiKey) {
    console.error('❌ No AI API keys found in either location!');
    throw new Error('No AI API keys configured. Please add API keys either in /integrations/ai-tools or configure backup keys in Supabase secrets.');
  }

  const brandVoice = customer.brand_settings?.brand_voice || 'Professional and engaging';
  const targetAudience = customer.audience_aspirations || 'General business audience';
  
  // Fetch custom instructions from user_prompt_overrides
  console.log('🎯 Fetching custom instructions for content generation...');
  const { data: customInstructions, error: customInstructionsError } = await supabaseClient
    .from('user_prompt_overrides')
    .select('custom_prompt_content, updated_at')
    .eq('user_id', userId)
    .eq('customer_id', customer.id)
    .eq('prompt_type', 'content_generation')
    .eq('is_active', true)
    .maybeSingle();

  if (customInstructionsError) {
    console.error('❌ Error fetching custom instructions:', customInstructionsError);
  }

  const userCustomInstructions = customInstructions?.custom_prompt_content || null;
  console.log('🎯 Custom instructions found:', userCustomInstructions ? '✅ Yes' : '❌ No');
  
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

${userCustomInstructions ? `
**CUSTOM USER INSTRUCTIONS (PRIORITY):**
${userCustomInstructions}

**IMPORTANT:** These custom instructions above are the user's specific requirements and must be followed precisely throughout the article generation process. They override default settings and should be applied to the tone, style, content structure, and overall approach.
` : ''}

BRAND IDENTITY:
- **Brand Voice**: ${brandVoice}
- **Company**: ${customer.company || 'Professional services'}
${userVisualDesign.brand_color_1 ? `- **Primary Brand Color**: ${userVisualDesign.brand_color_1}` : ''}
${userVisualDesign.design_style ? `- **Design Style**: ${userVisualDesign.design_style}` : ''}

ARTICLE GENERATION REQUIREMENTS:
1. ${userCustomInstructions ? 'FIRST: Apply the custom user instructions above as the primary guide' : 'Write a complete, ready-to-publish article of 1800-2500 words'}
2. Create an engaging, SEO-optimized title that aligns with user's content goals
3. Include a compelling introduction that hooks the specified target audience
4. Structure with clear headings and subheadings
5. Apply the user's tone and message psychology preferences
6. Add actionable insights matching the user's content depth preference
7. Include a strong conclusion with call-to-action that supports their campaign strategy
8. Write in the specified communication style and brand voice
9. Optimize for the user's target audience and professional level
10. Make it valuable and shareable content that achieves the user's content goals
${userCustomInstructions ? '11. ENSURE all custom instructions are implemented throughout the article' : ''}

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
${userContentLength ? `📏 **Length Target**: ${userContentLength}` : ''}

${userCustomInstructions ? `
🎯 **CUSTOM USER INSTRUCTIONS (HIGHEST PRIORITY):**
${userCustomInstructions}

⚠️ **CRITICAL:** These custom instructions above must be implemented throughout the entire article generation process.
` : ''}

Generate the complete article now, ensuring it perfectly aligns with the user's personalized content strategy${userCustomInstructions ? ' and custom instructions' : ''}.`;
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
${userContentLength ? `📏 **Length Target**: ${userContentLength}` : ''}

${userCustomInstructions ? `
🎯 **CUSTOM USER INSTRUCTIONS (HIGHEST PRIORITY):**
${userCustomInstructions}

⚠️ **CRITICAL:** These custom instructions above must be implemented throughout the entire article generation process.
` : ''}

Generate the complete article now, ensuring it perfectly aligns with the user's personalized content strategy${userCustomInstructions ? ' and custom instructions' : ''}.`;
  }

  const prompt = `${claudePrompt}${contextSection}`;

  // Generate article content with fallback system
  try {
    const result = await generateWithFallback({
      anthropicApiKey,
      openaiApiKey,
      prompt,
      userId
    });

    console.log(`✅ Content generated successfully using ${result.provider} (${result.modelUsed} - ${result.tierUsed})`);
    console.log(`🔄 Total attempts: ${result.attempts.length}`);

    // Log AI service usage for analytics
    try {
      await supabaseClient.from('ai_service_usage').insert({
        user_id: userId,
        service_name: result.provider.toLowerCase(),
        usage_type: 'article_generation',
        content_type: 'article',
        content_id: preview?.id || 'direct_generation',
        metadata: {
          model_used: result.modelUsed,
          tier_used: result.tierUsed,
          attempts: result.attempts.length,
          fallback_triggered: result.attempts.length > 1,
          generation_attempts: result.attempts
        }
      });
    } catch (usageError) {
      console.warn('⚠️ Failed to log AI service usage:', usageError);
    }

    // Extract title and content
    const lines = result.content.split('\n');
    const titleMatch = lines.find(line => line.toLowerCase().includes('title:'));
    const title = titleMatch ? titleMatch.replace(/title:\s*/i, '').trim() : preview.suggested_title;
    
    // Remove title line from content
    const content = result.content.replace(/title:.*\n?/i, '').trim();
    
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
      aiProvider: result.provider
    };

  } catch (error) {
    console.error('❌ Content generation failed with all fallback attempts:', error);
    throw new Error(`Content generation failed: ${error.message}`);
  }
}

async function testApiKeyAccess(supabaseClient: any, userId: string) {
  console.log('🧪 Testing API key access for user:', userId);
  
  // Check user API keys
  const { data: userApiKeys, error: apiKeysError } = await supabaseClient
    .from('user_api_keys')
    .select('api_provider, LEFT(api_key, 10) || \'...\' as key_preview, is_active')
    .eq('user_id', userId)
    .eq('is_active', true);

  console.log('🔍 Test mode - User API keys query result:', {
    data: userApiKeys,
    error: apiKeysError,
    dataLength: userApiKeys?.length || 0
  });

  // Check backup keys (environment variables)
  const backupOpenaiKey = Deno.env.get('OPENAI_API_KEY');
  const backupAnthropicKey = Deno.env.get('ANTHROPIC_API_KEY');

  // Extract user's personal API keys
  let userOpenaiKey = userApiKeys?.find(key => {
    const provider = key.api_provider.toLowerCase();
    return provider === 'openai' || provider.includes('openai');
  });

  let userAnthropicKey = userApiKeys?.find(key => {
    const provider = key.api_provider.toLowerCase();
    const matchClaude = provider === 'claude' || provider.includes('claude');
    const matchAnthropic = provider === 'anthropic' || provider.includes('anthropic');
    return matchClaude || matchAnthropic;
  });

  console.log('🔑 Test results:');
  console.log('  - User OpenAI key:', !!userOpenaiKey ? '✅ Found' : '❌ Not found');
  console.log('  - User Anthropic key:', !!userAnthropicKey ? '✅ Found' : '❌ Not found');
  console.log('  - Backup OpenAI key:', !!backupOpenaiKey ? '✅ Available' : '❌ Not available');
  console.log('  - Backup Anthropic key:', !!backupAnthropicKey ? '✅ Available' : '❌ Not available');

  const providers = [];
  if (userOpenaiKey) providers.push('OpenAI (user)');
  if (userAnthropicKey) providers.push('Anthropic (user)');
  if (backupOpenaiKey && !userOpenaiKey) providers.push('OpenAI (backup)');
  if (backupAnthropicKey && !userAnthropicKey) providers.push('Anthropic (backup)');

  return {
    apiKeysFound: userApiKeys?.length || 0,
    backupKeysAvailable: (!!backupOpenaiKey ? 1 : 0) + (!!backupAnthropicKey ? 1 : 0),
    providersAvailable: providers,
    userKeys: userApiKeys?.map(key => ({
      provider: key.api_provider,
      preview: key.key_preview,
      active: key.is_active
    })) || [],
    hasUsableKeys: providers.length > 0,
    primaryProvider: providers[0] || 'None',
    integration_working: !apiKeysError && providers.length > 0
  };
}

async function generateWithFallback({ anthropicApiKey, openaiApiKey, prompt, userId }: {
  anthropicApiKey?: string;
  openaiApiKey?: string;
  prompt: string;
  userId?: string;
}) {
  const attempts: ModelAttempt[] = [];
  
  // Build ordered list of providers to try
  const providersToTry = [];
  
  if (anthropicApiKey) {
    MODEL_FALLBACKS.anthropic.forEach(modelConfig => {
      providersToTry.push({
        provider: 'anthropic',
        apiKey: anthropicApiKey,
        ...modelConfig
      });
    });
  }
  
  if (openaiApiKey) {
    MODEL_FALLBACKS.openai.forEach(modelConfig => {
      providersToTry.push({
        provider: 'openai',
        apiKey: openaiApiKey,
        ...modelConfig
      });
    });
  }

  if (providersToTry.length === 0) {
    throw new Error('No API keys available for content generation');
  }

  console.log(`🔄 Attempting content generation with ${providersToTry.length} models...`);

  for (let i = 0; i < providersToTry.length; i++) {
    const providerConfig = providersToTry[i];
    const startTime = Date.now();
    
    console.log(`🧪 Attempt ${i + 1}/${providersToTry.length}: ${providerConfig.provider}/${providerConfig.name} (${providerConfig.tier})`);
    
    try {
      let result;
      
      if (providerConfig.provider === 'anthropic') {
        result = await callAnthropicAPI(providerConfig.apiKey, providerConfig.model, prompt);
      } else {
        result = await callOpenAIAPI(providerConfig.apiKey, providerConfig.model, prompt);
      }
      
      const responseTime = Date.now() - startTime;
      
      // Record successful attempt
      attempts.push({
        provider: providerConfig.provider,
        model: providerConfig.model,
        modelName: providerConfig.name,
        tier: providerConfig.tier,
        success: true,
        responseTime,
        timestamp: new Date().toISOString()
      });
      
      console.log(`✅ Success with ${providerConfig.provider}/${providerConfig.name} in ${responseTime}ms`);
      
      return {
        content: result,
        provider: providerConfig.provider,
        modelUsed: providerConfig.model,
        tierUsed: providerConfig.tier,
        attempts
      };
      
    } catch (error) {
      const responseTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      // Record failed attempt
      attempts.push({
        provider: providerConfig.provider,
        model: providerConfig.model,
        modelName: providerConfig.name,
        tier: providerConfig.tier,
        success: false,
        error: errorMessage,
        responseTime,
        timestamp: new Date().toISOString()
      });
      
      console.warn(`❌ ${providerConfig.provider}/${providerConfig.name} failed: ${errorMessage}`);
      
      // Check if this is a fallback-worthy error
      const shouldFallback = FALLBACK_ERROR_TYPES.some(errorType => 
        errorMessage.toLowerCase().includes(errorType.replace('_', ' '))
      ) || i < providersToTry.length - 1; // Always try next if available
      
      if (!shouldFallback && i < providersToTry.length - 1) {
        console.log('🔄 Error might be temporary, trying fallback model...');
      }
      
      // If this was the last provider, throw the error
      if (i === providersToTry.length - 1) {
        throw new Error(`All ${providersToTry.length} models failed. Last error: ${errorMessage}`);
      }
    }
  }
}

async function callAnthropicAPI(apiKey: string, model: string, prompt: string): Promise<string> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: model,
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
    const errorMessage = data.error?.message || `HTTP ${response.status}: ${response.statusText}`;
    console.error('🧠 Anthropic API error:', data.error);
    throw new Error(`Anthropic API error: ${errorMessage}`);
  }

  const generatedText = data.content?.[0]?.text;
  if (!generatedText) {
    throw new Error('No content generated from Anthropic');
  }
  
  return generatedText;
}

async function callOpenAIAPI(apiKey: string, model: string, prompt: string): Promise<string> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: model,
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
    const errorMessage = data.error?.message || `HTTP ${response.status}: ${response.statusText}`;
    console.error('🤖 OpenAI API error:', data.error);
    throw new Error(`OpenAI API error: ${errorMessage}`);
  }

  const generatedText = data.choices?.[0]?.message?.content;
  if (!generatedText) {
    throw new Error('No content generated from OpenAI');
  }
  
  return generatedText;
}