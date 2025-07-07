import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://cdn.skypack.dev/@supabase/supabase-js@2.49.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  console.log('🚀 Edge function called - analyze-website-enhanced');
  console.log('🔧 Request method:', req.method);

  try {
    console.log('📋 Received request body');
    const requestBody = await req.json();
    console.log('📋 Request body keys:', Object.keys(requestBody));
    
    const { url, userId, userContext, enhancedMode } = requestBody;
    
    if (!url) {
      console.error('❌ No URL provided in request');
      return new Response(
        JSON.stringify({ error: 'Website URL is required', success: false }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('🚀 Starting enhanced YouTube channel analysis for:', url);
    console.log('🎯 Enhanced mode:', enhancedMode);
    console.log('👤 User ID:', userId);

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseKey) {
      console.error('❌ Missing Supabase environment variables');
      return new Response(
        JSON.stringify({ 
          error: 'Supabase configuration missing',
          success: false 
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    console.log('🔧 Initializing Supabase client');
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get API keys
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    const anthropicApiKey = Deno.env.get('ANTHROPIC_API_KEY');
    
    if (!openaiApiKey && !anthropicApiKey) {
      return new Response(
        JSON.stringify({ 
          error: 'No AI API key configured. Please configure OpenAI or Anthropic API key.',
          success: false 
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Enhanced prompt for much better accuracy
    const enhancedPrompt = `You are an intelligent content assistant and expert business analyst. Given a business website URL, perform an in-depth semantic and industry-specific analysis of the website's topic, products/services, and unique niche.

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

Return ONLY a valid JSON array with exactly 10 channels:

[
  {
    "name": "Exact YouTube channel name",
    "channelId": "24-character YouTube channel ID starting with UC",
    "description": "Concise description of main content themes",
    "category": "Specific content category",
    "relevanceScore": 95,
    "reason": "2-3 sentences justifying perfect match for business niche",
    "subscriber_count": "2.5M",
    "total_videos": "1,200",
    "upload_frequency": "3x per week",
    "average_views": "100K-500K",
    "engagement_quality": "Excellent - High engagement with active community",
    "authority_score": 92,
    "content_quality": "Very High",
    "last_upload": "2 days ago"
  }
]

## Quality Control Examples

### ✅ GOOD Example (Swimming App):
- **MySwimPro**: ✅ 98% relevant - Professional swimming coaching content
- **Swim Smooth**: ✅ 95% relevant - Swimming technique tutorials
- **Swimming Science**: ✅ 94% relevant - Evidence-based swimming training

### ❌ BAD Example (Swimming App):
- **Athlean-X**: ❌ 30% relevant - General fitness, minimal swimming focus
- **FitnessBlender**: ❌ 25% relevant - Broad fitness content

Focus on finding channels that are EXACTLY relevant to this specific business niche, not generic industry channels.`;

    // Scrape and analyze the website
    let websiteContent = '';
    try {
      console.log('🌐 Scraping website:', url);
      const scrapeResponse = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; AuthorityRank-Bot/1.0)'
        }
      });
      const html = await scrapeResponse.text();
      
      // Extract comprehensive website data
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      const metaDescMatch = html.match(/<meta[^>]*name="description"[^>]*content="([^"]*)"[^>]*>/i);
      const h1Matches = html.match(/<h1[^>]*>([^<]+)<\/h1>/gi) || [];
      const h2Matches = html.match(/<h2[^>]*>([^<]+)<\/h2>/gi) || [];
      
      websiteContent = `
Website URL: ${url}
Title: ${titleMatch ? titleMatch[1].trim() : 'N/A'}
Meta Description: ${metaDescMatch ? metaDescMatch[1].trim() : 'N/A'}
Main Headings: ${h1Matches.map(h => h.replace(/<[^>]*>/g, '').trim()).join(', ') || 'N/A'}
Secondary Headings: ${h2Matches.slice(0, 5).map(h => h.replace(/<[^>]*>/g, '').trim()).join(', ') || 'N/A'}

User Context:
Industry: ${userContext?.industry || 'N/A'}
Business Type: ${userContext?.business_type || 'N/A'}
Target Audience: ${userContext?.target_audience || 'N/A'}
Content Style: ${userContext?.content_style || 'N/A'}
Content Preferences: ${userContext?.content_preferences || 'N/A'}
`.trim();
      
    } catch (error) {
      console.log('⚠️ Website scraping failed, using URL only');
      websiteContent = `Website URL: ${url}`;
    }

    // Combine the enhanced prompt with website analysis
    const fullPrompt = `${enhancedPrompt}

## Website Analysis Data:
${websiteContent}

Please analyze this website and provide exactly 10 high-quality YouTube channels that meet ALL the quality requirements specified above. Return ONLY a JSON array of channels with the exact structure specified in the prompt.`;

    let channels = [];
    
    try {
      // Use OpenAI by default, fallback to Anthropic
      console.log('🤖 Starting AI analysis with enhanced niche-specific prompting');
      console.log('🤖 Prompt length:', fullPrompt.length);
      
      if (openaiApiKey) {
        console.log('🤖 Using OpenAI GPT-4.1');
        
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${openaiApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'gpt-4.1-2025-04-14',
            messages: [
              {
                role: 'system',
                content: 'You are a YouTube channel research expert specializing in niche-specific content discovery. Return ONLY valid JSON array format as specified in the prompt.'
              },
              {
                role: 'user',
                content: fullPrompt
              }
            ],
            temperature: 0.3,
            max_tokens: 4000
          }),
        });

        console.log('🤖 OpenAI response status:', response.status);
        const data = await response.json();
        
        if (data.error) {
          console.error('🤖 OpenAI API error details:', data.error);
          throw new Error(`OpenAI API error: ${data.error.message}`);
        }
        
        const aiResponse = data.choices[0].message.content;
        console.log('🤖 AI response length:', aiResponse.length);
        console.log('🤖 AI response preview:', aiResponse.substring(0, 200) + '...');
        
        try {
          // Extract JSON from response (in case there's extra text)
          const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
          if (jsonMatch) {
            console.log('🤖 Found JSON match in response');
            channels = JSON.parse(jsonMatch[0]);
          } else {
            console.log('🤖 No JSON match, parsing full response');
            channels = JSON.parse(aiResponse);
          }
          console.log('🤖 Successfully parsed', channels.length, 'channels');
        } catch (parseError) {
          console.error('❌ Failed to parse OpenAI response:', parseError);
          console.log('🤖 Raw AI response for debugging:', aiResponse);
          throw new Error('Failed to parse AI recommendations: ' + parseError.message);
        }
        
      } else if (anthropicApiKey) {
        console.log('🤖 Using Anthropic Claude');
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${anthropicApiKey}`,
            'Content-Type': 'application/json',
            'anthropic-version': '2023-06-01'
          },
          body: JSON.stringify({
            model: 'claude-3-5-sonnet-20241022',
            max_tokens: 4000,
            messages: [
              {
                role: 'user',
                content: fullPrompt
              }
            ]
          }),
        });

        const data = await response.json();
        if (data.error) {
          throw new Error(`Anthropic API error: ${data.error.message}`);
        }
        
        const aiResponse = data.content[0].text;
        
        try {
          // Extract JSON from response (in case there's extra text)
          const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
          if (jsonMatch) {
            channels = JSON.parse(jsonMatch[0]);
          } else {
            channels = JSON.parse(aiResponse);
          }
        } catch (parseError) {
          console.error('❌ Failed to parse Claude response:', parseError);
          console.log('Raw AI response:', aiResponse);
          throw new Error('Failed to parse AI recommendations');
        }
      }

    } catch (aiError) {
      console.error('❌ AI recommendation failed:', aiError);
      console.error('❌ AI Error details:', aiError.message);
      console.error('❌ AI Error stack:', aiError.stack);
      
      // Return detailed error instead of fallback
      return new Response(
        JSON.stringify({ 
          error: `AI analysis failed: ${aiError.message}. Please check your AI API keys and try again.`,
          success: false,
          debug: {
            promptLength: fullPrompt.length,
            hasOpenAI: !!openaiApiKey,
            hasAnthropic: !!anthropicApiKey,
            errorType: aiError.constructor.name
          }
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Ensure we have channels
    if (!Array.isArray(channels) || channels.length === 0) {
      throw new Error('No channels found in AI response');
    }

    console.log(`✅ Found ${channels.length} AI-recommended niche-specific channels`);

    return new Response(
      JSON.stringify({
        success: true,
        channels: channels,
        analysis: {
          website_url: url,
          channels_found: channels.length,
          analysis_type: 'enhanced-niche-specific',
          ai_provider: openaiApiKey ? 'OpenAI GPT-4.1' : 'Claude'
        }
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('❌ Top-level error in enhanced analysis:', error);
    console.error('❌ Error name:', error.name);
    console.error('❌ Error message:', error.message);
    console.error('❌ Error stack:', error.stack);
    
    return new Response(
      JSON.stringify({ 
        error: `Analysis failed: ${error.message}`,
        success: false,
        errorType: error.name || 'UnknownError'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});