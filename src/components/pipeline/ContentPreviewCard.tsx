import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, Eye, Calendar, Clock, User, Video, Upload } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { YouTubeService } from '@/services/providers/YouTubeService';

interface ContentPreviewCardProps {
  item: any;
  onUpdate?: () => void;
}

const ContentPreviewCard: React.FC<ContentPreviewCardProps> = ({ item, onUpdate }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [youtubeUploadDate, setYoutubeUploadDate] = useState<string | null>(null);

  // Fetch YouTube upload date
  useEffect(() => {
    if (item.video_id && !youtubeUploadDate) {
      const fetchUploadDate = async () => {
        try {
          const videoDetails = await YouTubeService.getVideoDetails(item.video_id);
          setYoutubeUploadDate(videoDetails.snippet.publishedAt);
        } catch (error) {
          console.error(`Failed to fetch upload date for video ${item.video_id}:`, error);
        }
      };
      fetchUploadDate();
    }
  }, [item.video_id, youtubeUploadDate]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const handleApprove = async () => {
    setIsProcessing(true);
    try {
      // Use unified approval service
      const { ApprovalService } = await import('@/services/ApprovalService');
      
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }
      
      const result = await ApprovalService.approvePreview({
        previewId: item.id,
        userId: user.id,
        customerId: item.customer_id,
        autoGenerate: true
      });
      
      if (!result.success) {
        throw new Error(result.message);
      }

      toast.success('Content approved and moved to generation');
      onUpdate?.();
    } catch (error) {
      console.error('Error approving content:', error);
      toast.error('Failed to approve content');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    setIsProcessing(true);
    try {
      const { error } = await supabase
        .from('article_previews')
        .update({ 
          status: 'rejected',
          rejected_at: new Date().toISOString()
        })
        .eq('id', item.id);

      if (error) throw error;

      toast.success('Content moved to Rejected Bin (from New Suggestions)');
      onUpdate?.();
    } catch (error) {
      console.error('Error rejecting content:', error);
      toast.error('Failed to reject content');
    } finally {
      setIsProcessing(false);
    }
  };

  const formatDuration = (duration: string) => {
    if (!duration) return 'Unknown';
    // Parse ISO 8601 duration format (PT7M14S)
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return duration;
    
    const hours = parseInt(match[1] || '0');
    const minutes = parseInt(match[2] || '0');
    const seconds = parseInt(match[3] || '0');
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all duration-300">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-white text-lg font-semibold mb-2 line-clamp-2">
              {item.suggested_title || item.video_title}
            </CardTitle>
            <div className="flex items-center gap-4 text-sm text-gray-400">
              <div className="flex items-center gap-1">
                <User className="w-4 h-4" />
                <span>{item.channel_name}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                <span>{formatDuration(item.video_duration)}</span>
              </div>
            </div>
            
            {/* Date Information - Two dates */}
            <div className="flex flex-col gap-1 mt-2 text-xs text-gray-400">
              {youtubeUploadDate && (
                <div className="flex items-center gap-1">
                  <Upload className="w-3 h-3" />
                  <span>YouTube: {formatDate(youtubeUploadDate)}</span>
                </div>
              )}
              <div className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                <span>Preview: {formatDate(item.created_at)}</span>
              </div>
            </div>
          </div>
          <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/20">
            Awaiting Review
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Summary Preview */}
        <div className="space-y-2">
          <h4 className="text-white font-medium flex items-center gap-2">
            <Eye className="w-4 h-4" />
            Content Summary
          </h4>
          <p className="text-gray-300 text-sm leading-relaxed line-clamp-4">
            {item.summary}
          </p>
        </div>

        {/* Strategic Value */}
        {item.strategic_value && (
          <div className="space-y-2">
            <h4 className="text-white font-medium">Strategic Value</h4>
            <p className="text-gray-300 text-sm leading-relaxed line-clamp-3">
              {item.strategic_value}
            </p>
          </div>
        )}

        {/* Strategic Fit */}
        {item.strategic_fit && (
          <div className="space-y-2">
            <h4 className="text-white font-medium">Strategic Fit</h4>
            <p className="text-gray-300 text-sm leading-relaxed line-clamp-3">
              {item.strategic_fit}
            </p>
          </div>
        )}

        {/* Original Video Link */}
        <div className="pt-2 border-t border-white/10">
          <a
            href={item.video_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-blue-400 hover:text-blue-300 text-sm"
          >
            <Video className="w-4 h-4" />
            View Original Video
          </a>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-2">
          <Button
            onClick={handleApprove}
            disabled={isProcessing}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white"
          >
            <CheckCircle className="w-4 h-4 mr-2" />
            {isProcessing ? 'Approving...' : 'Approve & Generate'}
          </Button>
          <Button
            onClick={handleReject}
            disabled={isProcessing}
            variant="outline"
            className="flex-1 border-red-500/50 text-red-400 hover:bg-red-500/10"
          >
            <XCircle className="w-4 h-4 mr-2" />
            {isProcessing ? 'Rejecting...' : 'Reject'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default ContentPreviewCard;