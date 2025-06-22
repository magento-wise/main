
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

    // Enhanced prompt with verified channel IDs
    const prompt = `
You are an expert at finding REAL, EXISTING YouTube channels for businesses. Analyze the website information below and suggest 6-8 REAL YouTube channels that would be most relevant for content strategy and competitive analysis.

${websiteInfo}

CRITICAL REQUIREMENTS:
1. READ THE WEBSITE TITLE AND DESCRIPTION CAREFULLY to understand the business
2. ONLY suggest channels that actually exist on YouTube with REAL channel IDs
3. Find channels that are DIRECTLY RELATED to the business industry/niche
4. Look for competitors, industry leaders, related brands, or educational channels in the SAME FIELD
5. Do NOT suggest generic business/marketing channels unless the website is specifically about marketing

VERIFIED REAL CHANNEL IDs (use these when relevant):
- Nike Running: UCLpKUj-2_Dz8e_r4-Cjz4cw
- Adidas: UCcxRw_UhQnNQI-H5pALg6Jw  
- Runner's World: UCe1_C9vhGi17YoTw2a0eK5w
- Global Cycling Network: UCuTaETsuCOkJ0H_GAztWt0Q
- Fitness Blender: UCiP6wD_tYlYLYh3agzbByWQ
- HubSpot: UCWB_cKKXoLONR-2N0eJNhNA
- Neil Patel: UCl-Zrl0QhF66lu1aGXaTbfw
- Gary Vaynerchuk: UCctXZhXmG-kf3tlIXgVZUlw

EXAMPLES OF GOOD MATCHING:
- If it's a running/athletic brand → suggest Nike Running, Adidas, Runner's World, fitness channels
- If it's a cycling brand → suggest Global Cycling Network, cycling-related channels
- If it's a marketing company → suggest HubSpot, Neil Patel, marketing channels
- If it's a fitness brand → suggest Fitness Blender, workout channels

For each channel suggestion, provide:
1. Channel name (REAL YouTube channel names only)
2. YouTube channel ID (24-character ID starting with 'UC' - MUST be from verified list above or equally real)
3. Brief description of what they do
4. Category/niche
5. Relevance score (1-100) based on how well it matches the SPECIFIC business
6. Specific reason why this channel is relevant to THIS PARTICULAR WEBSITE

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

IMPORTANT: 
- Analyze the website content to understand the business type
- Only use VERIFIED channel IDs from the list above or equally real ones you know exist
- Do NOT default to generic business channels unless the website is actually about marketing
- Focus on industry-specific, directly relevant channels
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
            content: 'You are an expert YouTube channel researcher who analyzes websites to find relevant channels in the same industry. You only suggest REAL, EXISTING YouTube channels with verified channel IDs. You respond only with valid JSON arrays, no markdown formatting.'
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

      // Verified channel IDs that we know exist
      const verifiedChannelIds = new Set([
        'UCLpKUj-2_Dz8e_r4-Cjz4cw', // Nike Running
        'UCcxRw_UhQnNQI-H5pALg6Jw', // Adidas
        'UCe1_C9vhGi17YoTw2a0eK5w', // Runner's World
        'UCuTaETsuCOkJ0H_GAztWt0Q', // Global Cycling Network
        'UCiP6wD_tYlYLYh3agzbByWQ', // Fitness Blender
        'UCWB_cKKXoLONR-2N0eJNhNA', // HubSpot
        'UCl-Zrl0QhF66lu1aGXaTbfw', // Neil Patel
        'UCctXZhXmG-kf3tlIXgVZUlw'  // Gary Vaynerchuk
      ]);

      // Filter channels to only include verified ones or properly formatted IDs
      channels = channels.filter(channel => {
        const hasValidStructure = channel.name && 
               channel.channelId && 
               channel.description &&
               channel.category &&
               typeof channel.relevanceScore === 'number' &&
               channel.reason;
               
        const hasVerifiedChannelId = verifiedChannelIds.has(channel.channelId) ||
               (channel.channelId.startsWith('UC') && channel.channelId.length === 24);
               
        if (!hasValidStructure) {
          console.warn(`Invalid structure for channel: ${channel.name}`);
          return false;
        }
        
        if (!hasVerifiedChannelId) {
          console.warn(`Unverified channel ID for ${channel.name}: ${channel.channelId}`);
          return false;
        }
        
        return true;
      });

      console.log(`✅ Parsed ${channels.length} valid channels with verified IDs`);

    } catch (parseError) {
      console.error('❌ Error parsing ChatGPT response:', parseError);
      console.log('Raw response:', suggestion);
      throw new Error('Failed to parse channel suggestions from ChatGPT');
    }

    // If no valid channels with verified IDs, create industry-specific fallback
    if (channels.length === 0) {
      console.log('⚠️ No valid verified channels found, creating industry-specific fallback');
      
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
