import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Youtube, 
  Users, 
  AlertTriangle, 
  CheckCircle, 
  Plus,
  Eye,
  TrendingUp
} from 'lucide-react';
import { YouTubeChannelService, type PopularChannel, type ChannelMonitoringStats } from '@/services/YouTubeChannelService';
import { toast } from '@/hooks/use-toast';

const DuplicateChannelHandler = () => {
  const [channelUrl, setChannelUrl] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  // Get user's channels
  const { data: userChannels, refetch: refetchUserChannels } = useQuery({
    queryKey: ['user-channels'],
    queryFn: () => YouTubeChannelService.getUserChannels(),
    retry: false
  });

  // Get popular channels (monitored by multiple users)
  const { data: popularChannels, refetch: refetchPopularChannels } = useQuery({
    queryKey: ['popular-channels'],
    queryFn: () => YouTubeChannelService.getPopularChannels(),
    retry: false
  });

  const handleAddChannel = async () => {
    if (!channelUrl.trim()) {
      toast({
        title: "Error",
        description: "Please enter a YouTube channel URL",
        variant: "destructive"
      });
      return;
    }

    setIsAdding(true);
    try {
      // Extract channel ID from URL
      const channelId = YouTubeChannelService.extractChannelId(channelUrl);
      if (!channelId) {
        toast({
          title: "Invalid URL",
          description: "Please enter a valid YouTube channel URL",
          variant: "destructive"
        });
        return;
      }

      // Check if user already monitors this channel
      const isAlreadyMonitored = await YouTubeChannelService.isChannelMonitoredByUser(channelId);
      if (isAlreadyMonitored) {
        toast({
          title: "Channel Already Monitored",
          description: "You are already monitoring this channel",
          variant: "destructive"
        });
        return;
      }

      // Get channel monitoring stats
      const stats = await YouTubeChannelService.getChannelMonitoringStats(channelId);
      
      // Add channel safely
      const result = await YouTubeChannelService.addChannelSafely({
        channel_id: channelId,
        channel_name: `Channel ${channelId}`, // In real app, fetch from YouTube API
        channel_url: channelUrl,
        subscriber_count: 0,
        video_count: 0,
        view_count: 0
      });

      if (result.success) {
        toast({
          title: "Channel Added",
          description: result.message,
        });
        
        // Show monitoring stats if multiple users monitor this channel
        if (stats.total_monitors > 1) {
          toast({
            title: "Popular Channel",
            description: `${stats.total_monitors} users are monitoring this channel`,
          });
        }
        
        setChannelUrl('');
        refetchUserChannels();
        refetchPopularChannels();
      } else {
        toast({
          title: "Error",
          description: result.message,
          variant: "destructive"
        });
      }
    } catch (error: any) {
      console.error('Error adding channel:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to add channel",
        variant: "destructive"
      });
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Add Channel Section */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="flex items-center text-white">
            <Plus className="w-5 h-5 mr-2" />
            Add YouTube Channel
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="channel-url" className="text-white">YouTube Channel URL</Label>
            <Input
              id="channel-url"
              value={channelUrl}
              onChange={(e) => setChannelUrl(e.target.value)}
              placeholder="https://www.youtube.com/channel/UC..."
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
            />
          </div>
          
          <Button
            onClick={handleAddChannel}
            disabled={isAdding || !channelUrl.trim()}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isAdding ? (
              <>
                <Plus className="w-4 h-4 mr-2 animate-spin" />
                Adding...
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 mr-2" />
                Add Channel
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* User's Channels */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="flex items-center text-white">
            <Youtube className="w-5 h-5 mr-2" />
            Your Monitored Channels
          </CardTitle>
        </CardHeader>
        <CardContent>
          {userChannels && userChannels.length > 0 ? (
            <div className="space-y-3">
              {userChannels.map((channel) => (
                <div key={channel.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Youtube className="w-5 h-5 text-red-500" />
                    <div>
                      <p className="text-white font-medium">{channel.channel_name}</p>
                      <p className="text-gray-400 text-sm">{channel.channel_id}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="outline" className="bg-green-500/20 text-green-400">
                      {channel.monitoring_enabled ? 'Active' : 'Inactive'}
                    </Badge>
                    {channel.subscriber_count && (
                      <Badge variant="outline" className="bg-blue-500/20 text-blue-400">
                        {channel.subscriber_count.toLocaleString()} subs
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-center py-4">No channels monitored yet</p>
          )}
        </CardContent>
      </Card>

      {/* Popular Channels */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="flex items-center text-white">
            <TrendingUp className="w-5 h-5 mr-2" />
            Popular Channels (Multiple Users)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {popularChannels && popularChannels.length > 0 ? (
            <div className="space-y-3">
              {popularChannels.map((channel) => (
                <div key={channel.channel_id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Youtube className="w-5 h-5 text-red-500" />
                    <div>
                      <p className="text-white font-medium">{channel.channel_name}</p>
                      <p className="text-gray-400 text-sm">{channel.channel_id}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="outline" className="bg-purple-500/20 text-purple-400">
                      {channel.total_monitors} monitors
                    </Badge>
                    {channel.is_monitored_by_current_user && (
                      <Badge variant="outline" className="bg-green-500/20 text-green-400">
                        You monitor
                      </Badge>
                    )}
                    {channel.subscriber_count && (
                      <Badge variant="outline" className="bg-blue-500/20 text-blue-400">
                        {channel.subscriber_count.toLocaleString()} subs
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-center py-4">No popular channels found</p>
          )}
        </CardContent>
      </Card>

      {/* Information Alert */}
      <Alert className="border-blue-500 bg-blue-500/10">
        <Eye className="h-4 w-4 text-blue-400" />
        <AlertDescription className="text-blue-300">
          <strong>How it works:</strong> Multiple users can monitor the same YouTube channel. 
          Each user gets their own monitoring instance with individual settings. 
          The system prevents duplicate monitoring by the same user.
        </AlertDescription>
      </Alert>
    </div>
  );
};

export default DuplicateChannelHandler; 