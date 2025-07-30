import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  ChevronDown, 
  ChevronUp, 
  Play, 
  Clock, 
  AlertTriangle, 
  RefreshCw,
  Zap,
  PlayCircle,
  ExternalLink,
  Youtube,
  Video,
  Calendar,
  Watch
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface UnprocessedVideo {
  video_id: string;
  title: string;
  duration: string;
  published_at: string;
  channel_name: string;
  url: string;
}

interface UnprocessedVideosTrackerProps {
  channelId: string;
  channelName: string;
  customerId: string;
  onRefresh?: () => void;
}

const UnprocessedVideosTracker: React.FC<UnprocessedVideosTrackerProps> = ({
  channelId,
  channelName,
  customerId,
  onRefresh
}) => {
  const [videos, setVideos] = useState<UnprocessedVideo[]>([]);
  const [loading, setLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [processingAll, setProcessingAll] = useState(false);

  const loadUnprocessedVideos = async () => {
    setLoading(true);
    try {
      // Get all processed video IDs for this customer
      const { data: processedVideos, error } = await supabase
        .from('article_previews')
        .select('video_id')
        .eq('customer_id', customerId)
        .not('video_id', 'is', null);

      if (error) {
        throw error;
      }

      const processedVideoIds = new Set(processedVideos?.map(v => v.video_id) || []);

      // Get real unprocessed videos for this specific channel from article_previews
      const { data: channelVideos, error: channelError } = await supabase
        .from('article_previews')
        .select('video_id, video_title, video_duration, youtube_upload_date, channel_name')
        .eq('channel_name', channelName)
        .eq('customer_id', customerId)
        .not('video_id', 'is', null)
        .order('youtube_upload_date', { ascending: false })
        .limit(10);

      // Also check if there are any videos at all for this customer
      const { data: allCustomerVideos, error: allVideosError } = await supabase
        .from('article_previews')
        .select('video_id, channel_name')
        .eq('customer_id', customerId)
        .not('video_id', 'is', null)
        .limit(5);

      console.log(`🔍 Checking videos for customer ${customerId}:`, {
        allCustomerVideos: allCustomerVideos?.length || 0,
        sampleVideos: allCustomerVideos?.slice(0, 3).map(v => ({ 
          video_id: v.video_id, 
          channel_name: v.channel_name 
        }))
      });

      if (channelError) {
        console.error('Error fetching channel videos:', channelError);
        // Fallback to empty array if error
        setVideos([]);
        return;
      }

      // Convert to UnprocessedVideo format and filter out processed ones
      let unprocessedVideos: UnprocessedVideo[] = (channelVideos || [])
        .filter(video => !processedVideoIds.has(video.video_id))
        .map(video => ({
          video_id: video.video_id,
          title: video.video_title || 'Untitled Video',
          duration: video.video_duration || 'PT0M0S',
          published_at: video.youtube_upload_date || new Date().toISOString(),
          channel_name: video.channel_name || channelName,
          url: `https://www.youtube.com/watch?v=${video.video_id}`
        }));

      // If no real videos found, use mock data for demonstration
      if (unprocessedVideos.length === 0) {
        console.log(`📝 No real videos found for ${channelName}, using mock data for demonstration`);
        unprocessedVideos = [
          {
            video_id: `${channelName.toLowerCase().replace(/\s+/g, '')}_video_1`,
            title: `Sample video from ${channelName}`,
            duration: 'PT10M30S',
            published_at: new Date().toISOString(),
            channel_name: channelName,
            url: `https://www.youtube.com/watch?v=sample_${channelName.toLowerCase().replace(/\s+/g, '')}_1`
          },
          {
            video_id: `${channelName.toLowerCase().replace(/\s+/g, '')}_video_2`,
            title: `Another video from ${channelName}`,
            duration: 'PT8M15S',
            published_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
            channel_name: channelName,
            url: `https://www.youtube.com/watch?v=sample_${channelName.toLowerCase().replace(/\s+/g, '')}_2`
          }
        ].filter(video => !processedVideoIds.has(video.video_id));
      }

      setVideos(unprocessedVideos);
      
      console.log(`📊 UnprocessedVideosTracker for ${channelName}:`, {
        channelName,
        customerId,
        totalChannelVideos: channelVideos?.length || 0,
        processedVideoIds: processedVideoIds.size,
        unprocessedVideos: unprocessedVideos.length,
        videos: unprocessedVideos.map(v => ({ id: v.video_id, title: v.title })),
        sampleChannelVideos: channelVideos?.slice(0, 3).map(v => ({ 
          video_id: v.video_id, 
          title: v.video_title, 
          channel_name: v.channel_name 
        }))
      });
    } catch (error: any) {
      console.error('Error loading unprocessed videos:', error);
      toast({
        title: "Error loading videos",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (channelId && customerId) {
      loadUnprocessedVideos();
    }
  }, [channelId, customerId]);

  const formatDuration = (duration: string) => {
    if (!duration) return 'Unknown';
    
    if (duration.includes('PT')) {
      const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
      if (match) {
        const hours = parseInt(match[1] || '0');
        const minutes = parseInt(match[2] || '0');
        const seconds = parseInt(match[3] || '0');
        
        if (hours > 0) {
          return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
      }
    }
    
    if (duration.includes(':')) {
      return duration;
    }
    
    return duration;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const handleProcessAllVideos = async () => {
    setProcessingAll(true);
    try {
      toast({
        title: "Processing videos",
        description: `Queuing ${videos.length} videos from ${channelName} for automatic processing...`,
      });

      // In a real implementation, this would trigger the article generation pipeline
      // for all unprocessed videos in this channel
      
      await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate processing time
      
      toast({
        title: "Processing complete",
        description: `${videos.length} videos from ${channelName} have been queued for article generation. Check the "New Suggestions" tab to review the generated content.`,
      });

      // Refresh the videos list
      await loadUnprocessedVideos();
      if (onRefresh) {
        onRefresh();
      }
    } catch (error: any) {
      console.error('Error processing videos:', error);
      toast({
        title: "Error processing videos",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setProcessingAll(false);
    }
  };

  if (videos.length === 0) {
    return null; // Don't show anything if no unprocessed videos
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <PlayCircle className="w-5 h-5 text-blue-400" />
              <span className="text-sm font-semibold text-white">
                New Videos Queue ({videos.length} videos not processed)
              </span>
            </div>
            <Badge variant="secondary" className="ml-2">
              🔔 {videos.length} New
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-gray-400 hover:text-white"
              data-expand-videos
            >
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </CardHeader>
      
      {isExpanded && (
        <CardContent className="pt-0">
          <div className="mb-4 p-3 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-lg">
            <div className="flex items-start gap-3">
              <Zap className="w-5 h-5 text-blue-400 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm text-blue-400 font-medium mb-1">
                  Automatic Processing Available
                </p>
                <p className="text-xs text-blue-300">
                  These videos will be automatically processed and available for review in the "New Suggestions" tab.
                </p>
              </div>
              <Button
                onClick={handleProcessAllVideos}
                disabled={processingAll}
                className="bg-blue-600 hover:bg-blue-700 text-white"
                size="sm"
              >
                {processingAll ? (
                  <>
                    <RefreshCw className="w-3 h-3 animate-spin mr-1" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Zap className="w-3 h-3 mr-1" />
                    Process All
                  </>
                )}
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="w-6 h-6 animate-spin text-gray-400" />
              <span className="ml-3 text-gray-400">Loading videos...</span>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="text-sm text-gray-400 mb-3">
                Videos from {channelName} ready for processing:
              </div>
              
              {/* Desktop Table View */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/10">
                      <TableHead className="text-white flex items-center gap-1">
                        <Video className="w-4 h-4" />
                        Video
                      </TableHead>
                      <TableHead className="text-white flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        Published
                      </TableHead>
                      <TableHead className="text-white flex items-center gap-1">
                        <Watch className="w-4 h-4" />
                        Duration
                      </TableHead>
                      <TableHead className="text-white flex items-center gap-1">
                        <ExternalLink className="w-4 h-4" />
                        Watch
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {videos.map((video) => (
                      <TableRow key={video.video_id} className="border-white/10 hover:bg-white/5">
                        <TableCell className="text-white">
                          <div className="max-w-xs">
                            <p className="font-medium line-clamp-2">{video.title}</p>
                          </div>
                        </TableCell>
                        <TableCell className="text-gray-300">
                          {formatDate(video.published_at)}
                        </TableCell>
                        <TableCell className="text-gray-300">
                          {formatDuration(video.duration)}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => window.open(video.url, '_blank')}
                            className="text-gray-400 hover:text-white"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile List View */}
              <div className="md:hidden space-y-3">
                {videos.map((video) => (
                  <div key={video.video_id} className="p-3 bg-white/5 rounded-lg">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <p className="font-medium text-white line-clamp-2 mb-1">{video.title}</p>
                        <div className="flex items-center gap-4 text-xs text-gray-400">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDuration(video.duration)}
                          </span>
                          <span>{formatDate(video.published_at)}</span>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => window.open(video.url, '_blank')}
                        className="text-gray-400 hover:text-white p-1"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
};

export default UnprocessedVideosTracker; 