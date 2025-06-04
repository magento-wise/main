
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { Loader2, Plus, Youtube } from 'lucide-react';
import ChannelHelp from './ChannelHelp';

interface AddChannelFormProps {
  customerId: string;
  onChannelAdded: () => void;
}

const AddChannelForm: React.FC<AddChannelFormProps> = ({ customerId, onChannelAdded }) => {
  const [channelId, setChannelId] = useState('');
  const [loading, setLoading] = useState(false);

  const validateChannelId = (id: string): boolean => {
    // YouTube channel IDs are exactly 24 characters and start with 'UC'
    return /^UC[a-zA-Z0-9_-]{22}$/.test(id);
  };

  const fetchChannelInfo = async (channelId: string) => {
    try {
      // Try to fetch channel info from YouTube Data API
      // For now, we'll generate a more readable name from the channel ID
      // In a real implementation, you'd use the YouTube Data API here
      const channelName = `Channel ${channelId.substring(0, 8)}`;
      
      return {
        channelName,
        subscriberCount: 0 // Would be fetched from API
      };
    } catch (error) {
      console.error('Error fetching channel info:', error);
      return {
        channelName: `Channel ${channelId.substring(0, 8)}`,
        subscriberCount: 0
      };
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!channelId.trim()) {
      toast({
        title: "Channel ID Required",
        description: "Please enter a YouTube channel ID",
        variant: "destructive"
      });
      return;
    }

    if (!validateChannelId(channelId.trim())) {
      toast({
        title: "Invalid Channel ID",
        description: "YouTube channel IDs must be 24 characters long and start with 'UC'",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      const trimmedChannelId = channelId.trim();

      // Check if channel already exists
      const { data: existingChannel } = await supabase
        .from('youtube_channels')
        .select('id')
        .eq('customer_id', customerId)
        .eq('channel_id', trimmedChannelId)
        .single();

      if (existingChannel) {
        throw new Error('This channel has already been added');
      }

      // Fetch channel information
      const channelInfo = await fetchChannelInfo(trimmedChannelId);

      // Create channel URL from ID for storage
      const channelUrl = `https://www.youtube.com/channel/${trimmedChannelId}`;

      // Add channel to database
      const { error } = await supabase
        .from('youtube_channels')
        .insert({
          customer_id: customerId,
          channel_url: channelUrl,
          channel_id: trimmedChannelId,
          channel_name: channelInfo.channelName,
          subscriber_count: channelInfo.subscriberCount,
          active_status: true,
          articles_generated: 0
        });

      if (error) throw error;

      toast({
        title: "Channel Added",
        description: `${channelInfo.channelName} has been added to your content sources`,
      });

      setChannelId('');
      onChannelAdded();

    } catch (error: any) {
      console.error('Error adding channel:', error);
      toast({
        title: "Error adding channel",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Plus className="w-5 h-5 mr-2" />
          Add YouTube Channel
        </CardTitle>
        <CardDescription className="text-gray-300">
          Add a YouTube channel by entering its Channel ID
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="channel-id" className="text-white">
              YouTube Channel ID
            </Label>
            <div className="flex gap-2">
              <Input
                id="channel-id"
                type="text"
                placeholder="UCxxxxxxxxxxxxxxxxxx (24 characters starting with UC)"
                value={channelId}
                onChange={(e) => setChannelId(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder-gray-400 flex-1"
                disabled={loading}
                maxLength={24}
              />
              <Button 
                type="submit" 
                disabled={loading}
                className="bg-red-600 hover:bg-red-700 text-white px-6"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Youtube className="w-4 h-4 mr-2" />
                    Add
                  </>
                )}
              </Button>
            </div>
            <p className="text-xs text-gray-400">
              Channel IDs are 24 characters long and start with "UC"
            </p>
          </div>
        </form>

        <ChannelHelp />
      </CardContent>
    </Card>
  );
};

export default AddChannelForm;
