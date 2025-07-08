
import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Youtube, Grid3X3, List } from 'lucide-react';
import ChannelCard from './ChannelCard';
import ChannelListItem from './ChannelListItem';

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

interface ChannelListProps {
  channels: YouTubeChannel[];
  onChannelToggle: (channelId: string, active: boolean) => void;
  onChannelRemove: (channelId: string) => void;
}

const ChannelList = ({ channels, onChannelToggle, onChannelRemove }: ChannelListProps) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  if (channels.length === 0) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="text-center py-8">
          <Youtube className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-white text-lg font-medium mb-2">No channels added yet</h3>
          <p className="text-gray-300 mb-4">
            Add your first YouTube channel to start generating content automatically
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2 flex items-center">
            <Youtube className="w-6 h-6 mr-2 text-red-500" />
            Approved YouTube Channels for Your Content
          </h2>
          <p className="text-gray-300">
            Manage your active YouTube channels and their content generation settings
          </p>
        </div>
        
        {/* View Toggle */}
        <div className="flex items-center bg-white/5 rounded-lg p-1">
          <Button
            variant={viewMode === 'grid' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('grid')}
            className={viewMode === 'grid' 
              ? 'bg-blue-600 text-white' 
              : 'text-gray-400 hover:text-white hover:bg-white/10'
            }
          >
            <Grid3X3 className="w-4 h-4 mr-1" />
            Grid
          </Button>
          <Button
            variant={viewMode === 'list' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('list')}
            className={viewMode === 'list' 
              ? 'bg-blue-600 text-white' 
              : 'text-gray-400 hover:text-white hover:bg-white/10'
            }
          >
            <List className="w-4 h-4 mr-1" />
            List
          </Button>
        </div>
      </div>
      
      {/* Channels Display */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {channels.map((channel) => (
            <ChannelCard
              key={channel.id}
              channel={channel}
              onToggle={onChannelToggle}
              onRemove={onChannelRemove}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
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
