
import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Youtube, Users, FileText, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface ChannelStatus {
  id: string;
  channel_name: string;
  active_status: boolean;
  articles_generated: number;
  last_checked_at: string;
  subscriber_count: number;
}

interface ArticleGenerationStatusProps {
  customerId: string;
  refreshTrigger?: number;
}

const ArticleGenerationStatus: React.FC<ArticleGenerationStatusProps> = ({ 
  customerId, 
  refreshTrigger 
}) => {
  const [channels, setChannels] = useState<ChannelStatus[]>([]);
  const [totalArticles, setTotalArticles] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadChannelStatus();
  }, [customerId, refreshTrigger]);

  const loadChannelStatus = async () => {
    try {
      // Get channel information
      const { data: channelsData, error: channelsError } = await supabase
        .from('youtube_channels')
        .select('*')
        .eq('user_id', customerId)
        .order('created_at', { ascending: false });

      if (channelsError) throw channelsError;

      // Get total articles count
      const { count: articlesCount, error: articlesError } = await supabase
        .from('articles')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', customerId);

      if (articlesError) throw articlesError;

      setChannels(channelsData || []);
      setTotalArticles(articlesCount || 0);
    } catch (error) {
      console.error('Error loading channel status:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatSubscriberCount = (count: number) => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`;
    } else if (count >= 1000) {
      return `${(count / 1000).toFixed(0)}K`;
    }
    return count.toString();
  };

  const formatLastChecked = (dateString: string) => {
    if (!dateString) return 'Never';
    
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid date';
    
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    
    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${Math.floor(diffHours / 24)}d ago`;
  };

  if (loading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="text-center text-gray-400">Loading channel status...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Youtube className="w-5 h-5 mr-2 text-red-500" />
          Channel Status & Article Generation
        </CardTitle>
        <CardDescription className="text-gray-300">
          Overview of your YouTube channels and article generation progress
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Summary Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          <div className="bg-white/5 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-white">{channels.length}</div>
            <div className="text-xs text-gray-400">YouTube Channels</div>
          </div>
          <div className="bg-white/5 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-white">{totalArticles}</div>
            <div className="text-xs text-gray-400">Total Articles</div>
          </div>
          <div className="bg-white/5 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-white">
              {channels.filter(ch => ch.active_status).length}
            </div>
            <div className="text-xs text-gray-400">Active Channels</div>
          </div>
        </div>

        {/* Channel List */}
        <div className="space-y-3">
          <h4 className="text-white font-medium">Your Channels</h4>
          {channels.length === 0 ? (
            <div className="text-center py-6 text-gray-400">
              <Youtube className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No YouTube channels added yet</p>
              <p className="text-sm">Add channels to start generating articles</p>
            </div>
          ) : (
            <div className="space-y-2">
              {channels.map((channel) => (
                <div
                  key={channel.id}
                  className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10"
                >
                  <div className="flex items-center space-x-3 flex-1">
                    <Youtube className="w-4 h-4 text-red-500 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-medium truncate">{channel.channel_name}</p>
                      <div className="flex items-center space-x-3 text-xs text-gray-400">
                        <span className="flex items-center">
                          <Users className="w-3 h-3 mr-1" />
                          {formatSubscriberCount(channel.subscriber_count)}
                        </span>
                        <span className="flex items-center">
                          <FileText className="w-3 h-3 mr-1" />
                          {channel.articles_generated} articles
                        </span>
                        <span className="flex items-center">
                          <Clock className="w-3 h-3 mr-1" />
                          {formatLastChecked(channel.last_checked_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge
                      className={`text-xs ${
                        channel.active_status
                          ? 'bg-green-500/20 text-green-400 border-green-500/20'
                          : 'bg-gray-500/20 text-gray-400 border-gray-500/20'
                      }`}
                    >
                      {channel.active_status ? (
                        <>
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Active
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-3 h-3 mr-1" />
                          Inactive
                        </>
                      )}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default ArticleGenerationStatus;
