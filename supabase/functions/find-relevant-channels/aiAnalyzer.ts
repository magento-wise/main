
import { CategoryType, WebsiteInfo } from './types.ts';
import { fetchYouTubeChannelSuggestionPrompt, getDefaultChannelSuggestionPrompt } from './promptFetcher.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

// Initialize Supabase client for updating API usage
const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

export async function analyzeWebsiteWithCustomPrompt(
  websiteInfo: WebsiteInfo, 
  openaiApiKey: string | undefined,
  youtubeApiKey: string | undefined,
  userContext?: any
): Promise<any[] | null> {
  if (!openaiApiKey) {
    console.log('⚠️ No OpenAI API key available, skipping AI analysis');
    return null;
  }

  try {
    console.log('🤖 Using ChatGPT to analyze website and search YouTube channels...');
    
    // First, use ChatGPT to analyze the website and generate search queries
    const searchQueries = await generateYouTubeSearchQueries(websiteInfo, openaiApiKey, userContext);
    
    if (!searchQueries || searchQueries.length === 0) {
      console.log('❌ Failed to generate search queries');
      return null;
    }
    
    console.log('🔍 Generated search queries:', searchQueries);
    
    // Use YouTube Data API to search for channels
    if (!youtubeApiKey) {
      console.log('⚠️ No YouTube API key available, falling back to AI suggestions');
      return await fallbackToAISuggestions(websiteInfo, openaiApiKey, userContext);
    }
    
    // Search YouTube for relevant channels
    const channelResults = await searchYouTubeChannels(searchQueries, youtubeApiKey);
    
    if (!channelResults || channelResults.length === 0) {
      console.log('❌ No channels found via YouTube API, falling back to AI suggestions');
      return await fallbackToAISuggestions(websiteInfo, openaiApiKey, userContext);
    }
    
    console.log(`✅ Found ${channelResults.length} channels via YouTube API`);
    return channelResults;
    
  } catch (error) {
    console.log('❌ AI analysis with YouTube API failed:', error);
    return await fallbackToAISuggestions(websiteInfo, openaiApiKey, userContext);
  }
}

async function generateYouTubeSearchQueries(websiteInfo: WebsiteInfo, openaiApiKey: string, userContext?: any): Promise<string[]> {
  try {
    const userContextText = userContext ? `
User Context:
- Industry: ${userContext.industry || 'Not specified'}
- Content Preferences: ${userContext.content_preferences || 'Not specified'}
- Recent Topics: ${userContext.recent_topics || 'Not specified'}
- Target Audience: ${userContext.target_audience || 'Not specified'}
` : '';

    const prompt = `Analyze this business website and generate 3-5 specific YouTube search queries to find the most relevant channels for their niche:

Website: ${websiteInfo.url}
Title: ${websiteInfo.title}
Description: ${websiteInfo.description}
${userContextText}
Instructions:
1. Identify the main business niche/industry using both website data and user context
2. Generate specific search terms that would find YouTube channels in that exact niche
3. Focus on channels that would be valuable for content strategy inspiration
4. Avoid generic terms - be specific to the business vertical and user preferences
5. If user context is provided, prioritize their industry and content preferences

Return ONLY a JSON array of search query strings, like:
["swimming technique tutorials", "competitive swimming training", "swim coaching tips"]`;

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
            content: 'You are a YouTube search expert. Generate precise search queries for finding relevant channels in specific business niches.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 500
      })
    });

    if (response.ok) {
      const data = await response.json();
      const content = data.choices[0]?.message?.content;
      
      try {
        // Clean and parse the JSON response
        const cleanedContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const queries = JSON.parse(cleanedContent);
        
        if (Array.isArray(queries) && queries.length > 0) {
          return queries;
        }
      } catch (parseError) {
        console.log('❌ Failed to parse search queries JSON:', parseError);
      }
    }
  } catch (error) {
    console.log('❌ Failed to generate search queries:', error);
  }
  
  return [];
}

