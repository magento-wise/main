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
}

interface ChannelManagerProps {
  customerId: string;
  onStatsUpdate?: () => void;
}

const ChannelManager: React.FC<ChannelManagerProps> = ({ customerId, onStatsUpdate }) => {
  const [channels, setChannels] = useState<YouTubeChannel[]>([]);
  const [loading, setLoading] = useState(true);
  const [businessUrl, setBusinessUrl] = useState<string>();

  console.log('🎬 ChannelManager rendered with customerId:', customerId);

  useEffect(() => {
    loadChannels();
    loadCustomerInfo();
  }, [customerId]);

  const loadChannels = async () => {
    console.log('🔄 Loading channels for customer:', customerId);
    
    try {
      // First, let's check if there are ANY channels in the database
      const { data: allChannels, error: allChannelsError, count: totalChannels } = await supabase
        .from('youtube_channels')
        .select('*', { count: 'exact' });

      console.log('📊 Total channels in database:', totalChannels);
      console.log('📝 Sample channels:', allChannels?.slice(0, 3));

      if (allChannelsError) {
        console.error('❌ Error fetching all channels:', allChannelsError);
      }

      // Now fetch channels for this specific customer
      const { data, error } = await supabase
        .from('youtube_channels')
        .select('*')
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Error loading channels for customer:', error);
        throw error;
      }

      console.log('✅ Channels loaded for customer:', {
        customerId,
        channelsFound: data?.length || 0,
        channels: data
      });

      setChannels(data || []);
    } catch (error: any) {
      console.error('Error loading channels:', error);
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
    console.log('👤 Loading customer info for:', customerId);
    
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('wordpress_url')
        .eq('id', customerId)
        .single();

      if (error) {
        console.error('❌ Error loading customer info:', error);
        throw error;
      }

      console.log('✅ Customer info loaded:', data);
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
      {/* Debug Info */}
      <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
        <h3 className="text-yellow-400 font-medium mb-2">Debug Information</h3>
        <div className="text-sm text-yellow-300 space-y-1">
          <p><strong>Customer ID:</strong> {customerId}</p>
          <p><strong>Channels Found:</strong> {channels.length}</p>
          <p><strong>Business URL:</strong> {businessUrl || 'Not set'}</p>
          <p><strong>Loading State:</strong> {loading ? 'Loading' : 'Loaded'}</p>
        </div>
      </div>
      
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
    </div>
  );
};

export default ChannelManager;
