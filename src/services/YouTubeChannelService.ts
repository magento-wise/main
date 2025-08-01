import { supabase } from '@/integrations/supabase/client';

export interface YouTubeChannel {
  id: string;
  user_id: string;
  channel_id: string;
  channel_name: string;
  channel_url?: string;
  avatar_url?: string;
  subscriber_count?: number;
  video_count?: number;
  view_count?: number;
  active_status: boolean;
  monitoring_enabled: boolean;
  last_checked_at?: string;
  last_video_processed?: string;
  min_views_threshold: number;
  processing_priority: number;
  created_at?: string;
  updated_at?: string;
}

export interface ChannelMonitoringStats {
  channel_id: string;
  total_monitors: number;
  user_count: number;
  is_monitored_by_current_user: boolean;
}

export interface PopularChannel {
  channel_id: string;
  channel_name: string;
  channel_url?: string;
  avatar_url?: string;
  subscriber_count?: number;
  total_monitors: number;
  is_monitored_by_current_user: boolean;
}

export interface AddChannelResult {
  success: boolean;
  message: string;
  channel_id?: string;
}

export class YouTubeChannelService {
  /**
   * Get all channels for the current user
   */
  static async getUserChannels(): Promise<YouTubeChannel[]> {
    console.log('🔒 Fetching YouTube channels for authenticated user');
    
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      console.error('❌ User not authenticated:', userError);
      throw new Error('User not authenticated');
    }
    
    console.log(`👤 Fetching channels for user: ${user.email} (${user.id})`);
    
    const { data, error } = await supabase.rpc('get_user_channels');
    
    if (error) {
      console.error('❌ Error fetching user channels:', error);
      throw error;
    }
    
    console.log(`✅ Fetched ${data?.length || 0} channels for user ${user.email}`);
    return (data || []) as YouTubeChannel[];
  }

  /**
   * Check if a channel is already monitored by the current user
   */
  static async isChannelMonitoredByUser(channelId: string): Promise<boolean> {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      throw new Error('User not authenticated');
    }
    
    const { data, error } = await supabase.rpc('is_channel_monitored_by_user', {
      p_user_id: user.id,
      p_channel_id: channelId
    });
    
    if (error) {
      console.error('❌ Error checking channel monitoring status:', error);
      throw error;
    }
    
    return data as boolean;
  }

  /**
   * Get monitoring statistics for a specific channel
   */
  static async getChannelMonitoringStats(channelId: string): Promise<ChannelMonitoringStats> {
    const { data, error } = await supabase.rpc('get_channel_monitoring_stats', {
      p_channel_id: channelId
    });
    
    if (error) {
      console.error('❌ Error getting channel monitoring stats:', error);
      throw error;
    }
    
    return data[0] as ChannelMonitoringStats;
  }

  /**
   * Add a YouTube channel with duplicate checking
   */
  static async addChannelSafely(channelData: {
    channel_id: string;
    channel_name: string;
    channel_url?: string;
    avatar_url?: string;
    subscriber_count?: number;
    video_count?: number;
    view_count?: number;
    min_views_threshold?: number;
    processing_priority?: number;
  }): Promise<AddChannelResult> {
    console.log('🔒 Adding YouTube channel with duplicate checking');
    
    const { data, error } = await supabase.rpc('add_youtube_channel_safe', {
      p_channel_id: channelData.channel_id,
      p_channel_name: channelData.channel_name,
      p_channel_url: channelData.channel_url || null,
      p_avatar_url: channelData.avatar_url || null,
      p_subscriber_count: channelData.subscriber_count || 0,
      p_video_count: channelData.video_count || 0,
      p_view_count: channelData.view_count || 0,
      p_min_views_threshold: channelData.min_views_threshold || 1000,
      p_processing_priority: channelData.processing_priority || 3
    });
    
    if (error) {
      console.error('❌ Error adding channel:', error);
      throw error;
    }
    
    const result = data[0] as AddChannelResult;
    console.log(`✅ Channel add result: ${result.success} - ${result.message}`);
    
    return result;
  }

  /**
   * Get popular channels (monitored by multiple users)
   */
  static async getPopularChannels(): Promise<PopularChannel[]> {
    const { data, error } = await supabase.rpc('get_popular_channels');
    
    if (error) {
      console.error('❌ Error getting popular channels:', error);
      throw error;
    }
    
    return (data || []) as PopularChannel[];
  }

  /**
   * Update channel settings
   */
  static async updateChannel(
    channelId: string, 
    updates: Partial<Pick<YouTubeChannel, 'monitoring_enabled' | 'min_views_threshold' | 'processing_priority' | 'active_status'>>
  ): Promise<void> {
    console.log(`🔒 Updating channel ${channelId}`);
    
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      throw new Error('User not authenticated');
    }
    
    const { error } = await supabase
      .from('youtube_channels')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', channelId)
      .eq('user_id', user.id); // Ensure user owns the channel
    
    if (error) {
      console.error('❌ Error updating channel:', error);
      throw error;
    }
    
    console.log('✅ Channel updated successfully');
  }

  /**
   * Delete a channel
   */
  static async deleteChannel(channelId: string): Promise<void> {
    console.log(`🔒 Deleting channel ${channelId}`);
    
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      throw new Error('User not authenticated');
    }
    
    const { error } = await supabase
      .from('youtube_channels')
      .delete()
      .eq('id', channelId)
      .eq('user_id', user.id); // Ensure user owns the channel
    
    if (error) {
      console.error('❌ Error deleting channel:', error);
      throw error;
    }
    
    console.log('✅ Channel deleted successfully');
  }

  /**
   * Validate channel ID format
   */
  static validateChannelId(channelId: string): boolean {
    // YouTube channel IDs are typically 24 characters starting with UC
    const channelIdPattern = /^UC[a-zA-Z0-9_-]{22}$/;
    return channelIdPattern.test(channelId);
  }

  /**
   * Extract channel ID from various YouTube URL formats
   */
  static extractChannelId(url: string): string | null {
    const patterns = [
      /youtube\.com\/channel\/([a-zA-Z0-9_-]+)/,
      /youtube\.com\/c\/([a-zA-Z0-9_-]+)/,
      /youtube\.com\/@([a-zA-Z0-9_-]+)/,
      /youtube\.com\/user\/([a-zA-Z0-9_-]+)/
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