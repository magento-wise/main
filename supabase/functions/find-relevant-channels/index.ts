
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

    // Use ChatGPT to find relevant YouTube channels
    const prompt = `
You are an expert at finding relevant YouTube channels for businesses. Given the website information below, suggest 6-8 YouTube channels that would be most relevant for content strategy and inspiration.

${websiteInfo}

For each channel suggestion, provide:
1. Channel name (real YouTube channel names only)
2. YouTube channel ID (real channel IDs starting with UC)
3. Brief description of what they do
4. Category/niche
5. Relevance score (1-100) explaining why this channel is relevant
6. Specific reason why this channel matches the website

Focus on:
- Channels in the same industry/niche
- Channels with similar target audience
- Educational/informational channels in related fields
- Popular channels that create content the website owner could learn from

Return ONLY a valid JSON array with this exact structure (no markdown formatting, no code blocks):
[
  {
    "name": "Channel Name",
    "channelId": "UCxxxxxxxxxxxxxxxxxx",
    "description": "What the channel does",
    "category": "Category",
    "relevanceScore": 95,
    "reason": "Why this channel is relevant"
  }
]

Important: Only suggest real, existing YouTube channels with valid channel IDs. Do not make up channels. Return only the JSON array, nothing else.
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
            content: 'You are an expert YouTube channel researcher. You only suggest real, existing YouTube channels with valid channel IDs. You respond only with valid JSON arrays, no markdown formatting.'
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

      // Validate channel structure
      channels = channels.filter(channel => {
        return channel.name && 
               channel.channelId && 
               channel.channelId.startsWith('UC') &&
               channel.channelId.length === 24 &&
               channel.description &&
               channel.category &&
               typeof channel.relevanceScore === 'number' &&
               channel.reason;
      });

      console.log(`✅ Parsed ${channels.length} valid channels`);

    } catch (parseError) {
      console.error('❌ Error parsing ChatGPT response:', parseError);
      console.log('Raw response:', suggestion);
      throw new Error('Failed to parse channel suggestions from ChatGPT');
    }

    if (channels.length === 0) {
      throw new Error('No valid channels found in ChatGPT response');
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
