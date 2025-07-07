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
    
    // Enhanced prompt for much better accuracy
    const enhancedPrompt = `You are an intelligent content assistant and expert business analyst. Given a business website URL and its content, perform an in-depth semantic and industry-specific analysis to suggest highly relevant YouTube channels.

## CRITICAL URL FORMAT REQUIREMENT
⚠️ **MANDATORY**: All channel_url fields MUST use the modern @handle format: https://www.youtube.com/@channelhandle
⚠️ **FORBIDDEN**: NEVER use /c/, /user/, or /channel/ URL formats as they break frequently
⚠️ **EXAMPLES**: 
   ✅ CORRECT: https://www.youtube.com/@skillsnt
   ❌ WRONG: https://www.youtube.com/c/SkillsNTalents
   ❌ WRONG: https://www.youtube.com/user/SkillsNTalents
   ❌ WRONG: https://www.youtube.com/channel/UC...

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
` : ''}

## Core Mission
Suggest **exactly 10 active and highly relevant YouTube channels (in English)** that:

✅ **Niche-Specific Focus**: Regularly publish videos directly related to the specific business domain detected from the website (e.g., if the business is about a swimming app, channels must focus on swimming techniques, training, equipment reviews, or competitive swimming — NOT general fitness).

✅ **Proven Engagement**: Demonstrate significant engagement (high views, likes, comments) **within the detected niche**, proving an active and interested audience.

✅ **Authority & Quality**: Could serve as authoritative, high-quality sources for creating blog articles, social media posts, or educational content aligned with the business.

✅ **Consistent Track Record**: Have an established history of consistent, quality content creation with proven track records.

✅ **Active & Authentic**: Only recommend channels with active and recent uploads (no dormant channels) and authentic engagement (avoiding suspicious metrics like sudden subscriber spikes with low interaction).

## Website Analysis Framework

### Step 1: Deep Business Analysis
1. **Primary Business Focus** - What EXACTLY does this business do?
2. **Specific Market Niche** - What sub-category within the industry?
3. **Target Audience** - Who are their specific customers?
4. **Unique Value Proposition** - What makes them different?
5. **Content Topics** - What subjects would their audience care about?

### Step 2: Precise Keyword Extraction
Extract SPECIFIC keywords, not generic ones:
- ❌ Generic: "fitness, health, exercise"
- ✅ Specific: "swimming technique, stroke improvement, pool training, competitive swimming"

### Step 3: Channel Discovery Strategy
Find channels using these EXACT matching criteria:

**Relevance Scoring (Most Important)**
- **Direct Topic Match** (90-100%): Channels covering the exact same subject matter
- **Adjacent Topic Match** (70-89%): Channels covering closely related topics
- **Industry Match** (50-69%): Channels in same industry but different focus
- **Reject Generic Matches** (<50%): Don't suggest broad industry channels

## Final Selection Criteria

Select EXACTLY 10 channels that meet ALL requirements:
1. **Directly related to the specific niche** identified from the website
2. **Proven Authority** and authentic engagement within the detected niche
3. **High Content Quality** with educational value and established track record
4. **Consistent Publishing** schedule with recent activity
5. **Active Engagement** from relevant audience
6. **English Language** content only
7. **Established Track Record** with proven content creation history

## Required JSON Response Format

Return exactly 10 channels as a JSON array with these fields:

CRITICAL: For channel_url, use ONLY the modern @handle format: https://www.youtube.com/@channelhandle
Do NOT use /c/, /user/, or /channel/ formats as they often break.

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
      "channel_url": "https://www.youtube.com/@channelhandle (MODERN FORMAT ONLY)",
      "channelId": "YouTube channel ID",
      "subscriber_count": "Approximate subscribers (e.g., '2.5M', '450K', '75K')",
      "total_videos": "Approximate total videos published",
      "upload_frequency": "Typical upload frequency (e.g., 'Daily', '3x per week', 'Weekly')",
      "channel_age": "How long channel has existed (e.g., '8 years', '3 years')",
      "average_views": "Typical view count per video (e.g., '100K-500K', '50K-200K')",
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

## Quality Control Examples

### ✅ GOOD Example (Swimming App):
- **MySwimPro**: ✅ 98% relevant - Professional swimming coaching content
- **Swim Smooth**: ✅ 95% relevant - Swimming technique tutorials  
- **Swimming Science**: ✅ 94% relevant - Evidence-based swimming training

### ❌ BAD Example (Swimming App):
- **Athlean-X**: ❌ 30% relevant - General fitness, minimal swimming focus
- **FitnessBlender**: ❌ 25% relevant - Broad fitness content

## FINAL REMINDER - URL FORMAT
🚨 **CRITICAL**: Every channel_url must be https://www.youtube.com/@channelhandle format
🚨 **NO EXCEPTIONS**: Never use /c/, /user/, or /channel/ formats

Focus on finding channels that are EXACTLY relevant to this specific business niche, not generic industry channels.

IMPORTANT: Return ONLY valid JSON. No additional text or formatting.`;

    // Make AI call with enhanced prompt
    console.log('🤖 Calling AI service with enhanced prompt...');
    const aiResponse = await callAIService(enhancedPrompt, aiProvider, selectedApiKey, aiModel);
    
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