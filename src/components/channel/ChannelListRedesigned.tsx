import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Youtube, Grid3X3, List, RefreshCw, Search, Filter } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import ChannelCardRedesigned from './ChannelCardRedesigned';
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
  customer_id: string;
}

interface ChannelListRedesignedProps {
  channels: YouTubeChannel[];
  onChannelToggle: (channelId: string, active: boolean) => void;
  onChannelRemove: (channelId: string) => void;
  onChannelsUpdated?: () => void;
}

const ChannelListRedesigned = ({ 
  channels, 
  onChannelToggle, 
  onChannelRemove, 
  onChannelsUpdated 
}: ChannelListRedesignedProps) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isSyncing, setIsSyncing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused'>('all');

  // Filter channels based on search and status
  const filteredChannels = channels.filter(channel => {
    const matchesSearch = channel.channel_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         (channel.channel_title?.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'active' && channel.active_status) ||
                         (statusFilter === 'paused' && !channel.active_status);
    
    return matchesSearch && matchesStatus;
  });

  // Get top performer (channel with most articles)
  const topPerformer = channels.reduce((top, current) => 
    current.articles_generated > (top?.articles_generated || 0) ? current : top
  , null as YouTubeChannel | null);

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
      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: { 
          action: 'sync_channels',
          customerId: channels[0].customer_id 
        }
      });

      if (error) {
        throw error;
      }

      toast({
        title: "Channels synced successfully!",
        description: `Updated ${channels.length} channels with latest data`,
      });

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
          customerId={channels[0].customer_id}
          onRefresh={() => {
            if (onChannelsUpdated) {
              onChannelsUpdated();
            }
          }}
        />
      )}
      
      {/* Header with Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex-1">
          <h2 className="text-xl lg:text-2xl font-bold text-white mb-2 flex items-center">
            <Youtube className="w-5 h-5 lg:w-6 lg:h-6 mr-3 text-red-500" />
            YouTube Channels ({filteredChannels.length})
          </h2>
          <p className="text-base lg:text-lg text-gray-300">
            Manage your active YouTube channels and their content generation
          </p>
        </div>
        
        <div className="flex items-center gap-3">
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
                Sync All
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Search and Filter Controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Search channels..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-white/5 border-white/10 text-white placeholder-gray-400"
          />
        </div>
        
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'paused')}
            className="bg-white/5 border border-white/10 rounded-md px-3 py-2 text-white text-sm"
          >
            <option value="all">All Channels</option>
            <option value="active">Active Only</option>
            <option value="paused">Paused Only</option>
          </select>
        </div>

        {/* View Toggle */}
        <div className="flex items-center bg-white/5 rounded-lg p-1">
          <Button
            variant={viewMode === 'grid' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('grid')}
            className={`px-3 py-2 text-sm ${viewMode === 'grid' 
              ? 'bg-blue-600 text-white' 
              : 'text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <Grid3X3 className="w-4 h-4 mr-1" />
            Grid
          </Button>
          <Button
            variant={viewMode === 'list' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('list')}
            className={`px-3 py-2 text-sm ${viewMode === 'list' 
              ? 'bg-blue-600 text-white' 
              : 'text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <List className="w-4 h-4 mr-1" />
            List
          </Button>
        </div>
      </div>
      
      {/* Results Info */}
      {searchQuery && (
        <div className="text-sm text-gray-400">
          {filteredChannels.length === 0 
            ? `No channels found matching "${searchQuery}"`
            : `Showing ${filteredChannels.length} of ${channels.length} channels`
          }
        </div>
      )}

      {/* Channels Display */}
      {filteredChannels.length === 0 ? (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="text-center py-8">
            <div className="text-gray-400 mb-4">
              {searchQuery ? 'No channels match your search' : 'No channels match your filter'}
            </div>
            {searchQuery && (
              <Button 
                variant="outline" 
                onClick={() => setSearchQuery('')}
                className="text-white border-white/20"
              >
                Clear Search
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredChannels.map((channel) => (
                <div key={channel.id} className="relative">
                  {/* Top Performer Badge */}
                  {topPerformer && channel.id === topPerformer.id && channel.articles_generated > 5 && (
                    <div className="absolute -top-2 -right-2 z-10">
                      <div className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-xs px-2 py-1 rounded-full font-medium shadow-lg">
                        🔥 Top Performer
                      </div>
                    </div>
                  )}
                  
                  <ChannelCardRedesigned
                    channel={channel}
                    onToggle={onChannelToggle}
                    onRemove={onChannelRemove}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredChannels.map((channel) => (
                <ChannelListItem
                  key={channel.id}
                  channel={channel}
                  onToggle={onChannelToggle}
                  onRemove={onChannelRemove}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ChannelListRedesigned;