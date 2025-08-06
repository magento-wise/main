import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, RefreshCw, AlertTriangle, CheckCircle, Clock, Youtube, Eye, Play, Pause, AlertCircle, Wifi, WifiOff } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface ChannelData {
  id: string;
  channel_name: string;
  channel_id: string;
  channel_url: string;
  active_status: boolean;
  monitoring_enabled: boolean;
  monitoring_status: string | null;
  last_checked_at: string | null;
  last_scan_at: string | null;
  scan_completed_at: string | null;
  last_scanned_at: string | null;
  scan_started_at: string | null;
  last_video_processed: string | null;
  last_monitoring_error: string | null;
  articles_generated: number | null;
  subscriber_count: number | null;
  video_count: number | null;
  min_views_threshold: number | null;
  processing_priority: number | null;
  retry_attempts: number | null;
  next_retry_at: string | null;
  next_scan_at: string | null;
  created_at: string;
}

interface PreviewStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  generating: number;
  completed: number;
}

export const YouTubeChannelMonitoringTable: React.FC = () => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState(new Date());
  const [channels, setChannels] = useState<ChannelData[]>([]);
  const [previewStats, setPreviewStats] = useState<Record<string, PreviewStats>>({});

  const fetchChannelsAndStats = async () => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      // Get customer_id for the current user
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id, user_id')
        .eq('user_id', user.id)
        .single();

      if (customerError) {
        console.error('Error fetching customer:', customerError);
        return;
      }

      // Fetch YouTube channels with additional scan data
      const { data: channelsData, error: channelsError } = await supabase
        .from('youtube_channels')
        .select(`
          *,
          scan_completed_at,
          last_scanned_at,
          scan_started_at
        `)
        .eq('user_id', customer.user_id)
        .order('created_at', { ascending: false });

      if (channelsError) {
        console.error('Error fetching channels:', channelsError);
      }

      if (channelsData) {
        setChannels(channelsData);

        // Fetch preview stats for each channel
        const statsPromises = channelsData.map(async (channel) => {
          const { data: previews, error: previewsError } = await supabase
            .from('article_previews')
            .select('status')
            .eq('user_id', customer.user_id)
            .eq('channel_name', channel.channel_name);

          if (previewsError) {
            console.error('Error fetching previews for channel:', channel.channel_name, previewsError);
            return { channelId: channel.id, stats: { total: 0, pending: 0, approved: 0, rejected: 0, generating: 0, completed: 0 } };
          }

          const stats = {
            total: previews?.length || 0,
            pending: previews?.filter(p => p.status === 'pending').length || 0,
            approved: previews?.filter(p => p.status === 'approved').length || 0,
            rejected: previews?.filter(p => p.status === 'rejected').length || 0,
            generating: previews?.filter(p => p.status === 'generating').length || 0,
            completed: previews?.filter(p => p.status === 'completed').length || 0,
          };

          return { channelId: channel.id, stats };
        });

        const statsResults = await Promise.all(statsPromises);
        const statsMap: Record<string, PreviewStats> = {};
        statsResults.forEach(result => {
          statsMap[result.channelId] = result.stats;
        });
        setPreviewStats(statsMap);
      }

      setLastChecked(new Date());
    } catch (error) {
      console.error('Error fetching channels and stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchChannelsAndStats();
    const interval = setInterval(fetchChannelsAndStats, 30000); // Update every 30 seconds
    return () => clearInterval(interval);
  }, [user?.id]);

  const formatTime = (dateString: string | null) => {
    if (!dateString) return 'Never';
    const date = new Date(dateString);
    return date.toLocaleTimeString('he-IL', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
  };

  const getLastScanTime = (channel: ChannelData): string | null => {
    // Try to find the most recent scan timestamp from available fields
    const timestamps = [
      channel.scan_completed_at,
      channel.last_scanned_at,
      channel.last_scan_at,
      channel.last_checked_at
    ].filter(Boolean);
    
    if (timestamps.length === 0) return null;
    
    // Return the most recent timestamp
    return timestamps.reduce((latest, current) => {
      const latestDate = new Date(latest || 0);
      const currentDate = new Date(current || 0);
      return currentDate > latestDate ? current : latest;
    });
  };

  const getScanStatus = (channel: ChannelData): string | null => {
    // Check if scan is currently in progress
    if (channel.scan_started_at && !channel.scan_completed_at) {
      return 'Scanning';
    }
    
    // Check if scan was completed recently
    if (channel.scan_completed_at) {
      const completedTime = new Date(channel.scan_completed_at);
      const now = new Date();
      const hoursSinceCompletion = (now.getTime() - completedTime.getTime()) / (1000 * 60 * 60);
      
      if (hoursSinceCompletion < 1) return 'Just Completed';
      if (hoursSinceCompletion < 24) return 'Completed Today';
      if (hoursSinceCompletion < 168) return 'Completed This Week';
    }
    
    // Check if channel has been scanned at all
    if (channel.last_scan_at || channel.last_scanned_at || channel.scan_completed_at) {
      return 'Previously Scanned';
    }
    
    return null;
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never';
    const date = new Date(dateString);
    return date.toLocaleDateString('he-IL', { 
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const getStatusColor = (status: string | null, isActive: boolean, isMonitoringEnabled: boolean) => {
    if (!isActive) return 'text-red-400';
    if (!isMonitoringEnabled) return 'text-yellow-400';
    if (status === 'active' || status === 'success') return 'text-green-400';
    if (status === 'error' || status === 'failed') return 'text-red-400';
    return 'text-gray-400';
  };

  const getStatusIcon = (status: string | null, isActive: boolean, isMonitoringEnabled: boolean) => {
    if (!isActive) return WifiOff;
    if (!isMonitoringEnabled) return Pause;
    if (status === 'active' || status === 'success') return CheckCircle;
    if (status === 'error' || status === 'failed') return AlertCircle;
    return Clock;
  };

  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <span>YouTube Channel Monitoring Table</span>
          <div className="flex items-center gap-2">
            {isLoading && <Loader2 className="w-4 h-4 animate-spin text-blue-400" />}
            <Button onClick={fetchChannelsAndStats} variant="outline" size="sm" className="border-white/30 text-white hover:bg-white/10">
              <RefreshCw className="w-4 h-4" />
            </Button>
            <span className="text-xs text-slate-400">
              {lastChecked.toLocaleTimeString()}
            </span>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-sm text-slate-300 mb-4">
          Total Channels: {channels.length} • Updates every 30 seconds
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-600">
                <th className="p-2 text-left border border-slate-600">
                  <div className="flex items-center gap-2">
                    <Youtube className="w-4 h-4 text-red-500" />
                    <span className="text-white font-medium">Channel</span>
                  </div>
                </th>
                <th className="p-2 text-center border border-slate-600">
                  <div className="text-white font-medium">Status</div>
                </th>
                <th className="p-2 text-center border border-slate-600">
                  <div className="text-green-400 font-medium">Last Scan</div>
                </th>
                <th className="p-2 text-center border border-slate-600">
                  <div className="text-white font-medium">Last Video</div>
                </th>
                <th className="p-2 text-center border border-slate-600">
                  <div className="text-white font-medium">Articles</div>
                </th>
                <th className="p-2 text-center border border-slate-600">
                  <div className="text-white font-medium">Previews</div>
                </th>
                <th className="p-2 text-center border border-slate-600">
                  <div className="text-white font-medium">Stats</div>
                </th>
                <th className="p-2 text-center border border-slate-600">
                  <div className="text-white font-medium">Error</div>
                </th>
              </tr>
            </thead>
            <tbody>
              {channels.map((channel) => {
                const stats = previewStats[channel.id] || { total: 0, pending: 0, approved: 0, rejected: 0, generating: 0, completed: 0 };
                const StatusIcon = getStatusIcon(channel.monitoring_status, channel.active_status, channel.monitoring_enabled);
                const statusColor = getStatusColor(channel.monitoring_status, channel.active_status, channel.monitoring_enabled);
                
                return (
                  <tr key={channel.id} className="border-b border-slate-700/50">
                    <td className="p-2 border border-slate-700/50">
                      <div className="text-xs">
                        <div className="text-white font-medium">
                          {channel.channel_name}
                        </div>
                        <div className="text-slate-400">
                          {channel.channel_id}
                        </div>
                        <div className="text-slate-500">
                          {channel.subscriber_count?.toLocaleString()} subscribers
                        </div>
                      </div>
                    </td>
                    <td className="p-2 text-center border border-slate-700/50">
                      <div className="flex flex-col items-center gap-1">
                        <StatusIcon className={`w-4 h-4 ${statusColor}`} />
                        <Badge className={`${statusColor.includes('green') ? 'bg-green-500/10 text-green-400' : 
                                          statusColor.includes('red') ? 'bg-red-500/10 text-red-400' : 
                                          statusColor.includes('yellow') ? 'bg-yellow-500/10 text-yellow-400' : 
                                          'bg-gray-500/10 text-gray-400'} border-0`}>
                          {channel.active_status ? (channel.monitoring_enabled ? 'Active' : 'Paused') : 'Inactive'}
                        </Badge>
                      </div>
                    </td>
                    <td className="p-2 text-center border border-slate-700/50">
                      <div className="text-xs">
                        <div className="text-white">
                          {formatDate(getLastScanTime(channel))}
                        </div>
                        <div className="text-slate-400">
                          {formatTime(getLastScanTime(channel))}
                        </div>
                        {getScanStatus(channel) && (
                          <div className="text-xs mt-1">
                            <Badge variant="outline" className="text-xs px-1 py-0">
                              {getScanStatus(channel)}
                            </Badge>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="p-2 text-center border border-slate-700/50">
                      <div className="text-xs">
                        <div className="text-white">
                          {channel.last_video_processed || 'None'}
                        </div>
                        <div className="text-slate-400">
                          {formatDate(channel.last_checked_at)}
                        </div>
                      </div>
                    </td>
                    <td className="p-2 text-center border border-slate-700/50">
                      <div className="text-xs">
                        <div className="text-white font-medium">
                          {channel.articles_generated || 0}
                        </div>
                        <div className="text-slate-400">
                          generated
                        </div>
                      </div>
                    </td>
                    <td className="p-2 text-center border border-slate-700/50">
                      <div className="text-xs">
                        <div className="text-white font-medium">
                          {stats.total}
                        </div>
                        <div className="text-slate-400">
                          total
                        </div>
                      </div>
                    </td>
                    <td className="p-2 text-center border border-slate-700/50">
                      <div className="text-xs space-y-1">
                        <div className="flex justify-between gap-2">
                          <span className="text-blue-400">Pending:</span>
                          <span className="text-white">{stats.pending}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-green-400">Approved:</span>
                          <span className="text-white">{stats.approved}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-red-400">Rejected:</span>
                          <span className="text-white">{stats.rejected}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-2 text-center border border-slate-700/50">
                      <div className="text-xs">
                        {channel.last_monitoring_error ? (
                          <div className="text-red-400 max-w-xs truncate" title={channel.last_monitoring_error}>
                            {channel.last_monitoring_error}
                          </div>
                        ) : (
                          <div className="text-slate-500 italic">
                            No errors
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {channels.length === 0 && (
          <div className="text-center py-8 text-slate-400">
            <Youtube className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-sm">No YouTube channels found</p>
            <p className="text-xs mt-1">Add channels to start monitoring</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}; 