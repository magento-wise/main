
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Youtube, Trash2, ExternalLink } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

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

interface ChannelCardProps {
  channel: YouTubeChannel;
  onToggle: (channelId: string, active: boolean) => void;
  onRemove: (channelId: string) => void;
}

const ChannelCard = ({ channel, onToggle, onRemove }: ChannelCardProps) => {
  const handleToggle = async (checked: boolean) => {
    try {
      const { supabase } = await import('@/integrations/supabase/client');
      
      const { error } = await supabase
        .from('youtube_channels')
        .update({ active_status: checked })
        .eq('id', channel.id);

      if (error) throw error;

      onToggle(channel.id, checked);

      toast({
        title: checked ? "Channel activated" : "Channel paused",
        description: checked 
          ? "Content generation resumed for this channel" 
          : "Content generation paused for this channel",
      });

    } catch (error: any) {
      console.error('Error toggling channel:', error);
      toast({
        title: "Error updating channel",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleRemove = async () => {
    try {
      const { supabase } = await import('@/integrations/supabase/client');
      
      const { error } = await supabase
        .from('youtube_channels')
        .delete()
        .eq('id', channel.id);

      if (error) throw error;

      onRemove(channel.id);
      
      toast({
        title: "Channel removed",
        description: "Channel has been removed from your content sources",
      });

    } catch (error: any) {
      console.error('Error removing channel:', error);
      toast({
        title: "Error removing channel",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleVisitChannel = () => {
    window.open(channel.channel_url, '_blank');
  };

  // Generate YouTube thumbnail URL from channel ID
  const getThumbnailUrl = (channelId: string) => {
    return `https://yt3.ggpht.com/channels/${channelId}/profile.jpg`;
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Avatar className="w-8 h-8">
              <AvatarImage 
                src={getThumbnailUrl(channel.channel_id)} 
                alt={`${channel.channel_name} icon`}
                onError={(e) => {
                  // Fallback if thumbnail fails to load
                  e.currentTarget.style.display = 'none';
                }}
              />
              <AvatarFallback className="bg-red-500/20">
                <Youtube className="w-4 h-4 text-red-500" />
              </AvatarFallback>
            </Avatar>
            <CardTitle className="text-white text-sm">{channel.channel_name}</CardTitle>
          </div>
          <Switch
            checked={channel.active_status}
            onCheckedChange={handleToggle}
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
        
        <div className="flex space-x-2">
          <Button
            onClick={handleVisitChannel}
            variant="outline"
            size="sm"
            className="flex-1 bg-white/5 border-white/20 text-white hover:bg-white/10"
            title={`Visit ${channel.channel_name} on YouTube`}
          >
            <ExternalLink className="w-4 h-4 mr-2" />
            Visit
          </Button>
          <Button 
            onClick={handleRemove}
            variant="outline"
            size="sm"
            className="flex-1 bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Remove
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default ChannelCard;
