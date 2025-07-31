import { useState, useCallback } from 'react';
import { youtubeProxy } from '@/lib/youtube-proxy';
import { supabase } from '@/integrations/supabase/client';

interface YouTubeChannel {
  channelId: string;
  title: string;
  description: string;
  subscriberCount: number;
  viewCount: number;
  videoCount: number;
  thumbnailUrl: string;
}

interface YouTubeVideo {
  id: string;
  snippet: {
    title: string;
    description: string;
    publishedAt: string;
    thumbnails: any;
    channelTitle: string;
  };
  statistics?: {
    viewCount: string;
    likeCount: string;
    commentCount: string;
  };
}

interface ValidationResult {
  success: boolean;
  valid: boolean;
  channelData?: YouTubeChannel;
  error?: string;
  message?: string;
}

export const useYouTubeProxy = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Get API key from database using platform_api_keys table (standardized)
  const getApiKey = useCallback(async (): Promise<string> => {
    const { data: apiKeys, error: apiKeyError } = await supabase
      .from('platform_api_keys')
      .select('api_key')
      .eq('provider', 'youtube')
      .eq('status', 'active')
      .ilike('api_key', 'AIza%')
      .order('priority', { ascending: true })
      .order('daily_quota_used', { ascending: true })
      .limit(1)
      .single();

    if (apiKeyError || !apiKeys) {
      throw new Error('No active YouTube API key found. Please add a YouTube API key in AI Tools settings.');
    }

    return apiKeys.api_key;
  }, []);

  // Validate YouTube channel
  const validateChannel = useCallback(async (input: string): Promise<ValidationResult> => {
    setIsLoading(true);
    setError(null);

    try {
      const apiKey = await getApiKey();
      const result = await youtubeProxy.validateChannel(input, apiKey);
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setError(errorMessage);
      
      return {
        success: false,
        valid: false,
        error: errorMessage,
        message: 'Channel validation failed'
      };
    } finally {
      setIsLoading(false);
    }
  }, [getApiKey]);

  // Get channel videos
  const getChannelVideos = useCallback(async (
    channelId: string,
    maxResults: number = 50
  ): Promise<YouTubeVideo[]> => {
    setIsLoading(true);
    setError(null);

    try {
      const apiKey = await getApiKey();
      const result = await youtubeProxy.getChannelVideos(channelId, apiKey, maxResults);
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch videos');
      }
      
      return result.data?.items || [];
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setError(errorMessage);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [getApiKey]);

  // Get channel info
  const getChannelInfo = useCallback(async (channelId: string): Promise<YouTubeChannel | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const apiKey = await getApiKey();
      const result = await youtubeProxy.getChannelInfo(channelId, apiKey);
      
      if (!result.success || !result.data?.items || result.data.items.length === 0) {
        return null;
      }
      
      const channel = result.data.items[0];
      return {
        channelId: channel.id,
        title: channel.snippet.title,
        description: channel.snippet.description,
        subscriberCount: parseInt(channel.statistics?.subscriberCount || '0'),
        viewCount: parseInt(channel.statistics?.viewCount || '0'),
        videoCount: parseInt(channel.statistics?.videoCount || '0'),
        thumbnailUrl: channel.snippet.thumbnails?.default?.url || '',
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setError(errorMessage);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [getApiKey]);

  // Search channels
  const searchChannels = useCallback(async (query: string): Promise<YouTubeChannel[]> => {
    setIsLoading(true);
    setError(null);

    try {
      const apiKey = await getApiKey();
      const result = await youtubeProxy.searchChannels(query, apiKey);
      
      if (!result.success || !result.data?.items) {
        return [];
      }
      
      // Get detailed info for each channel
      const channels: YouTubeChannel[] = [];
      for (const item of result.data.items) {
        const channelInfo = await getChannelInfo(item.id.channelId);
        if (channelInfo) {
          channels.push(channelInfo);
        }
      }
      
      return channels;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setError(errorMessage);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [getApiKey, getChannelInfo]);

  // Get video info
  const getVideoInfo = useCallback(async (videoId: string): Promise<YouTubeVideo | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const apiKey = await getApiKey();
      const result = await youtubeProxy.getVideoInfo(videoId, apiKey);
      
      if (!result.success || !result.data?.items || result.data.items.length === 0) {
        return null;
      }
      
      return result.data.items[0];
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setError(errorMessage);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [getApiKey]);

  // Monitor channel for new videos
  const monitorChannel = useCallback(async (
    channelId: string,
    callback?: (videos: YouTubeVideo[]) => void
  ) => {
    setIsLoading(true);
    setError(null);

    try {
      const videos = await getChannelVideos(channelId, 10); // Get latest 10 videos
      
      if (callback) {
        callback(videos);
      }
      
      return videos;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setError(errorMessage);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [getChannelVideos]);

  return {
    // Functions
    validateChannel,
    getChannelVideos,
    getChannelInfo,
    searchChannels,
    getVideoInfo,
    monitorChannel,
    
    // State
    isLoading,
    error,
    clearError: () => setError(null)
  };
}; 