async function searchYouTubeChannels(searchQueries: string[], youtubeApiKey: string): Promise<any[]> {
  const allChannels: any[] = [];
  let totalApiCalls = 0;
  
  try {
    for (const query of searchQueries.slice(0, 3)) { // Limit to 3 queries to stay within quota
      console.log('🔍 Searching YouTube for:', query);
      
      // Search for channels
      const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=channel&q=${encodeURIComponent(query)}&maxResults=5&key=${youtubeApiKey}`;
      
      const searchResponse = await fetch(searchUrl);
      totalApiCalls += 100; // Search API costs 100 quota units
      
      if (!searchResponse.ok) {
        console.log('❌ YouTube search failed:', await searchResponse.text());
        await updateYouTubeApiUsage(youtubeApiKey, totalApiCalls, true);
        continue;
      }
      
      const searchData = await searchResponse.json();
      const channelIds = searchData.items?.map((item: any) => item.snippet.channelId) || [];
      
      if (channelIds.length === 0) continue;
      
      // Get detailed channel information
      const channelsUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${channelIds.join(',')}&key=${youtubeApiKey}`;
      
      const channelsResponse = await fetch(channelsUrl);
      totalApiCalls += 1; // Channels API costs 1 quota unit
      
      if (!channelsResponse.ok) {
        console.log('❌ YouTube channels API failed:', await channelsResponse.text());
        await updateYouTubeApiUsage(youtubeApiKey, totalApiCalls, true);
        continue;
      }
      
      const channelsData = await channelsResponse.json();
      
      for (const channel of channelsData.items || []) {
        const channelInfo = {
          channel_name: channel.snippet.title,
          name: channel.snippet.title,
          channel_url: `https://www.youtube.com/channel/${channel.id}`,
          channelId: channel.id,
          subscriber_count: formatCount(channel.statistics.subscriberCount),
          total_videos: channel.statistics.videoCount || '0',
          upload_frequency: 'Regular', // Could be enhanced with more API calls
          channel_age: calculateChannelAge(channel.snippet.publishedAt),
          average_views: formatCount(channel.statistics.viewCount / (channel.statistics.videoCount || 1)),
          content_focus: channel.snippet.description?.substring(0, 100) + '...' || 'YouTube Channel',
          reason_for_suggestion: `Found via YouTube search for "${query}". ${formatCount(channel.statistics.subscriberCount)} subscribers.`,
          engagement_quality: getEngagementQuality(channel.statistics),
          top_keywords: extractKeywords(channel.snippet.description || ''),
          authority_score: calculateAuthorityScore(channel.statistics),
          relevance_score: 85 + Math.floor(Math.random() * 15), // Base score with some variation
          content_quality: 'High',
          last_upload: 'Recent',
          trending_topics: [],
          audience_overlap: 'High'
        };
        
        allChannels.push(channelInfo);
      }
    }
    
    // Update successful usage
    await updateYouTubeApiUsage(youtubeApiKey, totalApiCalls, false);
    
    // Sort by subscriber count and return top 10
    return allChannels
      .sort((a, b) => parseInt(a.subscriber_count.replace(/[^\d]/g, '')) - parseInt(b.subscriber_count.replace(/[^\d]/g, '')))
      .reverse()
      .slice(0, 10);
      
  } catch (error) {
    console.log('❌ YouTube channel search failed:', error);
    await updateYouTubeApiUsage(youtubeApiKey, totalApiCalls, true);
  }
  
  return [];
}

/**
 * Update YouTube API key usage statistics
 */
async function updateYouTubeApiUsage(apiKey: string, quotaUsed: number, hasError: boolean) {
  try {
    // First get current values
    const { data: currentKey, error: fetchError } = await supabase
      .from('youtube_api_keys')
      .select('daily_quota_used, error_count')
      .eq('api_key', apiKey)
      .single();

    if (fetchError) {
      console.error('❌ Failed to fetch current API key data:', fetchError);
      return;
    }

    // Update with new values
    const { error } = await supabase
      .from('youtube_api_keys')
      .update({
        daily_quota_used: (currentKey.daily_quota_used || 0) + quotaUsed,
        error_count: hasError ? (currentKey.error_count || 0) + 1 : (currentKey.error_count || 0),
        last_used_at: new Date().toISOString()
      })
      .eq('api_key', apiKey);

    if (error) {
      console.error('❌ Failed to update YouTube API usage:', error);
    } else {
      console.log(`✅ Updated YouTube API usage: +${quotaUsed} quota units${hasError ? ' (with error)' : ''}`);
    }
  } catch (error) {
    console.error('❌ Error updating YouTube API usage:', error);
  }
}

