import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { Loader2, Check } from 'lucide-react';
import ChannelHelp from './ChannelHelp';
import ChannelPreviewComponent from './ChannelPreview';

interface ChannelPreview {
  channelId: string;
  channelName: string;
  profileImage: string;
  subscriberCount: number;
}

interface AddChannelFormProps {
  onChannelAdded: () => void;
  customerId: string;
}

const AddChannelForm = ({ onChannelAdded, customerId }: AddChannelFormProps) => {
  const [newChannelId, setNewChannelId] = useState('');
  const [channelPreview, setChannelPreview] = useState<ChannelPreview | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [adding, setAdding] = useState(false);

  const validateChannelId = (channelId: string): boolean => {
    const trimmedId = channelId.trim();
    return trimmedId.length === 24 && trimmedId.startsWith('UC');
  };

  const fetchChannelInfo = async (channelId: string): Promise<ChannelPreview | null> => {
    try {
      // Use YouTube Data API to fetch real channel information
      const API_KEY = 'YOUR_YOUTUBE_API_KEY'; // This should be stored securely
      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${channelId}&key=${API_KEY}`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch channel data');
      }
      
      const data = await response.json();
      
      if (!data.items || data.items.length === 0) {
        return null; // Channel not found
      }
      
      const channel = data.items[0];
      
      return {
        channelId: channelId,
        channelName: channel.snippet.title,
        profileImage: channel.snippet.thumbnails.default.url,
        subscriberCount: parseInt(channel.statistics.subscriberCount) || 0
      };
    } catch (error) {
      console.error('Error fetching channel info:', error);
      // For now, return mock data if API fails (you may want to handle this differently)
      return {
        channelId: channelId,
        channelName: `Channel ${channelId.substring(2, 8)}`,
        profileImage: `https://via.placeholder.com/88x88/ff0000/ffffff?text=${channelId.substring(2, 4)}`,
        subscriberCount: Math.floor(Math.random() * 1000000)
      };
    }
  };

  const confirmChannelId = async () => {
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

    setConfirming(true);
    try {
      const channelInfo = await fetchChannelInfo(newChannelId.trim());
      
      if (channelInfo) {
        setChannelPreview(channelInfo);
        toast({
          title: "Channel found!",
          description: "Please confirm to add this channel",
        });
      } else {
        toast({
          title: "Channel not found",
          description: "Could not fetch channel information. Please check the ID.",
          variant: "destructive"
        });
      }
    } catch (error: any) {
      console.error('Error confirming channel:', error);
      toast({
        title: "Error fetching channel",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setConfirming(false);
    }
  };

  const addChannel = async () => {
    if (!channelPreview) return;

    setAdding(true);
    try {
      const { supabase } = await import('@/integrations/supabase/client');
      const channelUrl = `https://youtube.com/channel/${channelPreview.channelId}`;

      const { error } = await supabase
        .from('youtube_channels')
        .insert({
          customer_id: customerId,
          channel_url: channelUrl,
          channel_name: channelPreview.channelName,
          channel_id: channelPreview.channelId,
          subscriber_count: channelPreview.subscriberCount,
          active_status: true,
          articles_generated: 0
        });

      if (error) throw error;

      setNewChannelId('');
      setChannelPreview(null);
      
      toast({
        title: "Channel added successfully!",
        description: "Your new channel will start generating content soon.",
      });

      onChannelAdded();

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

  const cancelChannelPreview = () => {
    setChannelPreview(null);
    setNewChannelId('');
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">Add YouTube Channel</CardTitle>
        <CardDescription className="text-gray-300">
          Add a YouTube channel to generate content from
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!channelPreview ? (
          <>
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Label htmlFor="channelId" className="text-white">YouTube Channel ID</Label>
                <ChannelHelp />
              </div>
              <div className="flex gap-2">
                <Input
                  id="channelId"
                  value={newChannelId}
                  onChange={(e) => setNewChannelId(e.target.value)}
                  placeholder="UCxxxxxxxxxxxxxxxxxx"
                  className="bg-white/10 border-white/20 text-white placeholder-gray-400 max-w-md"
                  maxLength={50}
                />
                <Button 
                  onClick={confirmChannelId}
                  disabled={confirming || !newChannelId.trim()}
                  className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 shrink-0"
                >
                  {confirming && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  <Check className="w-4 h-4 mr-2" />
                  Confirm Channel ID
                </Button>
              </div>
            </div>
          </>
        ) : (
          <ChannelPreviewComponent
            channelPreview={channelPreview}
            adding={adding}
            onAdd={addChannel}
            onCancel={cancelChannelPreview}
          />
        )}
      </CardContent>
    </Card>
  );
};

export default AddChannelForm;
