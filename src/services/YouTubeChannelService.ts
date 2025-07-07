import { supabase } from '@/integrations/supabase/client';

export interface YouTubeChannelData {
  channelId: string;
  title: string;
  description: string;
  avatarUrl: string;
  subscriberCount: number;
  videoCount: number;
}

export interface ChannelExtractionResult {
  success: boolean;
  data?: YouTubeChannelData;
  error?: string;
}

export class YouTubeChannelService {
  
  /**
   * Extract channel data from YouTube URL or channel ID
   */
  static async extractChannelData(
    channelUrl: string, 
    channelId?: string,
    databaseChannelId?: string
  ): Promise<ChannelExtractionResult> {
    try {
      console.log('🔍 Extracting YouTube channel data for:', channelUrl);
      
      const { data, error } = await supabase.functions.invoke('extract-youtube-channel', {
        body: {
          channelUrl,
          channelId,
          databaseChannelId
        }
      });

      if (error) {
        console.error('❌ Edge function error:', error);
        return {
          success: false,
          error: error.message || 'Failed to extract channel data'
        };
      }

      if (!data.success) {
        return {
          success: false,
          error: data.error || 'Channel extraction failed'
        };
      }

      console.log('✅ Channel data extracted successfully:', data.data);
      return {
        success: true,
        data: data.data
      };

    } catch (error) {
      console.error('❌ Error calling YouTube extraction service:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  /**
   * Batch process existing channels to extract avatars
   */
  static async batchExtractAvatars(customerId: string): Promise<{
    success: boolean;
    processed: number;
    errors: string[];
  }> {
    try {
      console.log('🔄 Starting batch avatar extraction for customer:', customerId);
      
      // Get channels without avatars or with old avatar data
      const { data: channels, error } = await supabase
        .from('youtube_channels')
        .select('id, channel_url, channel_id, avatar_url, avatar_extracted_at')
        .eq('customer_id', customerId)
        .or('avatar_url.is.null,avatar_extracted_at.is.null');

      if (error) {
        throw error;
      }

      if (!channels || channels.length === 0) {
        return {
          success: true,
          processed: 0,
          errors: []
        };
      }

      console.log(`🔄 Processing ${channels.length} channels for avatar extraction`);

      const errors: string[] = [];
      let processed = 0;

      // Process channels with delay to respect API limits
      for (const channel of channels) {
        try {
          const result = await this.extractChannelData(
            channel.channel_url,
            channel.channel_id,
            channel.id
          );

          if (result.success) {
            processed++;
            console.log(`✅ Processed channel: ${result.data?.title}`);
          } else {
            errors.push(`${channel.channel_url}: ${result.error}`);
            console.error(`❌ Failed to process channel ${channel.channel_url}:`, result.error);
          }

          // Add delay between requests to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 1000));

        } catch (error) {
          const errorMsg = `${channel.channel_url}: ${error instanceof Error ? error.message : 'Unknown error'}`;
          errors.push(errorMsg);
          console.error('❌ Error processing channel:', errorMsg);
        }
      }

      return {
        success: true,
        processed,
        errors
      };

    } catch (error) {
      console.error('❌ Batch extraction failed:', error);
      return {
        success: false,
        processed: 0,
        errors: [error instanceof Error ? error.message : 'Batch extraction failed']
      };
    }
  }

  /**
   * Refresh single channel data
   */
  static async refreshChannelData(channelId: string): Promise<ChannelExtractionResult> {
    try {
      // Get channel from database
      const { data: channel, error } = await supabase
        .from('youtube_channels')
        .select('channel_url, channel_id')
        .eq('id', channelId)
        .single();

      if (error || !channel) {
        return {
          success: false,
          error: 'Channel not found'
        };
      }

      return await this.extractChannelData(
        channel.channel_url,
        channel.channel_id,
        channelId
      );

    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Refresh failed'
      };
    }
  }

  /**
   * Preview channel data without saving to database
   */
  static async previewChannelData(channelUrl: string): Promise<ChannelExtractionResult> {
    return await this.extractChannelData(channelUrl);
  }

  /**
   * Check if YouTube API is available
   */
  static async checkAPIAvailability(): Promise<boolean> {
    try {
      const result = await this.previewChannelData('https://www.youtube.com/channel/UC_x5XG1OV2P6uZZ5FSM9Ttw'); // Google Developers channel
      return result.success;
    } catch {
      return false;
    }
  }
}

export default YouTubeChannelService;