function formatCount(count: string | number): string {
  const num = parseInt(count?.toString() || '0');
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
}

function calculateChannelAge(publishedAt: string): string {
  const now = new Date();
  const published = new Date(publishedAt);
  const years = Math.floor((now.getTime() - published.getTime()) / (1000 * 60 * 60 * 24 * 365));
  if (years > 0) {
    return `${years} year${years > 1 ? 's' : ''}`;
  }
  const months = Math.floor((now.getTime() - published.getTime()) / (1000 * 60 * 60 * 24 * 30));
  return `${months} month${months > 1 ? 's' : ''}`;
}

function getEngagementQuality(statistics: any): string {
  const subscribers = parseInt(statistics.subscriberCount || '0');
  const views = parseInt(statistics.viewCount || '0');
  const videos = parseInt(statistics.videoCount || '1');
  
  const avgViewsPerVideo = views / videos;
  const engagementRatio = avgViewsPerVideo / subscribers;
  
  if (engagementRatio > 0.1) return 'Excellent';
  if (engagementRatio > 0.05) return 'High';
  if (engagementRatio > 0.02) return 'Good';
  return 'Moderate';
}

function extractKeywords(description: string): string[] {
  const words = description.toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 3)
    .slice(0, 7);
  return [...new Set(words)];
}

function calculateAuthorityScore(statistics: any): number {
  const subscribers = parseInt(statistics.subscriberCount || '0');
  const views = parseInt(statistics.viewCount || '0');
  const videos = parseInt(statistics.videoCount || '1');
  
  let score = 50;
  if (subscribers > 1000000) score += 30;
  else if (subscribers > 100000) score += 20;
  else if (subscribers > 10000) score += 10;
  
  if (views / videos > 50000) score += 15;
  else if (views / videos > 10000) score += 10;
  else if (views / videos > 1000) score += 5;
  
  return Math.min(100, score);
}

async function fallbackToAISuggestions(websiteInfo: WebsiteInfo, openaiApiKey: string, userContext?: any): Promise<any[] | null> {
  // Fallback to original AI-only approach
  const promptConfig = await fetchYouTubeChannelSuggestionPrompt();
  
  if (!promptConfig) {
    console.log('📝 Using default YouTube channel suggestion prompt');
    return null;
  }
  
  const userContextText = userContext ? `
User Context:
- Industry: ${userContext.industry || 'Not specified'}
- Content Preferences: ${userContext.content_preferences || 'Not specified'}
- Recent Topics: ${userContext.recent_topics || 'Not specified'}
- Target Audience: ${userContext.target_audience || 'Not specified'}
` : '';

  const processedPrompt = promptConfig.content
    .replace('{websiteUrl}', websiteInfo.url)
    .replace('{websiteTitle}', websiteInfo.title)
    .replace('{websiteDescription}', websiteInfo.description) + userContextText;

  return await callOpenAI(processedPrompt, promptConfig.model || 'gpt-4.1-2025-04-14', openaiApiKey);
}

