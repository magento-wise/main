import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import AddChannelForm from './channel/AddChannelForm';
import ChannelList from './channel/ChannelList';

interface YouTubeChannel {
  id: string;
  channel_name: string;
  channel_id: string;
  channel_url: string;
  avatar_url?: string;
  subscriber_count?: number;
  video_count?: number;
  active_status: boolean;
  articles_generated: number;
  created_at: string;
  updated_at: string;
  user_id: string;
  monitoring_status?: 'active' | 'error' | 'disabled';
}

interface ChannelManagerProps {
  customerId: string;
  onStatsUpdate?: () => void;
  isExternalSync?: boolean;
}

const ChannelManager: React.FC<ChannelManagerProps> = ({ customerId, onStatsUpdate, isExternalSync = false }) => {
  const [channels, setChannels] = useState<YouTubeChannel[]>([]);
  const [loading, setLoading] = useState(true);
  
  console.log('🔍 ChannelManager mounted with customerId:', customerId);

  useEffect(() => {
    console.log('🔍 useEffect triggered with customerId:', customerId);
    loadChannels();
    
    // Set up real-time subscription for youtube_channels changes
    const channelsSubscription = supabase
      .channel('youtube-channels-changes')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'youtube_channels',
          filter: `user_id=eq.${customerId}`
        },
        (payload) => {
          console.log('📊 YouTube channels table changed:', payload.eventType, (payload.new as any)?.id);
          
          // Refresh channels list when changes occur
          if (payload.eventType === 'DELETE' || payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            loadChannels();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channelsSubscription);
    };
  }, [customerId]);

  // Background avatar extraction check - TEMPORARILY DISABLED
  // useEffect(() => {
  //   if (channels.length > 0) {
  //     performBackgroundAvatarCheck();
  //   }
  // }, [channels]);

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
    // TEMPORARILY DISABLED - Avatar extraction disabled
    console.log('🔄 Avatar extraction disabled for debugging');
    return;
  };

  const loadChannels = async () => {
    try {
      console.log('🔍 Loading channels for customer:', customerId);
      console.log('🔍 Customer ID type:', typeof customerId);
      console.log('🔍 Customer ID value:', customerId);
      
      // First, let's check if the table exists and what columns it has
      const { data: tableInfo, error: tableError } = await supabase
        .from('youtube_channels')
        .select('*')
        .limit(1);
      
      if (tableError) {
        console.error('❌ Error accessing youtube_channels table:', tableError);
        return;
      }
      
      console.log('✅ youtube_channels table accessible');
      console.log('📋 Table structure sample:', tableInfo?.[0]);
      
      // Check total count of channels
      const { count: totalChannelsCount, error: channelsCountError } = await supabase
        .from('youtube_channels')
        .select('*', { count: 'exact', head: true });
      
      if (channelsCountError) {
        console.error('❌ Error counting channels:', channelsCountError);
      } else {
        console.log('📊 Total channels in table:', totalChannelsCount);
      }
      
      // Use user_id since user_id column no longer exists
      const { data: channels, error: channelsError } = await supabase
        .from('youtube_channels')
        .select(`
          *,
          monitoring_status,
          last_monitoring_error,
          next_retry_at,
          retry_attempts,
          last_error_alert_sent_at
        `)
        .eq('user_id', customerId)
        .order('created_at', { ascending: false });
      
      console.log('🔍 Using user_id query');

      console.log('📊 Channel query result:', { channels: channels?.length || 0, error: channelsError, customerId });

      if (channelsError) {
        console.error('❌ Error loading channels:', channelsError);
        throw channelsError;
      }

      console.log('✅ Channels loaded:', channels?.length || 0, 'channels');
      if (channels && channels.length > 0) {
        console.log('📋 Sample channel:', channels[0]);
      }
      
      // Type assertion to ensure proper typing for monitoring_status
      const typedChannels = (channels || []).map(channel => ({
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
    // Remove from local state immediately for responsive UI
    setChannels(channels.filter(ch => ch.id !== channelId));
    
    // Trigger stats update
    if (onStatsUpdate) onStatsUpdate();
    
    // Force a reload of channels to ensure consistency
    setTimeout(() => {
      loadChannels();
    }, 100);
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
      
      <ChannelList 
        channels={channels as any[]}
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
