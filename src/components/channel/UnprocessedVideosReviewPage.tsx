import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  ArrowLeft, 
  Play, 
  Clock, 
  AlertTriangle, 
  RefreshCw, 
  Eye,
  SkipForward,
  CheckCircle,
  XCircle,
  Youtube,
  ExternalLink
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
  channel_id: string;
}

interface UnprocessedVideosReviewPageProps {
  customerId: string;
  onBack?: () => void;
  onVideoProcessed?: () => void;
}

const UnprocessedVideosReviewPage: React.FC<UnprocessedVideosReviewPageProps> = ({
  customerId,
  onBack,
  onVideoProcessed
}) => {
  const { user } = useAuth();
  const [videos, setVideos] = useState<UnprocessedVideo[]>([]);
  const [loading, setLoading] = useState(false);
  const [processingVideo, setProcessingVideo] = useState<string | null>(null);
  const [ignoringVideo, setIgnoringVideo] = useState<string | null>(null);
  const [selectedChannel, setSelectedChannel] = useState<string>('all');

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

      // Simulated unprocessed videos from different channels
      const mockUnprocessedVideos: UnprocessedVideo[] = [
        {
          video_id: 'dQw4w9WgXcQ',
          title: 'How to market AI tools effectively',
          duration: 'PT12M34S',
          published_at: '2025-07-25T10:30:00Z',
          channel_name: 'AI Marketing Pro',
          url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          channel_id: 'channel1'
        },
        {
          video_id: 'abc123def456',
          title: 'SEO strategies for coaches',
          duration: 'PT8M31S',
          published_at: '2025-07-24T15:45:00Z',
          channel_name: 'Business Growth Channel',
          url: 'https://www.youtube.com/watch?v=abc123def456',
          channel_id: 'channel2'
        },
        {
          video_id: 'xyz789ghi012',
          title: 'Content marketing best practices',
          duration: 'PT15M22S',
          published_at: '2025-07-23T09:15:00Z',
          channel_name: 'Digital Marketing Hub',
          url: 'https://www.youtube.com/watch?v=xyz789ghi012',
          channel_id: 'channel3'
        },
        {
          video_id: 'def456ghi789',
          title: 'Social media automation tips',
          duration: 'PT6M45S',
          published_at: '2025-07-22T14:20:00Z',
          channel_name: 'AI Marketing Pro',
          url: 'https://www.youtube.com/watch?v=def456ghi789',
          channel_id: 'channel1'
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
    loadUnprocessedVideos();
  }, [customerId]);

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

  const handleProcessVideo = async (video: UnprocessedVideo) => {
    setProcessingVideo(video.video_id);
    try {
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

  const handleProcessAll = async () => {
    const unprocessedVideos = videos.filter(video => 
      selectedChannel === 'all' || video.channel_id === selectedChannel
    );
    
    for (const video of unprocessedVideos) {
      await handleProcessVideo(video);
    }
  };

  const handleIgnoreAll = async () => {
    const unprocessedVideos = videos.filter(video => 
      selectedChannel === 'all' || video.channel_id === selectedChannel
    );
    
    for (const video of unprocessedVideos) {
      await handleIgnoreVideo(video);
    }
  };

  const filteredVideos = videos.filter(video => 
    selectedChannel === 'all' || video.channel_id === selectedChannel
  );

  const uniqueChannels = Array.from(new Set(videos.map(v => v.channel_name)));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={onBack}
            className="text-gray-400 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Channels
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-white">Review Unprocessed Videos</h1>
            <p className="text-gray-400">Review and manage videos that haven't been processed yet</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={loadUnprocessedVideos}
            disabled={loading}
            className="border-gray-600 text-gray-400 hover:bg-gray-700"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats and Filters */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-400" />
            Unprocessed Videos Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
              <div className="w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center">
                <Play className="w-4 h-4 text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-gray-400">Total Videos</p>
                <p className="text-lg font-semibold text-white">{videos.length}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
              <div className="w-8 h-8 bg-yellow-500/20 rounded-full flex items-center justify-center">
                <AlertTriangle className="w-4 h-4 text-yellow-400" />
              </div>
              <div>
                <p className="text-sm text-gray-400">Unprocessed</p>
                <p className="text-lg font-semibold text-yellow-400">{filteredVideos.length}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
              <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center">
                <Youtube className="w-4 h-4 text-purple-400" />
              </div>
              <div>
                <p className="text-sm text-gray-400">Channels</p>
                <p className="text-lg font-semibold text-purple-400">{uniqueChannels.length}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
              <div className="w-8 h-8 bg-green-500/20 rounded-full flex items-center justify-center">
                <CheckCircle className="w-4 h-4 text-green-400" />
              </div>
              <div>
                <p className="text-sm text-gray-400">Ready to Process</p>
                <p className="text-lg font-semibold text-green-400">{filteredVideos.length}</p>
              </div>
            </div>
          </div>

          {/* Channel Filter */}
          <div className="flex items-center gap-4 mb-4">
            <span className="text-sm text-gray-400">Filter by Channel:</span>
            <select
              value={selectedChannel}
              onChange={(e) => setSelectedChannel(e.target.value)}
              className="bg-white/10 border border-white/20 rounded px-3 py-1 text-white text-sm"
            >
              <option value="all">All Channels ({videos.length})</option>
              {uniqueChannels.map(channel => (
                <option key={channel} value={channel}>
                  {channel} ({videos.filter(v => v.channel_name === channel).length})
                </option>
              ))}
            </select>
          </div>

          {/* Bulk Actions */}
          {filteredVideos.length > 0 && (
            <div className="flex items-center gap-2">
              <Button
                onClick={handleProcessAll}
                disabled={processingVideo !== null}
                className="bg-blue-600 hover:bg-blue-700"
                size="sm"
              >
                <Eye className="w-4 h-4 mr-2" />
                Process All ({filteredVideos.length})
              </Button>
              <Button
                onClick={handleIgnoreAll}
                disabled={ignoringVideo !== null}
                variant="outline"
                className="border-gray-600 text-gray-400 hover:bg-gray-700"
                size="sm"
              >
                <SkipForward className="w-4 h-4 mr-2" />
                Ignore All ({filteredVideos.length})
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Videos Table */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="w-8 h-8 animate-spin text-gray-400" />
          <span className="ml-3 text-gray-400">Loading videos...</span>
        </div>
      ) : filteredVideos.length === 0 ? (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="text-center py-12">
            <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-500" />
            <h3 className="text-xl font-semibold text-white mb-2">No Unprocessed Videos</h3>
            <p className="text-gray-400">
              All videos have been processed or ignored. Great job!
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">
              Videos to Review ({filteredVideos.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="border-white/10">
                  <TableHead className="text-white">🎬 Video</TableHead>
                  <TableHead className="text-white">📺 Channel</TableHead>
                  <TableHead className="text-white">📅 Published</TableHead>
                  <TableHead className="text-white">⏱ Duration</TableHead>
                  <TableHead className="text-white">⚙ Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredVideos.map((video) => (
                  <TableRow key={video.video_id} className="border-white/10 hover:bg-white/5">
                    <TableCell className="text-white">
                      <div className="max-w-xs">
                        <p className="font-medium line-clamp-2 mb-1">{video.title}</p>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => window.open(video.url, '_blank')}
                            className="text-gray-400 hover:text-white p-1 h-auto"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </Button>
                          <span className="text-xs text-gray-400">Watch on YouTube</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-gray-300">
                      <div className="flex items-center gap-2">
                        <Youtube className="w-4 h-4 text-red-400" />
                        {video.channel_name}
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
                              Process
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
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default UnprocessedVideosReviewPage; 