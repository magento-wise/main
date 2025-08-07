
import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Youtube, Grid3X3, List, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import ChannelCard from './ChannelCard';
import ChannelListItem from './ChannelListItem';
import UnprocessedVideosSummary from './UnprocessedVideosSummary';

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
}

interface ChannelListProps {
  channels: YouTubeChannel[];
  onChannelToggle: (channelId: string, active: boolean) => void;
  onChannelRemove: (channelId: string) => void;
  onChannelsUpdated?: () => void;
}

const ChannelList = ({ channels, onChannelToggle, onChannelRemove, onChannelsUpdated }: ChannelListProps) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isSyncing, setIsSyncing] = useState(false);
  const [user, setUser] = useState<any>(null);

  // Get current user
  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    };
    getUser();
  }, []);

  const handleSyncChannels = async () => {
    if (channels.length === 0) {
      toast({
        title: "No channels to sync",
        description: "Add some YouTube channels first",
        variant: "destructive"
      });
      return;
    }

    setIsSyncing(true);
    
    try {
      // Use the first channel's user_id as customerId for consistency
      const customerId = channels[0]?.user_id;
      
      if (!customerId) {
        throw new Error('No customer ID available');
      }

      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: { 
          action: 'sync_channels',
          customerId: customerId,
          userId: customerId // Using customerId as userId for consistency
        }
      });

      if (error) {
        throw error;
      }

      toast({
        title: "Channels synced successfully!",
        description: `Updated ${channels.length} channels with latest data`,
      });

      // Trigger a refresh of the channels
      if (onChannelsUpdated) {
        onChannelsUpdated();
      }
    } catch (error: any) {
      console.error('Error syncing channels:', error);
      toast({
        title: "Sync failed",
        description: error.message || "Failed to sync channels",
        variant: "destructive"
      });
    } finally {
      setIsSyncing(false);
    }
  };

  if (channels.length === 0) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="text-center py-8">
          <Youtube className="w-12 h-12 lg:w-16 lg:h-16 text-gray-400 mx-auto mb-6" />
          <h3 className="text-white text-lg lg:text-xl font-medium mb-3">No channels added yet</h3>
          <p className="text-gray-300 text-base lg:text-lg mb-4">
            Add your first YouTube channel to start generating content automatically
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Unprocessed Videos Summary */}
      {channels.length > 0 && (
        <UnprocessedVideosSummary
          customerId={channels[0].user_id}
          onRefresh={() => {
            // Trigger a refresh of the channels
            if (onChannelsUpdated) {
              onChannelsUpdated();
            }
          }}
        />
      )}
      
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl lg:text-2xl font-bold text-white mb-3 flex items-center">
                <Youtube className="w-5 h-5 lg:w-6 lg:h-6 mr-3 text-red-500" />
                Approved YouTube Channels for Your Content
              </h2>
              <p className="text-base lg:text-lg text-gray-300">
                Manage your active YouTube channels and their content generation settings
              </p>
            </div>
            
            <Button
              onClick={handleSyncChannels}
              disabled={isSyncing || channels.length === 0}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isSyncing ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Syncing...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Sync Channels
                </>
              )}
            </Button>
          </div>
        </div>
        
        {/* View Toggle */}
        <div className="flex items-center bg-white/5 rounded-lg p-1.5">
          <Button
            variant={viewMode === 'grid' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('grid')}
            className={`px-4 py-2 text-base ${viewMode === 'grid' 
              ? 'bg-blue-600 text-white' 
              : 'text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <Grid3X3 className="w-5 h-5 mr-2" />
            Grid
          </Button>
          <Button
            variant={viewMode === 'list' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('list')}
            className={`px-4 py-2 text-base ${viewMode === 'list' 
              ? 'bg-blue-600 text-white' 
              : 'text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <List className="w-5 h-5 mr-2" />
            List
          </Button>
        </div>
      </div>
      
      {/* Channels Display */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 md:gap-6 lg:gap-8 items-start">
          {channels.map((channel) => (
            <ChannelCard
              key={channel.id}
              channel={channel}
              onToggle={onChannelToggle}
              onRemove={onChannelRemove}
              onChannelsUpdated={onChannelsUpdated}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-4 lg:space-y-5">
          {channels.map((channel) => (
            <ChannelListItem
              key={channel.id}
              channel={channel}
              onToggle={onChannelToggle}
              onRemove={onChannelRemove}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default ChannelList;
