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
    
    console.log('🎯 Analyzing:', { url, userId, enhancedMode });
    
    if (!url) {
      console.error('❌ No URL provided in request');
      return new Response(
        JSON.stringify({ error: 'Website URL is required', success: false }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!userId) {
      console.error('❌ No user ID provided in request');
      return new Response(
        JSON.stringify({ error: 'User ID is required', success: false }),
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

    // Get user's personal API keys from /integrations/ai-tools
    console.log('🔑 Fetching user API keys from user_api_keys table for user:', userId);
    const { data: userApiKeys, error: apiKeysError } = await supabase
      .from('user_api_keys')
      .select('api_provider, api_key, is_active')
      .eq('user_id', userId)
      .eq('is_active', true);

    if (apiKeysError) {
      console.error('❌ Failed to fetch user API keys:', apiKeysError);
      return new Response(
        JSON.stringify({ 
          error: 'Failed to fetch API keys configuration',
          success: false 
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('🔑 Raw API keys from database:', userApiKeys);
    console.log('🔑 Found user API keys:', userApiKeys?.map(k => k.api_provider));

    // Extract OpenAI and Anthropic keys
    const openaiApiKey = userApiKeys?.find(key => 
      key.api_provider.toLowerCase().includes('openai')
    )?.api_key;
    
    const anthropicApiKey = userApiKeys?.find(key => 
      key.api_provider.toLowerCase().includes('anthropic') || 
      key.api_provider.toLowerCase().includes('claude')
    )?.api_key;
    
    console.log('🔑 OpenAI key found:', !!openaiApiKey);
    console.log('🔑 Anthropic key found:', !!anthropicApiKey);
    console.log('🔑 Anthropic key length:', anthropicApiKey?.length);
    console.log('🔑 API key providers in detail:', userApiKeys?.map(k => ({ 
      provider: k.api_provider, 
      hasKey: !!k.api_key,
      keyLength: k.api_key?.length,
      isActive: k.is_active
    })));
    
    if (!openaiApiKey && !anthropicApiKey) {
      console.error('❌ No AI API keys found in user configuration');
      console.error('❌ Available providers:', userApiKeys?.map(k => k.api_provider));
      return new Response(
        JSON.stringify({ 
          error: 'No AI API keys configured. Please add your OpenAI or Anthropic API key in Settings > AI Tools.',
          success: false,
          debug: {
            userId: userId,
            apiKeysCount: userApiKeys?.length || 0,
            providers: userApiKeys?.map(k => k.api_provider) || []
          }
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get the YouTube Channel Suggestion Prompt from /prompt-center
    console.log('📝 Fetching YouTube Channel Suggestion prompt from owner config');
    const { data: ownerConfig, error: ownerError } = await supabase
      .from('owner_config')
      .select('global_settings')
      .eq('owner_user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (ownerError) {
      console.error('❌ Failed to fetch owner config:', ownerError);
      return new Response(
        JSON.stringify({ 
          error: 'Failed to fetch prompt configuration: ' + ownerError.message,
          success: false 
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const globalSettings = ownerConfig?.global_settings || {};
    const youtubeChannelPromptConfig = (globalSettings as any)?.youtube_channel_suggestion_prompt;
    
    console.log('📝 Found global settings:', !!globalSettings);
    console.log('📝 Found YouTube prompt config:', !!youtubeChannelPromptConfig);
    console.log('📝 Prompt has content:', !!youtubeChannelPromptConfig?.content);
    
    if (!youtubeChannelPromptConfig?.content) {
      console.error('❌ No YouTube Channel Suggestion prompt configured');
      return new Response(
        JSON.stringify({ 
          error: 'YouTube Channel Suggestion prompt not configured in Prompt Center. Please configure it first.',
          success: false 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const customPrompt = youtubeChannelPromptConfig.content;
    const configuredModel = youtubeChannelPromptConfig.ai_model || 'gpt-4o-mini';
    
    console.log('📋 Model from config:', configuredModel);
    
    // Map configured models to valid API model names
    let selectedModel = configuredModel;
    
    // Map Claude model names to valid Anthropic API models
    if (configuredModel.includes('claude-sonnet-4') || configuredModel.includes('claude-4-sonnet')) {
      selectedModel = 'claude-3-5-sonnet-20241022'; // Latest available Claude model
      console.log('🔄 Mapping Claude 4 Sonnet to:', selectedModel);
    } else if (configuredModel.includes('claude-opus-4') || configuredModel.includes('claude-4-opus')) {
      selectedModel = 'claude-3-opus-20240229';
      console.log('🔄 Mapping Claude 4 Opus to:', selectedModel);
    } else if (configuredModel.includes('claude-haiku') || configuredModel.includes('haiku')) {
      selectedModel = 'claude-3-5-haiku-20241022';
      console.log('🔄 Mapping Claude Haiku to:', selectedModel);
    }
    
    console.log('✅ Final model selected:', selectedModel);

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

    // Combine the custom prompt with website analysis
    const fullPrompt = `${customPrompt}

## Website Analysis Data:
${websiteContent}

Please analyze this website and provide exactly 10 high-quality YouTube channels that meet ALL the quality requirements specified above. Return ONLY a JSON array of channels with the exact structure specified in the prompt.`;

    let channels = [];
    
    try {
      console.log('🤖 Starting AI analysis with enhanced niche-specific prompting');
      console.log('🤖 Prompt length:', fullPrompt.length);
      console.log('🤖 Selected model:', selectedModel);
      
      // Check if it's a Claude model
      if (selectedModel.includes('claude') || selectedModel.includes('sonnet') || selectedModel.includes('haiku') || selectedModel.includes('opus')) {
        if (!anthropicApiKey) {
          console.error('❌ Claude model selected but no Anthropic API key found');
          throw new Error('Claude model selected but Anthropic API key not configured. Please add your Anthropic API key or switch to an OpenAI model.');
        }
        
        console.log('🤖 Using Anthropic Claude:', selectedModel);
        
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${anthropicApiKey}`,
            'Content-Type': 'application/json',
            'anthropic-version': '2023-06-01'
          },
          body: JSON.stringify({
            model: selectedModel,
            max_tokens: 4000,
            messages: [
              {
                role: 'user',
                content: fullPrompt
              }
            ]
          }),
        });

        console.log('🤖 Claude response status:', response.status);
        const data = await response.json();
        
        if (data.error) {
          console.error('🤖 Claude API error details:', data.error);
          throw new Error(`Anthropic API error: ${data.error.message}`);
        }
        
        const aiResponse = data.content[0].text;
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
          console.error('❌ Failed to parse Claude response:', parseError);
          console.log('🤖 Raw AI response for debugging:', aiResponse);
          throw new Error('Failed to parse AI recommendations: ' + parseError.message);
        }
        
      } else if (openaiApiKey) {
        console.log('🤖 Using OpenAI as fallback');
        
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${openaiApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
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
      } else {
        throw new Error('No compatible API key found for the selected model');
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
          ai_provider: selectedModel.includes('claude') ? 'Claude' : 'OpenAI'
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
    
    // Return more detailed error information
    return new Response(
      JSON.stringify({ 
        error: `Analysis failed: ${error.message}`,
        success: false,
        errorType: error.name || 'UnknownError',
        timestamp: new Date().toISOString(),
        functionVersion: 'v2.1'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});