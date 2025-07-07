
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Youtube, Trash2, ExternalLink, Users, Video } from 'lucide-react';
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
  video_count?: number; // Optional for future use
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
    // Try multiple YouTube thumbnail URL formats
    return `https://yt3.googleusercontent.com/ytc/${channelId}=s800-c-k-c0x00ffffff-no-rj`;
  };

  // Fallback URLs to try if main thumbnail fails
  const getFallbackThumbnailUrls = (channelId: string) => [
    `https://yt3.googleusercontent.com/ytc/${channelId}=s800-c-k-c0x00ffffff-no-rj`,
    `https://yt3.googleusercontent.com/${channelId}=s800-c-k-c0x00ffffff-no-rj`,
    `https://yt3.ggpht.com/ytc/${channelId}=s800-c-k-c0x00ffffff-no-rj`,
    `https://yt3.ggpht.com/a/${channelId}=s800-c-k-c0x00ffffff-no-rj`,
    `https://yt3.ggpht.com/channels/${channelId}/profile.jpg`
  ];

  // Format numbers for display
  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 flex-1">
            <Avatar className="w-10 h-10">
              <AvatarImage 
                src={getThumbnailUrl(channel.channel_id)} 
                alt={`${channel.channel_name} icon`}
                onError={(e) => {
                  // Try fallback URLs
                  const fallbackUrls = getFallbackThumbnailUrls(channel.channel_id);
                  const currentSrc = e.currentTarget.src;
                  const currentIndex = fallbackUrls.findIndex(url => url === currentSrc);
                  
                  if (currentIndex < fallbackUrls.length - 1) {
                    e.currentTarget.src = fallbackUrls[currentIndex + 1];
                  } else {
                    // All fallbacks failed, hide image
                    e.currentTarget.style.display = 'none';
                  }
                }}
              />
              <AvatarFallback className="bg-red-500/20">
                <Youtube className="w-5 h-5 text-red-500" />
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <Youtube className="w-4 h-4 text-red-500 flex-shrink-0" />
                <CardTitle className="text-white text-base leading-tight break-words">
                  {channel.channel_name}
                </CardTitle>
              </div>
            </div>
          </div>
          <Switch
            checked={channel.active_status}
            onCheckedChange={handleToggle}
            className="ml-2"
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-0">
        {/* Channel Stats */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-2 text-gray-300">
              <Users className="w-4 h-4" />
              <span>Subscribers:</span>
            </div>
            <span className="text-white font-medium">
              {channel.subscriber_count ? formatNumber(channel.subscriber_count) : 'Unknown'}
            </span>
          </div>
          
          {channel.video_count && (
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center space-x-2 text-gray-300">
                <Video className="w-4 h-4" />
                <span>Videos:</span>
              </div>
              <span className="text-white font-medium">
                {formatNumber(channel.video_count)}
              </span>
            </div>
          )}
          
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-300">Articles Generated</span>
            <span className="text-white font-medium">{channel.articles_generated}</span>
          </div>
          
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-300">Status</span>
            <span className={`px-2 py-1 rounded text-xs ${
              channel.active_status 
                ? 'bg-green-500/20 text-green-400' 
                : 'bg-gray-500/20 text-black'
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
