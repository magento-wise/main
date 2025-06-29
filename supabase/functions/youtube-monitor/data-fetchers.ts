
import { VideoData } from './types.ts';

export async function fetchVideoTranscripts(channelId: string): Promise<VideoData[]> {
  // Mock implementation - replace with actual YouTube API calls
  console.log(`Fetching video transcripts for channel: ${channelId}`);
  
  // Simulate fetching multiple videos
  const mockVideos = [
    {
      video_id: 'mockVideo1',
      title: 'Mock Video Title 1',
      channel_name: 'Mock Channel',
      transcript: 'This is a mock transcript for video 1. It contains some interesting information.',
      video_url: 'https://youtube.com/watch?v=mockVideo1'
    },
    {
      video_id: 'mockVideo2',
      title: 'Mock Video Title 2',
      channel_name: 'Mock Channel',
      transcript: 'This is a mock transcript for video 2. It has even more exciting content.',
      video_url: 'https://youtube.com/watch?v=mockVideo2'
    }
  ];

  return mockVideos;
}

export async function getApiKey(customerId: string, supabase: any): Promise<string | null> {
  const { data, error } = await supabase
    .from('api_keys')
    .select('api_key')
    .eq('customer_id', customerId)
    .single();

  if (error) {
    console.error('Error fetching API key:', error);
    return null;
  }

  return data ? data.api_key : null;
}

export async function storeUsage(customerId: string, tokensUsed: number, supabase: any): Promise<void> {
  const { data, error } = await supabase
    .from('api_usage')
    .insert([
      { customer_id: customerId, tokens_used: tokensUsed }
    ]);

  if (error) {
    console.error('Error storing API usage:', error);
  }
}

export async function checkUsageLimit(customerId: string, supabase: any): Promise<boolean> {
  const { data: usage, error: usageError } = await supabase
    .from('api_usage')
    .select('tokens_used')
    .eq('customer_id', customerId);

  if (usageError) {
    console.error('Error fetching API usage:', usageError);
    return false;
  }

  const totalTokensUsed = usage?.reduce((sum, item) => sum + (item.tokens_used || 0), 0) || 0;
  const limit = 100000; // Example limit

  return totalTokensUsed < limit;
}

export async function analyzeWebsite(url: string): Promise<any> {
  try {
    const response = await fetch(`https://api.similarweb.com/v1/website/${url}/estimated-traffic?api_key=YOUR_API_KEY&format=json`);
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Website analysis error:', error);
    return null;
  }
}
