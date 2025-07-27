import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RefreshCw, AlertTriangle, Play, Clock, Eye, ChevronRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface UnprocessedVideosSummaryProps {
  customerId: string;
  onRefresh?: () => void;
  onReviewVideos?: () => void;
}

const UnprocessedVideosSummary: React.FC<UnprocessedVideosSummaryProps> = ({
  customerId,
  onRefresh,
  onReviewVideos
}) => {
  const [stats, setStats] = useState({
    totalVideos: 0,
    unprocessedVideos: 0,
    pendingProcessing: 0
  });
  const [loading, setLoading] = useState(false);

  const loadStats = async () => {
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

      // For now, we'll simulate some stats since we don't have a direct videos table
      // In a real implementation, you would get this from YouTube API or a videos table
      const mockTotalVideos = 150; // Simulated total videos across all channels
      const mockUnprocessedVideos = 37; // Simulated unprocessed videos
      const mockPendingProcessing = 18; // Simulated videos pending processing

      setStats({
        totalVideos: mockTotalVideos,
        unprocessedVideos: mockUnprocessedVideos,
        pendingProcessing: mockPendingProcessing
      });
    } catch (error: any) {
      console.error('Error loading unprocessed videos stats:', error);
      toast({
        title: "Error loading stats",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (customerId) {
      loadStats();
    }
  }, [customerId]);

  const handleRefresh = async () => {
    await loadStats();
    if (onRefresh) {
      onRefresh();
    }
    toast({
      title: "Stats refreshed",
      description: "Updated unprocessed videos statistics",
    });
  };

  const handleReviewVideos = () => {
    if (onReviewVideos) {
      onReviewVideos();
    } else {
      // Navigate to the review page
      window.location.href = '/channels?review=videos';
    }
  };

  if (stats.unprocessedVideos === 0 && stats.pendingProcessing === 0) {
    return null; // Don't show anything if no unprocessed videos
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-400" />
              <CardTitle className="text-lg font-semibold text-white">
                New Videos Detected
              </CardTitle>
            </div>
            <Badge variant="destructive" className="ml-2">
              🆕 {stats.unprocessedVideos} New
            </Badge>
            {stats.pendingProcessing > 0 && (
              <Badge variant="secondary" className="ml-2">
                ⏳ {stats.pendingProcessing} Pending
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
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
            <div className="w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center">
              <Play className="w-4 h-4 text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">Total Videos</p>
              <p className="text-lg font-semibold text-white">{stats.totalVideos}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
            <div className="w-8 h-8 bg-yellow-500/20 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-4 h-4 text-yellow-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">Unprocessed</p>
              <p className="text-lg font-semibold text-yellow-400">{stats.unprocessedVideos}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
            <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center">
              <Clock className="w-4 h-4 text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">Pending Processing</p>
              <p className="text-lg font-semibold text-purple-400">{stats.pendingProcessing}</p>
            </div>
          </div>
        </div>
        
        {stats.unprocessedVideos > 0 && (
          <div className="mt-4 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-yellow-400 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm text-yellow-400 font-medium mb-2">
                    {stats.unprocessedVideos} new videos detected across all channels
                  </p>
                  <p className="text-xs text-yellow-300 mb-3">
                    Review each video individually to decide whether to process it for content generation or ignore it.
                  </p>
                  <div className="flex flex-wrap gap-2 text-xs text-yellow-300">
                    <span className="flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      Process Now - Generate article content
                    </span>
                    <span className="flex items-center gap-1">
                      <ChevronRight className="w-3 h-3" />
                      Ignore - Skip this video permanently
                    </span>
                  </div>
                </div>
              </div>
              <Button
                onClick={handleReviewVideos}
                className="bg-yellow-600 hover:bg-yellow-700 text-white"
                size="sm"
              >
                <Eye className="w-4 h-4 mr-2" />
                Review Videos
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default UnprocessedVideosSummary; 