import { useState } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter 
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { 
  Eye, 
  CheckCircle, 
  X, 
  ExternalLink, 
  Edit, 
  RefreshCw,
  Calendar,
  Clock,
  BarChart3
} from 'lucide-react';
import { ArticlePreview, ArticlePreviewService } from '@/services/ArticlePreviewService';
import { toast } from '@/hooks/use-toast';

interface ArticlePreviewModalProps {
  preview: ArticlePreview;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPreviewUpdate: () => void;
  onGenerateFullArticle: (preview: ArticlePreview) => void;
}

export const ArticlePreviewModal = ({ 
  preview, 
  open, 
  onOpenChange, 
  onPreviewUpdate, 
  onGenerateFullArticle 
}: ArticlePreviewModalProps) => {
  const [feedbackText, setFeedbackText] = useState('');
  const [processing, setProcessing] = useState(false);

  const handleStatusUpdate = async (status: 'approved' | 'rejected', feedback?: string) => {
    if (!preview.id) return;
    
    setProcessing(true);
    
    try {
      await ArticlePreviewService.updatePreviewStatus(preview.id, status, feedback);
      
      toast({
        title: status === 'approved' ? "Preview Approved" : "Preview Rejected",
        description: `Article preview has been ${status}`,
        variant: status === 'approved' ? "default" : "destructive"
      });
      
      onPreviewUpdate();
      setFeedbackText('');
      onOpenChange(false);
      
    } catch (error) {
      console.error(`Error updating preview status:`, error);
      toast({
        title: "Error",
        description: `Failed to ${status} preview`,
        variant: "destructive"
      });
    } finally {
      setProcessing(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-600 text-white';
      case 'rejected': return 'bg-red-600 text-white';
      default: return 'bg-yellow-600 text-white';
    }
  };

  // Parse preview data if it exists
  const previewData = preview.preview_data ? JSON.parse(preview.preview_data) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-gray-900 border-white/10">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <DialogTitle className="text-white text-xl mb-3">
                {preview.suggested_title}
              </DialogTitle>
              <div className="flex items-center gap-4 text-sm text-gray-400">
                <div className="flex items-center gap-1">
                  <Eye className="w-4 h-4" />
                  {preview.channel_name}
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {preview.created_at && new Date(preview.created_at).toLocaleDateString()}
                </div>
                {previewData?.estimated_read_time && (
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {previewData.estimated_read_time}
                  </div>
                )}
                {previewData?.seo_score && (
                  <div className="flex items-center gap-1">
                    <BarChart3 className="w-4 h-4" />
                    SEO: {previewData.seo_score}/100
                  </div>
                )}
              </div>
            </div>
            <Badge className={getStatusColor(preview.status)}>
              {preview.status}
            </Badge>
          </div>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Video Metadata */}
          <div className="bg-white/5 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-white font-medium">Original Video</h3>
              {preview.video_url && (
                <a 
                  href={preview.video_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center text-blue-400 hover:text-blue-300"
                >
                  <ExternalLink className="w-4 h-4 mr-1" />
                  Watch Video
                </a>
              )}
            </div>
            <p className="text-gray-300">{preview.video_title}</p>
          </div>

          {/* Summary */}
          <div>
            <h3 className="text-white font-medium mb-3">Summary</h3>
            <p className="text-gray-300 leading-relaxed">
              {preview.summary}
            </p>
          </div>

          {/* Outline */}
          {previewData?.outline && Array.isArray(previewData.outline) && (
            <div>
              <h3 className="text-white font-medium mb-3">Article Outline</h3>
              <ol className="text-gray-300 space-y-2">
                {previewData.outline.map((point: string, index: number) => (
                  <li key={index} className="flex">
                    <span className="text-blue-400 mr-3 font-medium">{index + 1}.</span>
                    <span>{point}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white/5 rounded-lg p-3">
              <h4 className="text-white text-sm font-medium mb-1">Strategic Fit</h4>
              <Badge variant="outline" className="text-blue-400 border-blue-400">
                {preview.strategic_fit || 'General Content'}
              </Badge>
            </div>
            {previewData?.word_count && (
              <div className="bg-white/5 rounded-lg p-3">
                <h4 className="text-white text-sm font-medium mb-1">Word Count</h4>
                <span className="text-gray-300">{previewData.word_count} words</span>
              </div>
            )}
            {previewData?.estimated_read_time && (
              <div className="bg-white/5 rounded-lg p-3">
                <h4 className="text-white text-sm font-medium mb-1">Read Time</h4>
                <span className="text-gray-300">{previewData.estimated_read_time}</span>
              </div>
            )}
            {previewData?.seo_score && (
              <div className="bg-white/5 rounded-lg p-3">
                <h4 className="text-white text-sm font-medium mb-1">SEO Score</h4>
                <span className="text-gray-300">{previewData.seo_score}/100</span>
              </div>
            )}
          </div>

          {/* Strategic Value */}
          {preview.strategic_value && (
            <div>
              <h3 className="text-white font-medium mb-3">Strategic Value</h3>
              <p className="text-gray-300">{preview.strategic_value}</p>
            </div>
          )}

          {/* Feedback Section for Pending */}
          {preview.status === 'pending' && (
            <div>
              <label className="block text-white font-medium mb-2">
                Optional Feedback/Instructions:
              </label>
              <Textarea
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="Add any specific instructions or feedback for this article..."
                className="bg-white/5 border-white/10 text-white placeholder-gray-400"
                rows={3}
              />
            </div>
          )}

          {/* Previous Feedback */}
          {preview.client_feedback && (
            <div>
              <h3 className="text-white font-medium mb-3">Previous Feedback</h3>
              <p className="text-gray-300 bg-white/5 p-4 rounded border border-white/10">
                {preview.client_feedback}
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          {preview.status === 'pending' && (
            <div className="grid grid-cols-2 gap-3 w-full">
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  disabled={processing}
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  <Edit className="w-4 h-4 mr-1" />
                  Edit
                </Button>
                <Button
                  variant="outline"
                  disabled={processing}
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  <RefreshCw className="w-4 h-4 mr-1" />
                  Regenerate
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="destructive"
                  onClick={() => handleStatusUpdate('rejected', feedbackText)}
                  disabled={processing}
                >
                  <X className="w-4 h-4 mr-1" />
                  Reject
                </Button>
                <Button
                  onClick={() => handleStatusUpdate('approved', feedbackText)}
                  disabled={processing}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  <CheckCircle className="w-4 h-4 mr-1" />
                  Approve
                </Button>
              </div>
            </div>
          )}
          
          {preview.status === 'approved' && !preview.article_id && (
            <Button
              onClick={() => {
                onGenerateFullArticle(preview);
                onOpenChange(false);
              }}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white"
            >
              Generate Full Article
            </Button>
          )}
          
          {preview.article_id && (
            <Badge variant="outline" className="w-full justify-center text-green-400 border-green-400 py-2">
              Article Generated
            </Badge>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};