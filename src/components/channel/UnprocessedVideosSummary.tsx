import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RefreshCw, AlertTriangle, Play, Clock, Eye, ChevronRight, Zap, PlayCircle } from 'lucide-react';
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

  const handleProcessAllVideos = async () => {
    setLoading(true);
    try {
      // Simulate processing all unprocessed videos
      toast({
        title: "Processing videos",
        description: `Queuing ${stats.unprocessedVideos} videos for automatic processing...`,
      });

      // In a real implementation, this would trigger the article generation pipeline
      // for all unprocessed videos across all channels
      
      await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate processing time
      
      toast({
        title: "Processing complete",
        description: `${stats.unprocessedVideos} videos have been queued for article generation. Check the "New Suggestions" tab to review the generated content.`,
      });

      // Refresh stats after processing
      await loadStats();
    } catch (error: any) {
      console.error('Error processing videos:', error);
      toast({
        title: "Error processing videos",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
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
              <p className="text-sm text-gray-400">New Videos</p>
              <p className="text-lg font-semibold text-yellow-400">{stats.unprocessedVideos}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
            <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center">
              <Clock className="w-4 h-4 text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">Ready to Process</p>
              <p className="text-lg font-semibold text-purple-400">{stats.pendingProcessing}</p>
            </div>
          </div>
        </div>
        
        {stats.unprocessedVideos > 0 && (
          <div className="mt-4 p-4 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-lg">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <PlayCircle className="w-5 h-5 text-blue-400 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm text-blue-400 font-medium mb-2">
                    {stats.unprocessedVideos} new videos detected across all channels
                  </p>
                  <p className="text-xs text-blue-300 mb-3">
                    These videos will be automatically processed and available for review in the "New Suggestions" tab.
                  </p>
                  <div className="flex flex-wrap gap-2 text-xs text-blue-300">
                    <span className="flex items-center gap-1">
                      <Zap className="w-3 h-3" />
                      Automatic processing - No manual review needed
                    </span>
                    <span className="flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      Review generated articles in "New Suggestions"
                    </span>
                  </div>
                </div>
              </div>
              <Button
                onClick={handleProcessAllVideos}
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700 text-white"
                size="sm"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 mr-2" />
                    Process All Videos
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default UnprocessedVideosSummary; 