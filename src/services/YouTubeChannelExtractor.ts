import { supabase } from '@/integrations/supabase/client';

export interface ChannelExtractionData {
  channelId: string;
  channelTitle: string;
  channelDescription: string;
  avatarUrl: string;
  subscriberCount: number;
  videoCount: number;
  extractedAt: string;
}

export interface BatchExtractionResult {
  success: boolean;
  processed: number;
  results: Array<{
    channelId: string;
    success: boolean;
    error?: string;
  }>;
}

export class YouTubeChannelExtractor {
  private static readonly FUNCTION_URL = `https://kwouztrxlpqynyzoxutq.supabase.co/functions/v1/extract-youtube-channel`;

  static async extractChannelData(channelUrl: string): Promise<ChannelExtractionData> {
    try {
      console.log('🔍 Extracting channel data for:', channelUrl);

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Authentication required');
      }

      const response = await fetch(this.FUNCTION_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          channelUrl,
          batchMode: false
        })
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Failed to extract channel data');
      }

      console.log('✅ Channel data extracted:', result.data);
      return result.data;
    } catch (error) {
      console.error('❌ Error extracting channel data:', error);
      throw error;
    }
  }

  static async batchExtractAvatars(): Promise<BatchExtractionResult> {
    try {
      console.log('🔄 Starting batch avatar extraction...');

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Authentication required');
      }

      const response = await fetch(this.FUNCTION_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          batchMode: true
        })
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Batch extraction failed');
      }

      console.log('✅ Batch extraction completed:', result);
      return result;
    } catch (error) {
      console.error('❌ Batch extraction error:', error);
      throw error;
    }
  }

  static async updateChannelWithExtractedData(
    channelId: string, 
    extractedData: ChannelExtractionData
  ): Promise<void> {
    try {
      const { error } = await supabase
        .from('youtube_channels')
        .update({
          avatar_url: extractedData.avatarUrl,
          channel_title: extractedData.channelTitle,
          channel_description: extractedData.channelDescription,
          subscriber_count: extractedData.subscriberCount,
          video_count: extractedData.videoCount,
          avatar_extracted_at: extractedData.extractedAt
        })
        .eq('id', channelId);

      if (error) {
        throw error;
      }

      console.log('✅ Channel updated with extracted data');
    } catch (error) {
      console.error('❌ Error updating channel:', error);
      throw error;
    }
  }

  static getStorageAvatarUrl(channelId: string): string {
    const { data } = supabase.storage
      .from('channel-avatars')
      .getPublicUrl(`${channelId}.jpg`);
    
    return data.publicUrl;
  }

  static extractChannelIdFromUrl(url: string): string | null {
    const patterns = [
      /youtube\.com\/channel\/([a-zA-Z0-9_-]+)/,
      /youtube\.com\/c\/([a-zA-Z0-9_-]+)/,
      /youtube\.com\/user\/([a-zA-Z0-9_-]+)/,
      /youtube\.com\/@([a-zA-Z0-9_-]+)/,
      /youtu\.be\/channel\/([a-zA-Z0-9_-]+)/
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return match[1];
      }
    }
    
    return null;
  }
}

export default YouTubeChannelExtractor;