import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import AddChannelForm from './channel/AddChannelForm';
import ChannelList from './channel/ChannelList';
import SuggestedChannels from './channel/SuggestedChannels';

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
  customer_id: string;
}

interface ChannelManagerProps {
  customerId: string;
  onStatsUpdate?: () => void;
}

const ChannelManager: React.FC<ChannelManagerProps> = ({ customerId, onStatsUpdate }) => {
  const [channels, setChannels] = useState<YouTubeChannel[]>([]);
  const [loading, setLoading] = useState(true);
  const [businessUrl, setBusinessUrl] = useState<string>();

  useEffect(() => {
    loadChannels();
    loadCustomerInfo();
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
        .select('*')
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false });

      console.log('📊 Channel query result:', { data, error, customerId });

      if (error) {
        console.error('❌ Error loading channels:', error);
        throw error;
      }

      console.log('✅ Channels loaded:', data?.length || 0, 'channels');
      setChannels(data || []);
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

  const loadCustomerInfo = async () => {
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('wordpress_url')
        .eq('id', customerId)
        .single();

      if (error) {
        console.error('Error loading customer info:', error);
        throw error;
      }

      setBusinessUrl(data?.wordpress_url);
    } catch (error: any) {
      console.error('Error loading customer info:', error);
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

  const handleSuggestedChannelAdd = async (channelId: string, channelName: string) => {
    try {
      // Check if channel already exists
      const existingChannel = channels.find(ch => ch.channel_id === channelId);
      if (existingChannel) {
        toast({
          title: "Channel already added",
          description: `${channelName} is already in your content sources`,
          variant: "destructive"
        });
        return;
      }

      // Add channel to database
      const channelUrl = `https://www.youtube.com/channel/${channelId}`;
      const { error } = await supabase
        .from('youtube_channels')
        .insert({
          customer_id: customerId,
          channel_url: channelUrl,
          channel_id: channelId,
          channel_name: channelName,
          subscriber_count: 0, // Will be updated by monitoring system
          active_status: true,
          articles_generated: 0
        });

      if (error) throw error;

      handleChannelAdded();
    } catch (error: any) {
      console.error('Error adding suggested channel:', error);
      throw error;
    }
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
      />
      
      <SuggestedChannels 
        businessUrl={businessUrl}
        onChannelAdd={handleSuggestedChannelAdd}
      />
      
      <ChannelList 
        channels={channels}
        onChannelToggle={handleChannelToggle}
        onChannelRemove={handleChannelRemove}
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
