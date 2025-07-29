import { useState, useCallback } from 'react';
import { youtubeProxy } from '@/lib/youtube-proxy';

interface YouTubeChannel {
  channelId: string;
  title: string;
  description: string;
  subscriberCount: number;
  viewCount: number;
  videoCount: number;
  thumbnailUrl: string;
}

interface ValidationResult {
  success: boolean;
  valid: boolean;
  channelData?: YouTubeChannel;
  error?: string;
  message?: string;
}

export const useYouTubeApi = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateChannel = useCallback(async (
    input: string,
    apiKey: string
  ): Promise<ValidationResult> => {
    setIsLoading(true);
    setError(null);

    try {
      // Extract channel identifier
      let channelIdentifier = input;
      
      // If it's a URL, extract the identifier
      if (input.startsWith('http')) {
        const patterns = [
          /youtube\.com\/channel\/([a-zA-Z0-9_-]+)(\?|$)/,
          /youtube\.com\/@([a-zA-Z0-9_-]+)(\?|$)/,
          /youtube\.com\/c\/([a-zA-Z0-9_-]+)(\?|$)/,
          /youtube\.com\/user\/([a-zA-Z0-9_-]+)(\?|$)/,
        ];

        for (const pattern of patterns) {
          const match = input.match(pattern);
          if (match) {
            channelIdentifier = match[1];
            break;
          }
        }
      }

      // Use the proxy utility for validation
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
  }, []);

  const getChannelVideos = useCallback(async (
    channelId: string,
    apiKey: string,
    maxResults: number = 50
  ) => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await youtubeProxy.getChannelVideos(channelId, apiKey, maxResults);
      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch videos');
      }
      return result.data;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setError(errorMessage);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    validateChannel,
    getChannelVideos,
    isLoading,
    error,
    clearError: () => setError(null)
  };
}; 