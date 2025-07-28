import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import AddChannelForm from './channel/AddChannelForm';
import ChannelListRedesigned from './channel/ChannelListRedesigned';

interface YouTubeChannel {
  id: string;
  channel_url: string;
  channel_name: string;
  channel_id: string;
  subscriber_count: number;
  active_status: boolean;
  articles_generated: number;
  created_at: string;
  avatar_url?: string;
  channel_title?: string;
  video_count?: number;
  avatar_extracted_at?: string;
  processed_videos_count?: number;
  last_processed_at?: string;
  customer_id: string;
  // New retry policy fields
  monitoring_status?: 'active' | 'error' | 'disabled';
  last_monitoring_error?: string;
  next_retry_at?: string;
  retry_attempts?: number;
  last_error_alert_sent_at?: string;
}

interface ChannelManagerProps {
  customerId: string;
  onStatsUpdate?: () => void;
  isExternalSync?: boolean;
}

const ChannelManager: React.FC<ChannelManagerProps> = ({ customerId, onStatsUpdate, isExternalSync = false }) => {
  const [channels, setChannels] = useState<YouTubeChannel[]>([]);
  const [loading, setLoading] = useState(true);
  

  useEffect(() => {
    loadChannels();
  }, [customerId]);

  // Background avatar extraction check
  useEffect(() => {
    if (channels.length > 0) {
      performBackgroundAvatarCheck();
    }
  }, [channels]);

  const performBackgroundAvatarCheck = async () => {
    const channelsWithoutAvatars = channels.filter(ch => !ch.avatar_url);
    
    if (channelsWithoutAvatars.length === 0) {
      return; // No action needed
    }

    // Run silent background extraction
    console.log(`🔄 Background: Extracting avatars for ${channelsWithoutAvatars.length} channels`);
    
    try {
      await batchExtractAvatarsSilent(channelsWithoutAvatars);
      // Silently refresh channels after extraction
      setTimeout(() => {
        loadChannels();
      }, 2000);
    } catch (error) {
      console.error('Background avatar extraction failed:', error);
      // Fail silently - don't show error to user
    }
  };

  const batchExtractAvatarsSilent = async (channels: YouTubeChannel[]) => {
    for (const channel of channels) {
      try {
        const { data, error } = await supabase.functions.invoke('extract-channel-avatar', {
          body: { channelId: channel.channel_id, customerId: channel.customer_id }
        });

        if (error) {
          console.error(`Background avatar extraction failed for ${channel.channel_name}:`, error);
        } else {
          console.log(`✅ Background: Avatar extracted for ${channel.channel_name}`);
        }
        
        // Add delay to respect rate limits
        await new Promise(resolve => setTimeout(resolve, 1500));
      } catch (error) {
        console.error(`Background avatar extraction error for ${channel.channel_name}:`, error);
      }
    }
  };

  const loadChannels = async () => {
    try {
      console.log('🔍 Loading channels for customer:', customerId);
      const { data, error } = await supabase
        .from('youtube_channels')
        .select(`
          *,
          monitoring_status,
          last_monitoring_error,
          next_retry_at,
          retry_attempts,
          last_error_alert_sent_at
        `)
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false });

      console.log('📊 Channel query result:', { data, error, customerId });

      if (error) {
        console.error('❌ Error loading channels:', error);
        throw error;
      }

      console.log('✅ Channels loaded:', data?.length || 0, 'channels');
      // Type assertion to ensure proper typing for monitoring_status
      const typedChannels = (data || []).map(channel => ({
        ...channel,
        monitoring_status: channel.monitoring_status as 'active' | 'error' | 'disabled' | undefined
      }));
      setChannels(typedChannels);
    } catch (error: any) {
      console.error('❌ Error loading channels:', error);
      toast({
        title: "Error loading channels",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };


  const handleChannelAdded = () => {
    loadChannels();
    if (onStatsUpdate) onStatsUpdate();
  };

  const handleChannelToggle = (channelId: string, active: boolean) => {
    setChannels(channels.map(ch => 
      ch.id === channelId ? { ...ch, active_status: active } : ch
    ));
    if (onStatsUpdate) onStatsUpdate();
  };

  const handleChannelRemove = (channelId: string) => {
    setChannels(channels.filter(ch => ch.id !== channelId));
    if (onStatsUpdate) onStatsUpdate();
  };


  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-8 h-8 animate-spin text-white" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AddChannelForm 
        customerId={customerId} 
        onChannelAdded={handleChannelAdded}
        hasExistingChannels={channels.length > 0}
      />
      
      <ChannelListRedesigned 
        channels={channels}
        onChannelToggle={handleChannelToggle}
        onChannelRemove={handleChannelRemove}
        onChannelsUpdated={loadChannels}
      />
      {/* Debug info */}
      {process.env.NODE_ENV === 'development' && (
        <div className="mt-4 p-4 bg-gray-800/50 rounded-lg text-white text-xs">
          <p>🔍 Debug Info:</p>
          <p>Customer ID: {customerId}</p>
          <p>Channels Count: {channels.length}</p>
          <p>Channels Data: {JSON.stringify(channels.map(ch => ({ name: ch.channel_name, id: ch.channel_id })), null, 2)}</p>
        </div>
      )}
    </div>
  );
};

export default ChannelManager;
