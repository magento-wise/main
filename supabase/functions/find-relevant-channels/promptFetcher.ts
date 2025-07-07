import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

// Initialize Supabase client
const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

/**
 * Fetches the YouTube Channel Suggestion Prompt from the database
 * @returns Promise with the current prompt or null if not found
 */
export const fetchYouTubeChannelSuggestionPrompt = async (): Promise<{ content: string; model: string } | null> => {
  try {
    console.log('🔍 Fetching YouTube Channel Suggestion Prompt from database...');
    
    const { data: ownerConfigArray, error } = await supabase
      .from('owner_config')
      .select('global_settings')
      .order('created_at', { ascending: false })
      .limit(1);

    const ownerConfig = ownerConfigArray?.[0];

    if (error) {
      console.error('❌ Error fetching owner config:', error);
      return null;
    }

    if (!ownerConfig?.global_settings) {
      console.log('⚠️ No owner config found, using default behavior');
      return null;
    }

    const globalSettings = ownerConfig.global_settings as Record<string, any>;
    const youtubeChannelPrompt = globalSettings?.youtube_channel_suggestion_prompt;
    
    if (youtubeChannelPrompt?.content) {
      console.log('✅ YouTube Channel Suggestion Prompt found in database');
      return {
        content: youtubeChannelPrompt.content,
        model: youtubeChannelPrompt.ai_model || 'gpt-4.1-2025-04-14'
      };
    }

    console.log('⚠️ YouTube Channel Suggestion Prompt not found in database');
    return null;
  } catch (error) {
    console.error('❌ Error in fetchYouTubeChannelSuggestionPrompt:', error);
    return null;
  }
};

/**
 * Default fallback prompt if none is found in database
 */
export const getDefaultChannelSuggestionPrompt = (): string => {
  return `Analyze this website and suggest relevant YouTube channels that would provide valuable content for this specific business niche.

Website Information:
- URL: {websiteUrl}
- Title: {websiteTitle}
- Description: {websiteDescription}

Your task:
1. Understand the business niche and target audience
2. Identify the most relevant YouTube channels that would provide valuable content
3. Focus on channels with:
   - High authority and credibility in the specific niche
   - Consistent, quality content relevant to the target audience
   - Active community engagement
   - Recent and regular uploads
   - Content that aligns with the business goals

Provide channel suggestions with detailed reasoning for each recommendation, including:
- Channel name and brief description
- Why this channel is relevant to the business
- Content quality and authority score
- Audience alignment assessment
- Recent activity and engagement level

Focus on highly targeted, niche-specific channels rather than generic broad-topic channels.`;
};