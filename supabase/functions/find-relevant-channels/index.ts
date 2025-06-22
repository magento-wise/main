
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ChannelSuggestion {
  name: string;
  channelId: string;
  description: string;
  category: string;
  relevanceScore: number;
  reason: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { websiteUrl } = await req.json();
    
    if (!websiteUrl) {
      throw new Error('Website URL is required');
    }

    console.log('🔍 Finding relevant YouTube channels for:', websiteUrl);

    // Get OpenAI API key from environment variables
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    
    if (!openaiApiKey) {
      throw new Error('OpenAI API key not configured');
    }

    // First, let's scrape basic info about the website
    let websiteInfo = '';
    try {
      const response = await fetch(websiteUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
      });
      
      if (response.ok) {
        const html = await response.text();
        // Extract title and meta description
        const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
        const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i);
        
        websiteInfo = `
Website: ${websiteUrl}
Title: ${titleMatch ? titleMatch[1] : 'N/A'}
Description: ${descMatch ? descMatch[1] : 'N/A'}
        `.trim();
      }
    } catch (error) {
      console.log('Could not scrape website, using URL only');
      websiteInfo = `Website: ${websiteUrl}`;
    }

    console.log('📄 Website info extracted:', websiteInfo);

    // Enhanced prompt to analyze the actual website content
    const prompt = `
You are an expert at finding REAL, EXISTING YouTube channels for businesses. Analyze the website information below and suggest 6-8 REAL YouTube channels that would be most relevant for content strategy and competitive analysis.

${websiteInfo}

CRITICAL ANALYSIS REQUIREMENTS:
1. READ THE WEBSITE TITLE AND DESCRIPTION CAREFULLY to understand the business
2. ONLY suggest channels that actually exist on YouTube with REAL channel IDs
3. Find channels that are DIRECTLY RELATED to the business industry/niche shown in the website
4. Look for competitors, industry leaders, related brands, or educational channels in the SAME FIELD
5. Do NOT suggest generic business/marketing channels unless the website is specifically about marketing

EXAMPLES OF GOOD MATCHING:
- If it's a running shoe brand → suggest Nike Running, Adidas Running, running coaches, marathon channels
- If it's a cooking website → suggest cooking channels, chef channels, food brands
- If it's a tech company → suggest tech review channels, programming channels, tech news
- If it's a fitness brand → suggest fitness influencers, workout channels, sports brands

For each channel suggestion, provide:
1. Channel name (REAL YouTube channel names only)
2. YouTube channel ID (24-character ID starting with 'UC' - use real IDs you know exist)
3. Brief description of what they do
4. Category/niche
5. Relevance score (1-100) explaining why this channel matches the SPECIFIC business
6. Specific reason why this channel is relevant to THIS PARTICULAR WEBSITE

REAL CHANNEL IDs TO USE (if relevant to the business):
- Nike: UCLpKUj-2_Dz8e_r4-Cjz4cw
- Adidas: UCcxRw_UhQnNQI-H5pALg6Jw
- Fitness Blender: UCiP6wD_tYlYLYh3agzbByWQ
- Runner's World: UCe1_C9vhGi17YoTw2a0eK5w
- Global Cycling Network: UCuTaETsuCOkJ0H_GAztWt0Q

Return ONLY a valid JSON array with this exact structure (no markdown formatting, no code blocks):
[
  {
    "name": "Real Channel Name",
    "channelId": "Real24CharacterChannelID",
    "description": "What the channel does",
    "category": "Category",
    "relevanceScore": 95,
    "reason": "Why this channel is relevant to this specific business"
  }
]

IMPORTANT: Analyze the website content to understand the business type. Do NOT default to generic business channels.
`;

    console.log('🤖 Calling ChatGPT for channel suggestions...');

    const chatResponse = await fetch('https://api.openai.com/v1/chat/completions', {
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
            content: 'You are an expert YouTube channel researcher who analyzes websites to find relevant channels in the same industry. You carefully read website titles and descriptions to understand the business type, then suggest channels that are directly related to that specific industry, not generic business channels. You only suggest REAL, EXISTING YouTube channels with real channel IDs. You respond only with valid JSON arrays, no markdown formatting.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 2000
      })
    });

    if (!chatResponse.ok) {
      const errorData = await chatResponse.text();
      console.error('❌ ChatGPT API error:', errorData);
      throw new Error(`ChatGPT API error: ${chatResponse.status}`);
    }

    const chatData = await chatResponse.json();
    let suggestion = chatData.choices[0]?.message?.content;

    if (!suggestion) {
      throw new Error('No suggestion received from ChatGPT');
    }

    console.log('🎯 ChatGPT suggestion received:', suggestion);

    // Clean up the response - remove markdown code blocks if present
    suggestion = suggestion.trim();
    if (suggestion.startsWith('```json')) {
      suggestion = suggestion.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (suggestion.startsWith('```')) {
      suggestion = suggestion.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }

    // Parse the JSON response
    let channels: ChannelSuggestion[];
    try {
      channels = JSON.parse(suggestion);
      
      if (!Array.isArray(channels)) {
        throw new Error('Response is not an array');
      }

      // Filter out channels with placeholder IDs and validate structure
      channels = channels.filter(channel => {
        const hasValidStructure = channel.name && 
               channel.channelId && 
               channel.description &&
               channel.category &&
               typeof channel.relevanceScore === 'number' &&
               channel.reason;
               
        const hasRealChannelId = channel.channelId !== "REAL_CHANNEL_ID_NEEDED" &&
               channel.channelId.startsWith('UC') &&
               channel.channelId.length === 24;
               
        if (!hasValidStructure) {
          console.warn(`Invalid structure for channel: ${channel.name}`);
          return false;
        }
        
        if (!hasRealChannelId) {
          console.warn(`Invalid or placeholder channel ID for ${channel.name}: ${channel.channelId}`);
          return false;
        }
        
        return true;
      });

      console.log(`✅ Parsed ${channels.length} valid channels with real IDs`);

    } catch (parseError) {
      console.error('❌ Error parsing ChatGPT response:', parseError);
      console.log('Raw response:', suggestion);
      throw new Error('Failed to parse channel suggestions from ChatGPT');
    }

    // If no valid channels with real IDs, create industry-specific fallback
    if (channels.length === 0) {
      console.log('⚠️ No valid real channels found, creating industry-specific fallback');
      
      // Analyze website info to determine industry
      const websiteText = (websiteInfo || '').toLowerCase();
      let fallbackChannels: ChannelSuggestion[] = [];
      
      if (websiteText.includes('running') || websiteText.includes('shoe') || websiteText.includes('athletic') || websiteText.includes('sport')) {
        fallbackChannels = [
          {
            name: 'Nike',
            channelId: 'UCLpKUj-2_Dz8e_r4-Cjz4cw',
            description: 'Nike\'s official channel featuring athlete stories and product launches',
            category: 'Sports & Fitness',
            relevanceScore: 90,
            reason: 'Leading athletic brand with focus on running and performance'
          },
          {
            name: 'Runner\'s World',
            channelId: 'UCe1_C9vhGi17YoTw2a0eK5w',
            description: 'Running tips, training advice, and gear reviews for runners',
            category: 'Sports & Fitness',
            relevanceScore: 95,
            reason: 'Dedicated running content that matches the target audience'
          },
          {
            name: 'Fitness Blender',
            channelId: 'UCiP6wD_tYlYLYh3agzbByWQ',
            description: 'Fitness workouts and training programs',
            category: 'Health & Fitness',
            relevanceScore: 80,
            reason: 'Fitness content for active lifestyle audience'
          }
        ];
      } else {
        // Generic fallback for other businesses
        fallbackChannels = [
          {
            name: 'HubSpot',
            channelId: 'UCWB_cKKXoLONR-2N0eJNhNA',
            description: 'Inbound marketing and sales strategies',
            category: 'Marketing',
            relevanceScore: 75,
            reason: 'Business marketing insights and strategies'
          }
        ];
      }
      
      channels = fallbackChannels;
    }

    // Return the suggestions
    return new Response(JSON.stringify({
      success: true,
      channels: channels,
      websiteInfo: websiteInfo
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('❌ Error in find-relevant-channels function:', error);
    return new Response(JSON.stringify({
      success: false,
      error: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
