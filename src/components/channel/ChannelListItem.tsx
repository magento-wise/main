import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Youtube, Trash2, ExternalLink, Users, Video, Calendar, AlertTriangle } from 'lucide-react';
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
  video_count?: number;
  avatar_url?: string;
  channel_title?: string;
  avatar_extracted_at?: string;
  processed_videos_count?: number;
  last_processed_at?: string;
  user_id: string;
  // New retry policy fields
  monitoring_status?: 'active' | 'error' | 'disabled';
  last_monitoring_error?: string;
  next_retry_at?: string;
  retry_attempts?: number;
}
interface ChannelListItemProps {
  channel: YouTubeChannel;
  onToggle: (channelId: string, active: boolean) => void;
  onRemove: (channelId: string) => void;
}
const ChannelListItem = ({
  channel,
  onToggle,
  onRemove
}: ChannelListItemProps) => {
  const handleToggle = async (checked: boolean) => {
    try {
      const {
        supabase
      } = await import('@/integrations/supabase/client');
      const {
        error
      } = await supabase.from('youtube_channels').update({
        active_status: checked
      }).eq('id', channel.id);
      if (error) throw error;
      onToggle(channel.id, checked);
      toast({
        title: checked ? "Channel activated" : "Channel paused",
        description: checked ? "Content generation resumed for this channel" : "Content generation paused for this channel"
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
      
      // Get current user from auth context
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        throw new Error('User not authenticated');
      }

      // Enhanced confirmation dialog
      const channelName = channel.channel_name || channel.channel_id || 'Unknown Channel';
      const confirmed = window.confirm(
        `Are you sure you want to remove "${channelName}"?\n\n` +
        `This will stop monitoring this channel for new videos. ` +
        `This action cannot be undone.`
      );

      if (!confirmed) {
        return;
      }

      // Debug: Log channel and user info
      console.log('🔍 Debug - Channel deletion attempt:', {
        channel_id: channel.id,
        channel_title: channel.channel_title,
        channel_name: channel.channel_name,
        user_id: user.id
      });

      // Verify channel exists and user owns it before deletion
      const { data: verifyChannel, error: verifyError } = await supabase
        .from('youtube_channels')
        .select('id, title, channel_id, user_id')
        .eq('id', channel.id)
        .eq('user_id', user.id) // Security: only user's own channels
        .single();
      
      console.log('🔍 Debug - Verification result:', { verifyChannel, verifyError });
      
      if (verifyError || !verifyChannel) {
        throw new Error('Channel not found or access denied');
      }

      // Use the simple deletion function
      const { data: deletionResult, error } = await supabase.rpc('simple_delete_channel', {
        p_channel_id: channel.id,
        p_user_id: user.id
      });

      if (error) throw error;

      if (!deletionResult?.success) {
        throw new Error(deletionResult?.error || 'Failed to delete channel');
      }

      // Success feedback
      onRemove(channel.id);
      toast({
        title: "Channel removed successfully",
        description: `"${deletionResult.channel_title || channelName}" has been removed from your account.`,
        duration: 4000
      });

      // Trigger a reload of channels to ensure consistency
      setTimeout(() => {
        if (onRemove) onRemove(channel.id);
      }, 500);

      // Optional: Track analytics
      console.log('Channel deleted successfully:', {
        channel_id: deletionResult.channel_id,
        title: deletionResult.channel_title
      });

    } catch (error: any) {
      console.error('Error removing channel:', error);
      
      // User-friendly error messages
      const errorMessage = error.message.includes('access denied') 
        ? 'You do not have permission to delete this channel'
        : error.message.includes('not found')
        ? 'Channel not found or already deleted'
        : `Failed to remove channel: ${error.message}`;
      
      toast({
        title: "Error removing channel",
        description: errorMessage,
        variant: "destructive",
        duration: 6000
      });
    }
  };
  const handleVisitChannel = () => {
    window.open(channel.channel_url, '_blank');
  };

  // Get channel avatar URL (prefer stored avatar_url, fallback to generated URL)
  const getAvatarUrl = () => {
    if (channel.avatar_url) {
      return channel.avatar_url;
    }
    // Fallback to YouTube thumbnail URL
    return `https://yt3.googleusercontent.com/ytc/${channel.channel_id}=s800-c-k-c0x00ffffff-no-rj`;
  };

  // Format numbers for display
  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };
  return <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-lg p-4 hover:border-white/20 transition-colors">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        {/* Avatar & Channel Info */}
        <div className="lg:col-span-4 flex items-center space-x-3">
          <Avatar className="w-12 h-12">
            <AvatarImage src={getAvatarUrl()} alt={`${channel.channel_name} icon`} onError={e => {
            console.error(`❌ Failed to load avatar for ${channel.channel_name}:`, getAvatarUrl());
            console.log('Channel data:', {
              name: channel.channel_name,
              id: channel.channel_id,
              avatar_url: channel.avatar_url,
              extracted_at: channel.avatar_extracted_at
            });
          }} />
            <AvatarFallback className="bg-red-500/20">
              <Youtube className="w-6 h-6 text-red-500" />
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Youtube className="w-4 h-4 text-red-500 flex-shrink-0" />
              <h3 className="text-white font-medium text-sm leading-tight break-words">
                {channel.channel_name}
              </h3>
            </div>
            <div className="flex items-center gap-1 text-xs text-gray-400 mt-1">
              <Calendar className="w-3 h-3" />
              {channel.created_at ? new Date(channel.created_at).toLocaleDateString() : 'Unknown'}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="lg:col-span-3 grid grid-cols-2 gap-2">
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 text-xs text-gray-400">
              <Users className="w-3 h-3" />
              <span>Subscribers</span>
            </div>
            <span className="text-white font-medium text-sm">
              {channel.subscriber_count ? formatNumber(channel.subscriber_count) : 'Unknown'}
            </span>
          </div>
          <div className="text-center">
            <div className="text-xs text-gray-400">Articles</div>
            <span className="text-white font-medium text-sm">{channel.articles_generated}</span>
          </div>
        </div>

        {/* Status */}
        <div className="lg:col-span-2 flex justify-center">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex items-center gap-2">
                  {/* Show status indicators based on monitoring status */}
                  {channel.monitoring_status === 'error' ? (
                    <AlertTriangle className="w-4 h-4 text-red-400 animate-pulse" />
                  ) : channel.active_status && channel.monitoring_status !== 'disabled' ? (
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" 
                         style={{
                           animation: 'pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite'
                         }} />
                  ) : null}
                  
                  <Badge className={`${
                    channel.monitoring_status === 'error' ? 
                      'bg-red-500/20 text-red-400 border-red-500/30' :
                    channel.active_status ? 
                      'bg-green-500/20 text-green-400 border-green-500/30' : 
                      'bg-gray-500/20 text-gray-400 border-gray-500/30'
                  }`}>
                    {channel.monitoring_status === 'error' ? 'Error' :
                     channel.active_status ? 'Active' : 'Paused'}
                  </Badge>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <div className="max-w-sm">
                  {channel.monitoring_status === 'error' ? (
                    <div>
                      <p className="font-semibold text-red-400">Monitoring Error</p>
                      <p className="text-sm">{channel.last_monitoring_error || 'An error occurred while monitoring this channel'}</p>
                      {channel.next_retry_at && (
                        <p className="text-xs text-gray-400 mt-1">
                          Next retry: {new Date(channel.next_retry_at).toLocaleString()}
                        </p>
                      )}
                      {channel.retry_attempts && channel.retry_attempts > 0 && (
                        <p className="text-xs text-gray-400">
                          Attempt {channel.retry_attempts + 1} of automatic retries
                        </p>
                      )}
                    </div>
                  ) : (
                    <p>{channel.active_status ? 'Monitoring active — scanning for new videos' : 'Monitoring paused'}</p>
                  )}
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        {/* Controls */}
        <div className="lg:col-span-3 flex items-center gap-2">
          <Switch checked={channel.active_status} onCheckedChange={handleToggle} className="flex-shrink-0 text-gray-600" />
          <Button onClick={handleVisitChannel} variant="outline" size="sm" className="flex-1 bg-white/5 border-white/20 text-white hover:bg-white/10" title={`Visit ${channel.channel_name} on YouTube`}>
            <ExternalLink className="w-3 h-3 mr-1" />
            Visit
          </Button>
          <Button onClick={handleRemove} variant="outline" size="sm" className="bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20 w-8 h-8 p-0" title="Remove Channel">
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>;
};
export default ChannelListItem;