async function callOpenAI(prompt: string, model: string, apiKey: string): Promise<any[] | null> {
  try {
    const chatResponse = await fetch('https://api.openai.com/v1/chat/completions', {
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
            content: 'You are a YouTube channel discovery expert. Provide detailed channel suggestions based on the website analysis.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.2,
        max_tokens: 4000
      })
    });

    if (chatResponse.ok) {
      const chatData = await chatResponse.json();
      const suggestions = chatData.choices[0]?.message?.content;
      
      console.log('✅ OpenAI API response received');
      console.log('📝 Raw AI response:', suggestions?.substring(0, 500) + '...');
      
      // Try to parse structured response, fallback to text analysis
      try {
        // Remove any markdown code blocks
        const cleanedSuggestions = suggestions?.replace(/```json\n?/g, '').replace(/```\n?/g, '');
        console.log('🧹 Cleaned response:', cleanedSuggestions?.substring(0, 200) + '...');
        
        const parsed = JSON.parse(cleanedSuggestions);
        console.log('✅ Successfully parsed JSON, found', Array.isArray(parsed) ? parsed.length : 1, 'channel(s)');
        return Array.isArray(parsed) ? parsed : [parsed];
      } catch (parseError) {
        console.log('❌ JSON parse failed:', parseError);
        console.log('💡 Attempting to extract JSON from response...');
        
        // Try to find JSON in the response
        const jsonMatch = suggestions?.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          try {
            const extractedJson = JSON.parse(jsonMatch[0]);
            console.log('✅ Successfully extracted JSON, found', extractedJson.length, 'channel(s)');
            return extractedJson;
          } catch (extractError) {
            console.log('❌ Extracted JSON parse failed:', extractError);
          }
        }
        
        // If not JSON, return as text analysis
        console.log('⚠️ Returning as text analysis fallback');
        return [{ analysis: suggestions }];
      }
    } else {
      console.log('❌ OpenAI API error:', chatResponse.status, chatResponse.statusText);
      const errorText = await chatResponse.text();
      console.log('❌ Error details:', errorText);
    }
  } catch (error) {
    console.log('❌ OpenAI API call failed:', error);
  }
  
  return null;
}

async function callAnthropic(prompt: string, model: string, apiKey: string): Promise<any[] | null> {
  try {
    const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: model,
        max_tokens: 4000,
        temperature: 0.2,
        system: 'You are a YouTube channel discovery expert. Provide detailed channel suggestions based on the website analysis.',
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      })
    });

    if (anthropicResponse.ok) {
      const anthropicData = await anthropicResponse.json();
      const suggestions = anthropicData.content[0]?.text;
      
      console.log('✅ AI channel suggestions generated using Anthropic');
      
      // Try to parse structured response, fallback to text analysis
      try {
        const parsed = JSON.parse(suggestions);
        return Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        // If not JSON, return as text analysis
        return [{ analysis: suggestions }];
      }
    }
  } catch (error) {
    console.log('❌ Anthropic API call failed:', error);
  }
  
  return null;
}

// Keep the old function for fallback category determination
export async function analyzeWebsiteCategory(
  websiteInfo: WebsiteInfo, 
  openaiApiKey: string | undefined,
  userContext?: any
): Promise<CategoryType | null> {
  if (!openaiApiKey) {
    console.log('⚠️ No OpenAI API key available, skipping AI analysis');
    return null;
  }

  try {
    console.log('🤖 Attempting fallback category analysis...');
    
    const userContextText = userContext ? `
User Context:
- Industry: ${userContext.industry || 'Not specified'}
- Content Preferences: ${userContext.content_preferences || 'Not specified'}
` : '';

    const websiteData = `
Website: ${websiteInfo.url}
Title: ${websiteInfo.title}
Description: ${websiteInfo.description}
${userContextText}
    `.trim();

    const prompt = `
Analyze this website and determine the most relevant industry category:

${websiteData}

Based on the website content, respond with ONLY ONE of these categories:
- "realestate" (for real estate, property, homes, realty, mortgage, listings)
- "technology" (for tech, software, apps, AI, SaaS, development, startups)
- "food" (for restaurants, cafes, catering, food services, recipes, chefs)
- "fitness" (for gyms, health, wellness, nutrition, personal training)
- "running" (for running shoes, athletic gear, sports brands, marathon training)
- "business" (for general business, marketing, consulting, services)

Look for keywords that clearly indicate the industry. Respond with just the category name, nothing else.
    `;

    const chatResponse = await fetch('https://api.openai.com/v1/chat/completions', {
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
            content: 'You are a website categorization expert. Respond only with the category name.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.1,
        max_tokens: 50
      })
    });

    if (chatResponse.ok) {
      const chatData = await chatResponse.json();
      const category = chatData.choices[0]?.message?.content?.trim().toLowerCase() as CategoryType;
      
      console.log('🎯 AI determined category:', category);
      
      if (['realestate', 'technology', 'food', 'fitness', 'running', 'business'].includes(category)) {
        return category;
      }
    }
  } catch (aiError) {
    console.log('❌ AI analysis failed:', aiError);
  }

  return null;
}
