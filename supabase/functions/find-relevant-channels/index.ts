
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { scrapeWebsiteInfo } from './websiteScraper.ts';
import { analyzeWebsiteWithCustomPrompt, analyzeWebsiteCategory } from './aiAnalyzer.ts';
import { selectChannelsByCategory, selectChannelsByFallback, validateChannels } from './channelSelector.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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
    
    // Scrape website information
    const websiteInfo = await scrapeWebsiteInfo(websiteUrl);

    // Try AI analysis using custom YouTube Channel Suggestion Prompt
    const customChannelSuggestions = await analyzeWebsiteWithCustomPrompt(websiteInfo, openaiApiKey);
    
    let selectedChannels = [];
    
    if (customChannelSuggestions && customChannelSuggestions.length > 0) {
      console.log('✅ Using AI-generated channel suggestions from custom prompt');
      // Convert AI suggestions to our expected format
      selectedChannels = customChannelSuggestions.map(suggestion => ({
        name: suggestion.channel_name || suggestion.name || 'AI Suggested Channel',
        channelId: suggestion.channelId || '',
        channel_url: suggestion.channel_url || '',
        subscriber_count: suggestion.subscriber_count || 'N/A',
        total_videos: suggestion.total_videos || '0',
        authority_score: suggestion.authority_score || 75,
        relevance_score: suggestion.relevance_score || 80,
        content_quality: suggestion.content_quality || 'Good',
        reason: suggestion.reason || suggestion.analysis || 'AI recommended based on website analysis',
        last_upload: suggestion.last_upload || '1 week ago',
        engagement_quality: suggestion.engagement_quality || 'Good'
      }));
    } else {
      console.log('⚠️ Custom prompt failed, falling back to category-based selection');
      // Fallback to original category-based approach
      const aiCategory = await analyzeWebsiteCategory(websiteInfo, openaiApiKey);
      
      if (aiCategory) {
        selectedChannels = selectChannelsByCategory(aiCategory);
      } else {
        selectedChannels = selectChannelsByFallback(websiteInfo);
      }
    }

    // Validate all channel IDs
    const validatedChannels = validateChannels(selectedChannels);

    console.log(`✅ Returning ${validatedChannels.length} verified channels`);

    return new Response(JSON.stringify({
      success: true,
      channels: validatedChannels,
      websiteInfo: {
        url: websiteInfo.url,
        title: websiteInfo.title,
        description: websiteInfo.description
      }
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
