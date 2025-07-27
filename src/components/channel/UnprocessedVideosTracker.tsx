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
  Eye,
  SkipForward,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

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
  onVideoProcessed?: () => void;
}

const UnprocessedVideosTracker: React.FC<UnprocessedVideosTrackerProps> = ({
  channelId,
  channelName,
  customerId,
  onVideoProcessed
}) => {
  const { user } = useAuth();
  const [videos, setVideos] = useState<UnprocessedVideo[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [processingVideo, setProcessingVideo] = useState<string | null>(null);
  const [ignoringVideo, setIgnoringVideo] = useState<string | null>(null);

  const loadUnprocessedVideos = async () => {
    if (!isExpanded) return;
    
    setLoading(true);
    try {
      // Get all videos from this channel that don't have corresponding article previews
      const { data: allVideos, error: videosError } = await supabase
        .from('article_previews')
        .select('video_id')
        .eq('customer_id', customerId)
        .not('video_id', 'is', null);

      if (videosError) {
        throw videosError;
      }

      // Get processed video IDs for this channel
      const processedVideoIds = new Set(allVideos?.map(v => v.video_id) || []);

      // For now, we'll simulate unprocessed videos since we don't have a direct videos table
      // In a real implementation, you would query a videos table or get this from YouTube API
      const mockUnprocessedVideos: UnprocessedVideo[] = [
        {
          video_id: 'dQw4w9WgXcQ',
          title: 'How to market AI tools effectively',
          duration: 'PT12M34S',
          published_at: '2025-07-25T10:30:00Z',
          channel_name: channelName,
          url: `https://www.youtube.com/watch?v=dQw4w9WgXcQ`
        },
        {
          video_id: 'abc123def456',
          title: 'SEO strategies for coaches',
          duration: 'PT8M31S',
          published_at: '2025-07-24T15:45:00Z',
          channel_name: channelName,
          url: `https://www.youtube.com/watch?v=abc123def456`
        }
      ].filter(video => !processedVideoIds.has(video.video_id));

      setVideos(mockUnprocessedVideos);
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
    if (isExpanded) {
      loadUnprocessedVideos();
    }
  }, [isExpanded, channelId]);

  const formatDuration = (duration: string) => {
    if (!duration) return 'Unknown';
    
    // Parse duration string (e.g., "PT12M34S" or "12:34")
    if (duration.includes('PT')) {
      // ISO 8601 format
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
    
    // Try to parse as MM:SS or HH:MM:SS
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

  const handleProcessVideo = async (video: UnprocessedVideo) => {
    setProcessingVideo(video.video_id);
    try {
      // Create article preview for this video
      const { data, error } = await supabase
        .from('article_previews')
        .insert({
          video_id: video.video_id,
          customer_id: customerId,
          user_id: user?.id,
          suggested_title: video.title,
          summary: 'Processing...',
          strategic_fit: 'Processing...',
          strategic_value: 'Processing...',
          status: 'pending'
        });

      if (error) {
        throw error;
      }

      toast({
        title: "Video queued for processing",
        description: `"${video.title}" has been added to the processing queue`,
      });

      // Refresh the video list
      await loadUnprocessedVideos();
      if (onVideoProcessed) {
        onVideoProcessed();
      }
    } catch (error: any) {
      console.error('Error processing video:', error);
      toast({
        title: "Error processing video",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setProcessingVideo(null);
    }
  };

  const handleIgnoreVideo = async (video: UnprocessedVideo) => {
    setIgnoringVideo(video.video_id);
    try {
      // Create a "processed" entry to mark as ignored
      const { data, error } = await supabase
        .from('article_previews')
        .insert({
          video_id: video.video_id,
          customer_id: customerId,
          user_id: user?.id,
          suggested_title: video.title,
          summary: 'Video ignored by user',
          strategic_fit: 'Not suitable for content generation',
          strategic_value: 'Ignored',
          status: 'rejected'
        });

      if (error) {
        throw error;
      }

      toast({
        title: "Video ignored",
        description: `"${video.title}" has been marked as ignored`,
      });

      // Refresh the video list
      await loadUnprocessedVideos();
      if (onVideoProcessed) {
        onVideoProcessed();
      }
    } catch (error: any) {
      console.error('Error ignoring video:', error);
      toast({
        title: "Error ignoring video",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIgnoringVideo(null);
    }
  };

  const handleRefresh = async () => {
    await loadUnprocessedVideos();
    toast({
      title: "Videos refreshed",
      description: "Updated unprocessed videos list",
    });
  };

  if (videos.length === 0 && !isExpanded) {
    return null; // Don't show anything if no videos and not expanded
  }

  return (
    <Card className="mt-4 bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
              <CardTitle className="text-lg font-semibold text-white">
                New Videos Queue ({videos.length} videos not processed)
              </CardTitle>
            </div>
            {videos.length > 5 && (
              <Badge variant="destructive" className="ml-2">
                🔔 {videos.length} New
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRefresh}
              disabled={loading}
              className="text-gray-400 hover:text-white"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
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
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="w-6 h-6 animate-spin text-gray-400" />
              <span className="ml-2 text-gray-400">Loading videos...</span>
            </div>
          ) : videos.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-500" />
              <p>All videos from this channel have been processed!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Mobile view - List */}
              <div className="block md:hidden space-y-3">
                {videos.map((video) => (
                  <div key={video.video_id} className="p-4 bg-white/5 rounded-lg border border-white/10">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h4 className="font-medium text-white mb-1 line-clamp-2">{video.title}</h4>
                        <div className="flex items-center gap-4 text-sm text-gray-400">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDate(video.published_at)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Play className="w-3 h-3" />
                            {formatDuration(video.duration)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-2">
                        <Button
                          size="sm"
                          onClick={() => handleProcessVideo(video)}
                          disabled={processingVideo === video.video_id}
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          {processingVideo === video.video_id ? (
                            <RefreshCw className="w-3 h-3 animate-spin" />
                          ) : (
                            <Eye className="w-3 h-3" />
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleIgnoreVideo(video)}
                          disabled={ignoringVideo === video.video_id}
                          className="border-gray-600 text-gray-400 hover:bg-gray-700"
                        >
                          {ignoringVideo === video.video_id ? (
                            <RefreshCw className="w-3 h-3 animate-spin" />
                          ) : (
                            <SkipForward className="w-3 h-3" />
                          )}
                        </Button>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <XCircle className="w-3 h-3 text-red-400" />
                      <span className="text-xs text-red-400">Not processed</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop view - Table */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/10">
                      <TableHead className="text-white">🎬 Video Title</TableHead>
                      <TableHead className="text-white">📅 Published</TableHead>
                      <TableHead className="text-white">⏱ Duration</TableHead>
                      <TableHead className="text-white">⚠ Status</TableHead>
                      <TableHead className="text-white">⚙ Action</TableHead>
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
                          <div className="flex items-center gap-2">
                            <XCircle className="w-4 h-4 text-red-400" />
                            <span className="text-red-400 text-sm">Not processed</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              onClick={() => handleProcessVideo(video)}
                              disabled={processingVideo === video.video_id}
                              className="bg-blue-600 hover:bg-blue-700"
                            >
                              {processingVideo === video.video_id ? (
                                <>
                                  <RefreshCw className="w-3 h-3 animate-spin mr-1" />
                                  Processing...
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3 h-3 mr-1" />
                                  Process Now
                                </>
                              )}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleIgnoreVideo(video)}
                              disabled={ignoringVideo === video.video_id}
                              className="border-gray-600 text-gray-400 hover:bg-gray-700"
                            >
                              {ignoringVideo === video.video_id ? (
                                <>
                                  <RefreshCw className="w-3 h-3 animate-spin mr-1" />
                                  Ignoring...
                                </>
                              ) : (
                                <>
                                  <SkipForward className="w-3 h-3 mr-1" />
                                  Ignore
                                </>
                              )}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {videos.length >= 10 && (
                <div className="text-center pt-4">
                  <p className="text-sm text-gray-400">
                    Showing 10 most recent videos. There may be more unprocessed videos.
                  </p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
};

export default UnprocessedVideosTracker; 