
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { toast } from '@/hooks/use-toast';
import { Loader2, Plus, Trash2, Youtube, Users, HelpCircle } from 'lucide-react';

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
  const [adding, setAdding] = useState(false);
  const [newChannelId, setNewChannelId] = useState('');

  useEffect(() => {
    loadChannels();
  }, [customerId]);

  const loadChannels = async () => {
    try {
      const { data, error } = await supabase
        .from('youtube_channels')
        .select('*')
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false });

      if (error) throw error;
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

  const validateChannelId = (channelId: string): boolean => {
    // YouTube channel IDs are typically 24 characters long and start with UC
    const trimmedId = channelId.trim();
    return trimmedId.length === 24 && trimmedId.startsWith('UC');
  };

  const addChannel = async () => {
    if (!newChannelId.trim()) {
      toast({
        title: "Invalid Channel ID",
        description: "Please enter a valid YouTube channel ID",
        variant: "destructive"
      });
      return;
    }

    if (!validateChannelId(newChannelId)) {
      toast({
        title: "Invalid Channel ID Format",
        description: "Channel ID should be 24 characters long and start with 'UC'",
        variant: "destructive"
      });
      return;
    }

    setAdding(true);
    try {
      const channelUrl = `https://youtube.com/channel/${newChannelId.trim()}`;
      const channelName = `Channel ${newChannelId.substring(0, 8)}...`; // Simplified for now

      const { data, error } = await supabase
        .from('youtube_channels')
        .insert({
          customer_id: customerId,
          channel_url: channelUrl,
          channel_name: channelName,
          channel_id: newChannelId.trim(),
          subscriber_count: 0,
          active_status: true,
          articles_generated: 0
        })
        .select()
        .single();

      if (error) throw error;

      setChannels([data, ...channels]);
      setNewChannelId('');
      
      toast({
        title: "Channel added successfully!",
        description: "Your new channel will start generating content soon.",
      });

      // TODO: Send to Airtable and trigger ActivePieces workflow
      await addChannelToAirtable(data);
      
      if (onStatsUpdate) onStatsUpdate();

    } catch (error: any) {
      console.error('Error adding channel:', error);
      toast({
        title: "Error adding channel",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setAdding(false);
    }
  };

  const addChannelToAirtable = async (channel: YouTubeChannel) => {
    // TODO: Implement Airtable integration
    console.log('Adding channel to Airtable:', channel);
  };

  const toggleChannel = async (channelId: string, active: boolean) => {
    try {
      const { error } = await supabase
        .from('youtube_channels')
        .update({ active_status: active })
        .eq('id', channelId);

      if (error) throw error;

      setChannels(channels.map(ch => 
        ch.id === channelId ? { ...ch, active_status: active } : ch
      ));

      toast({
        title: active ? "Channel activated" : "Channel paused",
        description: active 
          ? "Content generation resumed for this channel" 
          : "Content generation paused for this channel",
      });

      if (onStatsUpdate) onStatsUpdate();

    } catch (error: any) {
      console.error('Error toggling channel:', error);
      toast({
        title: "Error updating channel",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const removeChannel = async (channelId: string) => {
    try {
      const { error } = await supabase
        .from('youtube_channels')
        .delete()
        .eq('id', channelId);

      if (error) throw error;

      setChannels(channels.filter(ch => ch.id !== channelId));
      
      toast({
        title: "Channel removed",
        description: "Channel has been removed from your content sources",
      });

      if (onStatsUpdate) onStatsUpdate();

    } catch (error: any) {
      console.error('Error removing channel:', error);
      toast({
        title: "Error removing channel",
        description: error.message,
        variant: "destructive"
      });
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
      {/* Add Channel Form */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Add YouTube Channel</CardTitle>
          <CardDescription className="text-gray-300">
            Add a YouTube channel to generate content from
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Label htmlFor="channelId" className="text-white">YouTube Channel ID</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-auto p-1 text-gray-400 hover:text-white">
                    <HelpCircle className="w-4 h-4" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80 bg-white border border-gray-200 shadow-lg">
                  <div className="space-y-3">
                    <h4 className="font-medium text-gray-900">How to find your YouTube Channel ID</h4>
                    <p className="text-sm text-gray-600">
                      Follow the steps shown in this guide:
                    </p>
                    <div className="bg-gray-50 rounded-lg p-3">
                      <video 
                        src="/how-to-find-channel-id.mp4"
                        controls
                        className="w-full rounded"
                        style={{ maxHeight: '200px' }}
                      >
                        Your browser does not support the video tag.
                      </video>
                    </div>
                    <p className="text-xs text-gray-500">
                      Channel IDs start with "UC" and are 24 characters long
                    </p>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
            <Input
              id="channelId"
              value={newChannelId}
              onChange={(e) => setNewChannelId(e.target.value)}
              placeholder="UCxxxxxxxxxxxxxxxxxx (24 characters starting with UC)"
              className="bg-white/10 border-white/20 text-white placeholder-gray-400"
            />
          </div>
          <Button 
            onClick={addChannel}
            disabled={adding}
            className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600"
          >
            {adding && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            <Plus className="w-4 h-4 mr-2" />
            Add Channel
          </Button>
        </CardContent>
      </Card>

      {/* Channels List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {channels.map((channel) => (
          <Card key={channel.id} className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Youtube className="w-5 h-5 text-red-500" />
                  <CardTitle className="text-white text-sm">{channel.channel_name}</CardTitle>
                </div>
                <Switch
                  checked={channel.active_status}
                  onCheckedChange={(checked) => toggleChannel(channel.id, checked)}
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-300">Articles Generated</span>
                  <span className="text-white font-medium">{channel.articles_generated}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-300">Status</span>
                  <span className={`px-2 py-1 rounded text-xs ${
                    channel.active_status 
                      ? 'bg-green-500/20 text-green-400' 
                      : 'bg-gray-500/20 text-gray-400'
                  }`}>
                    {channel.active_status ? 'Active' : 'Paused'}
                  </span>
                </div>
              </div>
              
              <Button 
                onClick={() => removeChannel(channel.id)}
                variant="outline"
                size="sm"
                className="w-full bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Remove
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {channels.length === 0 && (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="text-center py-8">
            <Youtube className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-white text-lg font-medium mb-2">No channels added yet</h3>
            <p className="text-gray-300 mb-4">
              Add your first YouTube channel to start generating content automatically
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ChannelManager;
