
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Youtube, ExternalLink } from 'lucide-react';

interface Channel {
  id: string;
  channel_name: string;
  channel_url: string;
  monitoring_enabled: boolean;
  subscriber_count: number;
  articles_generated: number;
  last_checked_at: string;
  active_status: boolean;
}

interface ChannelsTabProps {
  channelsData: Channel[] | undefined;
  channelsLoading: boolean;
}

export const ChannelsTab = ({ channelsData, channelsLoading }: ChannelsTabProps) => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">Active YouTube Channels</CardTitle>
        <CardDescription className="text-gray-300">
          Channels being monitored for new content
        </CardDescription>
      </CardHeader>
      <CardContent>
        {channelsLoading ? (
          <div className="text-center py-8 text-gray-400">Loading channels...</div>
        ) : channelsData && channelsData.length > 0 ? (
          <>
            {console.log('🔍 Channels data:', channelsData)}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
              {channelsData.map((channel) => (
                <div
                  key={channel.id}
                  className="p-4 bg-white/5 rounded-lg border border-white/10 h-full flex flex-col"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Youtube className="w-4 h-4 text-red-500" />
                      <h3 className="text-white font-medium">{channel.channel_name}</h3>
                    </div>
                    <Badge variant={channel.monitoring_enabled ? "default" : "secondary"}>
                      {channel.monitoring_enabled ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <a 
                    href={channel.channel_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-white hover:text-gray-300 text-sm mb-2 transition-colors underline"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Visit YouTube Channel
                  </a>
                  <p className="text-gray-400 text-sm mb-2">
                    Subscribers: {channel.subscriber_count?.toLocaleString() || 'Unknown'}
                  </p>
                  <p className="text-gray-400 text-sm">
                    Articles Generated: {channel.articles_generated || 0}
                  </p>
                  <p className="text-gray-400 text-sm">
                    Last Checked: {channel.last_checked_at ? new Date(channel.last_checked_at).toLocaleString() : 'Never'}
                  </p>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="text-center py-8 text-gray-400">No active channels</div>
        )}
      </CardContent>
    </Card>
  );
};
