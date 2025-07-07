import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import AddChannelForm from './channel/AddChannelForm';
import ChannelList from './channel/ChannelList';
import SuggestedChannels from './channel/SuggestedChannels';
import { useChannelAvatarExtraction } from '@/hooks/useChannelAvatarExtraction';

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
  const { batchExtractAvatars, isExtracting } = useChannelAvatarExtraction();

  useEffect(() => {
    loadChannels();
    loadCustomerInfo();
  }, [customerId]);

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

  const handleBatchExtractAvatars = async () => {
    const channelsWithoutAvatars = channels.filter(ch => !ch.avatar_url);
    
    if (channelsWithoutAvatars.length === 0) {
      toast({
        title: "No channels to process",
        description: "All channels already have avatars extracted",
      });
      return;
    }

    await batchExtractAvatars(channelsWithoutAvatars);
    loadChannels(); // Refresh to show updated avatars
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-8 h-8 animate-spin text-white" />
      </div>
    );
  }

  const channelsWithoutAvatars = channels.filter(ch => !ch.avatar_url).length;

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
      
      {channelsWithoutAvatars > 0 && (
        <div className="bg-orange-500/10 backdrop-blur-md border border-orange-500/30 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-orange-300 font-medium flex items-center gap-2">
                ⚠️ Missing Channel Avatars
              </h3>
              <p className="text-orange-200 text-sm">
                {channelsWithoutAvatars} channels need avatar extraction from YouTube
              </p>
              <p className="text-orange-200/80 text-xs mt-1">
                Click here to automatically extract all channel avatars
              </p>
            </div>
            <Button
              onClick={handleBatchExtractAvatars}
              disabled={isExtracting}
              className="bg-orange-500 hover:bg-orange-600 text-white font-medium"
            >
              {isExtracting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Extracting Avatars...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Extract Avatars Now
                </>
              )}
            </Button>
          </div>
        </div>
      )}
      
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
