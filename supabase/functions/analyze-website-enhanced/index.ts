import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
const anthropicApiKey = Deno.env.get('ANTHROPIC_API_KEY');

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { url, userId, userContext, enhancedMode } = await req.json();
    
    console.log('🚀 Enhanced website analysis started for:', url);
    console.log('👤 User context:', userContext);
    console.log('🔧 Enhanced mode:', enhancedMode);
    
    if (!url) {
      throw new Error('Website URL is required');
    }

    // Initialize Supabase client
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // Get owner configuration for AI settings
    let aiModel = 'gpt-4.1-2025-04-14'; // Default model
    let selectedApiKey = openaiApiKey;
    let aiProvider = 'openai';
    
    if (userId) {
      const { data: ownerConfig } = await supabase
        .from('owner_config')
        .select('global_settings')
        .eq('owner_user_id', userId)
        .single();
        
      if (ownerConfig?.global_settings) {
        const globalSettings = ownerConfig.global_settings as any;
        const channelPromptConfig = globalSettings.youtube_channel_suggestion_prompt;
        
        if (channelPromptConfig?.ai_model) {
          aiModel = channelPromptConfig.ai_model;
          console.log('🤖 Using configured AI model:', aiModel);
        }
      }
    }
    
    // Determine AI provider based on model
    if (aiModel.includes('claude')) {
      aiProvider = 'anthropic';
      selectedApiKey = anthropicApiKey;
    } else {
      aiProvider = 'openai';
      selectedApiKey = openaiApiKey;
    }

    if (!selectedApiKey) {
      throw new Error(`${aiProvider.toUpperCase()} API key not configured`);
    }

    // Scrape website content first
    console.log('🌐 Scraping website content...');
    const websiteContent = await scrapeWebsite(url);
    
    // Get prompt from Prompt Center (owner_config)
    console.log('📋 Loading prompt from Prompt Center...');
    let promptContent = '';
    let customModel = aiModel; // Use configured model as fallback
    
    if (userId) {
      try {
        const { data: ownerConfig } = await supabase
          .from('owner_config')
          .select('global_settings')
          .eq('owner_user_id', userId)
          .maybeSingle();
          
        if (ownerConfig?.global_settings) {
          const globalSettings = ownerConfig.global_settings as any;
          const youtubePromptConfig = globalSettings.youtube_channel_suggestion_prompt;
          
          if (youtubePromptConfig?.content) {
            promptContent = youtubePromptConfig.content;
            console.log('✅ Using custom prompt from Prompt Center');
            
            // Use the AI model specified in the prompt config
            if (youtubePromptConfig.ai_model) {
              customModel = youtubePromptConfig.ai_model;
              console.log('🤖 Using custom AI model from prompt config:', customModel);
            }
          }
        }
      } catch (error) {
        console.error('❌ Error loading custom prompt:', error);
      }
    }
    
    // Fallback to default prompt if no custom prompt found
    if (!promptContent) {
      console.log('📋 Using fallback default prompt');
      promptContent = `You are an intelligent content assistant and expert business analyst. Given a business website URL and its content, perform an in-depth semantic and industry-specific analysis to suggest highly relevant YouTube channels.

## CRITICAL URL FORMAT REQUIREMENT
⚠️ **MANDATORY**: All channel_url fields MUST use the modern @handle format: https://www.youtube.com/@channelhandle
⚠️ **FORBIDDEN**: NEVER use /c/, /user/, or /channel/ URL formats as they break frequently
⚠️ **EXAMPLES**: 
   ✅ CORRECT: https://www.youtube.com/@skillsnt
   ❌ WRONG: https://www.youtube.com/c/SkillsNTalents
   ❌ WRONG: https://www.youtube.com/user/SkillsNTalents
   ❌ WRONG: https://www.youtube.com/channel/UC...

## STRICT QUALITY REQUIREMENTS - CHANNELS MUST MEET ALL CRITERIA:
⚠️ **MINIMUM SUBSCRIBER COUNT**: 10,000+ subscribers (NO EXCEPTIONS)
⚠️ **MINIMUM VIDEO COUNT**: 50+ published videos (must have substantial content)
⚠️ **RECENT ACTIVITY**: Must have uploaded within the last 30 days
⚠️ **AUTHORITY SCORE**: Minimum 75/100 (established channels only)
⚠️ **CONTENT QUALITY**: Must be "High" or "Very High" quality
⚠️ **ENGAGEMENT**: Must have active community and regular comments
⚠️ **LANGUAGE**: English-speaking channels only

## Core Mission
Suggest **exactly 10 ESTABLISHED, ACTIVE, and highly relevant YouTube channels** that meet ALL quality requirements above and are directly related to the specific business niche.

## Required JSON Response Format
Return exactly 10 channels as a JSON array with these fields:

{
  "success": true,
  "analysis": {
    "business_focus": "Exact business focus detected",
    "market_niche": "Specific niche within industry",
    "target_audience": "Target customer description",
    "content_topics": ["list", "of", "relevant", "topics"]
  },
  "channels": [
    {
      "channel_name": "Exact YouTube channel name",
      "channel_url": "https://www.youtube.com/@channelhandle",
      "channelId": "YouTube channel ID",
      "subscriber_count": "Approximate subscribers",
      "total_videos": "Approximate total videos published",
      "upload_frequency": "Typical upload frequency",
      "channel_age": "How long channel has existed",
      "average_views": "Typical view count per video",
      "content_focus": "Concise description of main themes covered",
      "reason_for_suggestion": "2-3 sentences justifying perfect match for business niche",
      "engagement_quality": "Assessment of audience interaction",
      "top_keywords": ["5-7", "keywords", "from", "video", "titles"],
      "authority_score": 85,
      "relevance_score": 95,
      "content_quality": "Very High",
      "last_upload": "Within 1 week",
      "trending_topics": ["current", "trending", "topics"],
      "audience_overlap": "85%"
    }
  ]
}

IMPORTANT: Return ONLY valid JSON. No additional text or formatting.`;
    }
    
    // Build the final prompt with context
    const finalPrompt = `${promptContent}

## Website Content Analysis
URL: ${url}
Content: ${websiteContent.slice(0, 3000)}...

${userContext ? `
## User Business Context
Industry: ${userContext.industry}
Content Preferences: ${userContext.content_preferences}
Target Audience: ${userContext.target_audience}
Business Type: ${userContext.business_type}
Content Style: ${userContext.content_style}
` : ''}`;

    // Make AI call with custom or fallback prompt
    console.log('🤖 Calling AI service with prompt from Prompt Center...');
    const aiResponse = await callAIService(finalPrompt, aiProvider, selectedApiKey, customModel);
    
    console.log('✅ Enhanced analysis complete');
    
    return new Response(
      JSON.stringify(aiResponse),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    
  } catch (error) {
    console.error('❌ Error in analyze-website-enhanced:', error);
    return new Response(
      JSON.stringify({ 
        success: false,
        error: error.message,
        channels: []
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});

async function scrapeWebsite(url: string): Promise<string> {
  try {
    console.log('📡 Fetching website content from:', url);
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const html = await response.text();
    
    // Extract meaningful content from HTML
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : '';
    
    const descriptionMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["'][^>]*>/i);
    const description = descriptionMatch ? descriptionMatch[1].trim() : '';
    
    // Extract text content (remove HTML tags)
    const textContent = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    
    const content = `Title: ${title}\nDescription: ${description}\nContent: ${textContent.slice(0, 2000)}`;
    
    console.log('✅ Website content extracted successfully');
    return content;
    
  } catch (error) {
    console.error('❌ Website scraping failed:', error);
    return `Unable to scrape website content from ${url}. Error: ${error.message}`;
  }
}

async function callAIService(prompt: string, provider: string, apiKey: string, model: string) {
  try {
    console.log(`🤖 Calling ${provider} with model ${model}`);
    
    if (provider === 'openai') {
      return await callOpenAI(prompt, apiKey, model);
    } else if (provider === 'anthropic') {
      return await callAnthropic(prompt, apiKey, model);
    } else {
      throw new Error(`Unsupported AI provider: ${provider}`);
    }
  } catch (error) {
    console.error('❌ AI service call failed:', error);
    throw new Error(`AI analysis failed: ${error.message}`);
  }
}

async function callOpenAI(prompt: string, apiKey: string, model: string) {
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
          content: 'You are an expert business analyst and YouTube content strategist. Always return valid JSON responses.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenAI API error: ${error}`);
  }

  const data = await response.json();
  const content = data.choices[0].message.content;
  
  try {
    return JSON.parse(content);
  } catch (parseError) {
    console.error('Failed to parse OpenAI response as JSON:', content);
    throw new Error('AI returned invalid JSON response');
  }
}

async function callAnthropic(prompt: string, apiKey: string, model: string) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: model,
      max_tokens: 4000,
      temperature: 0.3,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ]
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Anthropic API error: ${error}`);
  }

  const data = await response.json();
  const content = data.content[0].text;
  
  try {
    return JSON.parse(content);
  } catch (parseError) {
    console.error('Failed to parse Anthropic response as JSON:', content);
    throw new Error('AI returned invalid JSON response');
  }
}