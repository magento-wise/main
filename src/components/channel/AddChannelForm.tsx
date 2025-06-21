
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { Loader2, Plus, Youtube } from 'lucide-react';
import ChannelHelp from './ChannelHelp';
import ChannelValidation, { validateChannelId } from './ChannelValidation';

interface AddChannelFormProps {
  customerId: string;
  onChannelAdded: () => void;
}

const AddChannelForm: React.FC<AddChannelFormProps> = ({ customerId, onChannelAdded }) => {
  const [channelId, setChannelId] = useState('');
  const [loading, setLoading] = useState(false);
  const [showValidation, setShowValidation] = useState(false);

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

  const handleChannelIdChange = (value: string) => {
    setChannelId(value);
    setShowValidation(value.length > 0);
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

    // Validate channel ID format
    const validation = validateChannelId(channelId);
    if (!validation.isValid) {
      toast({
        title: "Invalid Channel ID",
        description: validation.error,
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      const trimmedChannelId = channelId.trim();

      // Check if channel already exists
      const { data: existingChannel, error: checkError } = await supabase
        .from('youtube_channels')
        .select('id, channel_name')
        .eq('customer_id', customerId)
        .eq('channel_id', trimmedChannelId)
        .single();

      if (checkError && checkError.code !== 'PGRST116') {
        throw checkError;
      }

      if (existingChannel) {
        toast({
          title: "Channel Already Added",
          description: `This channel (${existingChannel.channel_name}) has already been added to your account`,
          variant: "destructive"
        });
        return;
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
        title: "Channel Added Successfully",
        description: `${channelInfo.channelName} has been added to your content sources`,
      });

      setChannelId('');
      setShowValidation(false);
      onChannelAdded();

    } catch (error: any) {
      console.error('Error adding channel:', error);
      
      let errorMessage = 'Failed to add channel';
      if (error.message?.includes('duplicate key')) {
        errorMessage = 'This channel has already been added';
      } else if (error.message?.includes('network')) {
        errorMessage = 'Network error. Please check your connection and try again';
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast({
        title: "Error Adding Channel",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const validation = channelId ? validateChannelId(channelId) : { isValid: false };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Plus className="w-5 h-5 mr-2" />
          Add YouTube Channel
        </CardTitle>
        <CardDescription className="text-gray-300">
          Add a YouTube channel by entering its Channel ID. Make sure to use the correct 24-character channel ID format.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="channel-id" className="text-white">
              YouTube Channel ID
            </Label>
            <div className="flex gap-2">
              <div className="flex-1 space-y-2">
                <Input
                  id="channel-id"
                  type="text"
                  placeholder="UCxxxxxxxxxxxxxxxxxx (24 characters starting with UC)"
                  value={channelId}
                  onChange={(e) => handleChannelIdChange(e.target.value)}
                  className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                  disabled={loading}
                  maxLength={24}
                />
                <ChannelValidation channelId={channelId} showValidation={showValidation} />
              </div>
              <Button 
                type="submit" 
                disabled={loading || !validation.isValid}
                className="bg-red-600 hover:bg-red-700 text-white px-6 shrink-0"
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
              Channel IDs are exactly 24 characters long and start with "UC". Example: UCbNIC-svDbtUOH2qsLnPQPg
            </p>
          </div>
        </form>

        <ChannelHelp />
      </CardContent>
    </Card>
  );
};

export default AddChannelForm;
