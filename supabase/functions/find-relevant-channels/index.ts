
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';
import { scrapeWebsiteInfo } from './websiteScraper.ts';
import { analyzeWebsiteWithCustomPrompt, analyzeWebsiteCategory } from './aiAnalyzer.ts';
import { selectChannelsByCategory, selectChannelsByFallback, validateChannels } from './channelSelector.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Initialize Supabase client for database access
const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

/**
 * Fetch OpenAI API key from the database
 */
async function getOpenAIApiKey(): Promise<string | undefined> {
  try {
    console.log('🔑 Fetching OpenAI API key from database...');
    
    const { data: ownerConfigArray, error } = await supabase
      .from('owner_config')
      .select('openai_api_key')
      .order('created_at', { ascending: false })
      .limit(1);

    const ownerConfig = ownerConfigArray?.[0];

    if (error) {
      console.error('❌ Error fetching OpenAI API key:', error);
      return undefined;
    }

    if (ownerConfig?.openai_api_key) {
      console.log('✅ OpenAI API key found in database');
      return ownerConfig.openai_api_key;
    }

    console.log('⚠️ No OpenAI API key found in database');
    return undefined;
  } catch (error) {
    console.error('❌ Error in getOpenAIApiKey:', error);
    return undefined;
  }
}

/**
 * Fetch active YouTube API key from the youtube_api_keys table
 */
async function getYouTubeApiKey(): Promise<string | undefined> {
  try {
    console.log('🔑 Fetching YouTube API key from youtube_api_keys table...');
    
    const { data: apiKeys, error } = await supabase
      .from('youtube_api_keys')
      .select('api_key, daily_quota_used, daily_quota_limit, error_count')
      .eq('is_active', true)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('❌ Error fetching YouTube API keys:', error);
      return undefined;
    }

    if (!apiKeys || apiKeys.length === 0) {
      console.log('⚠️ No active YouTube API keys found in database');
      return undefined;
    }

    // Find the best available key (lowest quota usage and error count)
    const bestKey = apiKeys
      .filter(key => {
        const quotaPercentage = (key.daily_quota_used / key.daily_quota_limit) * 100;
        return quotaPercentage < 95 && key.error_count < 10; // Available quota and low errors
      })
      .sort((a, b) => {
        const aScore = (a.daily_quota_used / a.daily_quota_limit) + (a.error_count * 0.1);
        const bScore = (b.daily_quota_used / b.daily_quota_limit) + (b.error_count * 0.1);
        return aScore - bScore;
      })[0];

    if (bestKey) {
      console.log('✅ Found available YouTube API key');
      return bestKey.api_key;
    }

    console.log('⚠️ All YouTube API keys are at quota limit or have too many errors');
    return undefined;
  } catch (error) {
    console.error('❌ Error in getYouTubeApiKey:', error);
    return undefined;
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { websiteUrl, userId, userContext } = await req.json();
    
    if (!websiteUrl) {
      throw new Error('Website URL is required');
    }

    console.log('🔍 Finding relevant YouTube channels for:', websiteUrl);
    console.log('👤 User context:', userContext);

    // Get API keys from database
    const openaiApiKey = await getOpenAIApiKey();
    const youtubeApiKey = await getYouTubeApiKey();
    
    // Scrape website information
    const websiteInfo = await scrapeWebsiteInfo(websiteUrl);

    // Try AI analysis using custom YouTube Channel Suggestion Prompt with real YouTube API data
    const customChannelSuggestions = await analyzeWebsiteWithCustomPrompt(websiteInfo, openaiApiKey, youtubeApiKey, userContext);
    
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
      console.log('⚠️ Custom prompt failed, falling back to user-aware selection');
      // Fallback to user-aware approach using preferences
      const aiCategory = await analyzeWebsiteCategory(websiteInfo, openaiApiKey, userContext);
      
      if (aiCategory) {
        selectedChannels = selectChannelsByCategory(aiCategory);
      } else {
        selectedChannels = selectChannelsByFallback(websiteInfo, userContext);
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
