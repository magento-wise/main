import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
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
import { getTextDirectionClass, getTextDirection } from '@/utils/textDirection';

interface ArticlePreviewModalProps {
  preview: ArticlePreview;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPreviewUpdate: () => void;
  onGenerateFullArticle: (preview?: ArticlePreview) => void;
  generating?: boolean;
}

export const ArticlePreviewModal = ({ 
  preview, 
  open, 
  onOpenChange, 
  onPreviewUpdate, 
  onGenerateFullArticle,
  generating: parentGenerating = false
}: ArticlePreviewModalProps) => {
  const navigate = useNavigate();
  const [feedbackText, setFeedbackText] = useState('');
  const [processing, setProcessing] = useState(false);
  const [generating, setGenerating] = useState(false);
  
  const isGenerating = parentGenerating || generating;

  const handleGenerateArticle = async () => {
    setGenerating(true);
    try {
      await onGenerateFullArticle();
      toast({
        title: "Article Generation Started",
        description: "Your article is being generated in the background",
        variant: "default"
      });
      onOpenChange(false);
    } catch (error) {
      console.error('Error generating article:', error);
      toast({
        title: "Generation Error",
        description: "Failed to start article generation", 
        variant: "destructive"
      });
    } finally {
      // Keep generating state for a few seconds to show the animation
      setTimeout(() => setGenerating(false), 3000);
    }
  };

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
      <DialogContent className="max-w-4xl max-h-[95vh] overflow-y-auto bg-card border-border p-0">
        <div className="p-6">
          <DialogHeader>
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1 pr-4">
                <DialogTitle 
                  className={`text-card-foreground text-lg mb-3 leading-tight ${getTextDirectionClass(preview.suggested_title)}`}
                  dir={getTextDirection(preview.suggested_title)}
                >
                  {preview.suggested_title}
                </DialogTitle>
                <DialogDescription className="text-muted-foreground">
                  Review and manage this article preview before generating the full article
                </DialogDescription>
                <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Eye className="w-4 h-4" />
                    <button
                      onClick={() => navigate('/channels')}
                      className="text-blue-400 hover:text-blue-300 hover:underline cursor-pointer transition-colors truncate"
                      title="Go to Channels Settings"
                    >
                      {preview.channel_name}
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    <span>{preview.created_at && new Date(preview.created_at).toLocaleDateString()}</span>
                  </div>
                  {previewData?.estimated_read_time && (
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      <span>{previewData.estimated_read_time}</span>
                    </div>
                  )}
                  {previewData?.seo_score && (
                    <div className="flex items-center gap-1">
                      <BarChart3 className="w-4 h-4" />
                      <span>SEO: {previewData.seo_score}/100</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex-shrink-0">
                <Badge className={getStatusColor(preview.status)}>
                  {preview.status}
                </Badge>
              </div>
            </div>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* Full Video Information */}
            <div className="bg-muted/20 rounded-lg p-4 border border-border">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
                <h3 className="text-card-foreground font-medium text-lg">Original Video</h3>
                {preview.video_url && (
                  <a 
                    href={preview.video_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-primary hover:text-primary/80 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4 mr-1" />
                    Watch Video
                  </a>
                )}
              </div>
              <div className="space-y-2">
                <p 
                  className={`text-card-foreground font-medium ${getTextDirectionClass(preview.video_title || '')}`}
                  dir={getTextDirection(preview.video_title || '')}
                >
                  {preview.video_title}
                </p>
                <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                  <span>Channel: <button
                    onClick={() => navigate('/channels')}
                    className="text-blue-400 hover:text-blue-300 hover:underline cursor-pointer transition-colors"
                    title="Go to Channels Settings"
                  >
                    {preview.channel_name}
                  </button></span>
                  <span>Video ID: {preview.video_id}</span>
                  {preview.created_at && (
                    <span>Added: {new Date(preview.created_at).toLocaleString()}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Complete Preview Data */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Summary */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-foreground font-medium mb-3 text-lg">Article Summary</h3>
                  <div className="bg-muted/20 rounded-lg p-4 border border-border">
                    <p 
                      className={`text-foreground leading-relaxed ${getTextDirectionClass(preview.summary)}`}
                      dir={getTextDirection(preview.summary)}
                    >
                      {preview.summary}
                    </p>
                  </div>
                </div>

                
                {/* Strategic Value */}
                {preview.strategic_value && (
                  <div>
                    <h4 className="text-foreground font-medium mb-2">Strategic Value</h4>
                    <div className="bg-muted/20 rounded-lg p-3 border border-border">
                      <p 
                        className={`text-muted-foreground text-sm ${getTextDirectionClass(preview.strategic_value)}`}
                        dir={getTextDirection(preview.strategic_value)}
                      >
                        {preview.strategic_value}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Outline */}
              <div>
                {previewData?.outline && Array.isArray(previewData.outline) && (
                  <div>
                    <h3 className="text-foreground font-medium mb-3 text-lg">Article Outline</h3>
                    <div className="bg-muted/20 rounded-lg p-4 border border-border">
                      <ol className={`text-foreground space-y-2 ${getTextDirectionClass(previewData.outline.join(' '))}`}>
                        {previewData.outline.map((point: string, index: number) => (
                          <li 
                            key={index} 
                            className={`flex items-start ${getTextDirectionClass(point)}`}
                            dir={getTextDirection(point)}
                          >
                            <span className="text-primary mr-3 font-medium flex-shrink-0 mt-0.5">
                              {index + 1}.
                            </span>
                            <span className="flex-1">{point}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                )}
              </div>
            </div>

          {/* Quality Metrics Display */}
          <div>
            <h3 className="text-foreground font-medium mb-4 text-lg">Quality Metrics</h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 rounded-lg p-4 border border-blue-500/20">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-blue-400 text-sm font-medium">Strategic Fit</h4>
                  <BarChart3 className="w-4 h-4 text-blue-400" />
                </div>
                <Badge variant="outline" className="text-blue-400 border-blue-400 text-xs">
                  {preview.strategic_fit || 'General Content'}
                </Badge>
              </div>
              
              {previewData?.word_count && (
                <div className="bg-gradient-to-br from-green-500/10 to-green-600/5 rounded-lg p-4 border border-green-500/20">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-green-400 text-sm font-medium">Word Count</h4>
                    <Eye className="w-4 h-4 text-green-400" />
                  </div>
                  <span className="text-foreground font-semibold">{previewData.word_count.toLocaleString()}</span>
                  <span className="text-green-400 text-xs ml-1">words</span>
                </div>
              )}
              
              {previewData?.estimated_read_time && (
                <div className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 rounded-lg p-4 border border-purple-500/20">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-purple-400 text-sm font-medium">Read Time</h4>
                    <Clock className="w-4 h-4 text-purple-400" />
                  </div>
                  <span className="text-foreground font-semibold">{previewData.estimated_read_time}</span>
                </div>
              )}
              
              {previewData?.seo_score && (
                <div className="bg-gradient-to-br from-orange-500/10 to-orange-600/5 rounded-lg p-4 border border-orange-500/20">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-orange-400 text-sm font-medium">SEO Score</h4>
                    <BarChart3 className="w-4 h-4 text-orange-400" />
                  </div>
                  <div className="flex items-baseline">
                    <span className="text-foreground font-semibold text-lg">{previewData.seo_score}</span>
                    <span className="text-orange-400 text-sm ml-1">/100</span>
                  </div>
                  <div className="w-full bg-gray-700 rounded-full h-1.5 mt-2">
                    <div 
                      className="bg-orange-400 h-1.5 rounded-full transition-all duration-300" 
                      style={{ width: `${previewData.seo_score}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Feedback Section for Pending */}
          {preview.status === 'pending' && (
            <div className="bg-muted/20 rounded-lg p-4 border border-border">
              <label className="block text-foreground font-medium mb-3">
                Optional Feedback/Instructions:
              </label>
              <Textarea
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="Add any specific instructions or feedback for this article..."
                className="bg-background border-border text-foreground placeholder-muted-foreground min-h-[80px]"
                rows={3}
              />
            </div>
          )}

          {/* Previous Feedback */}
          {preview.client_feedback && (
            <div className="bg-muted/20 rounded-lg p-4 border border-border">
              <h3 className="text-foreground font-medium mb-3">Previous Feedback</h3>
              <p 
                className={`text-muted-foreground bg-muted/20 p-4 rounded border border-border ${getTextDirectionClass(preview.client_feedback)}`}
                dir={getTextDirection(preview.client_feedback)}
              >
                {preview.client_feedback}
              </p>
            </div>
          )}
        </div>
        </div>

        <DialogFooter className="p-6 pt-0">
          {preview.status === 'pending' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  disabled={processing}
                  className="bg-background text-foreground border-border hover:bg-muted transition-colors"
                >
                  <Edit className="w-4 h-4 mr-2" />
                  <span className="hidden sm:inline">Edit</span>
                </Button>
                <Button
                  variant="outline"
                  disabled={processing}
                  className="bg-background text-foreground border-border hover:bg-muted transition-colors"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  <span className="hidden sm:inline">Regenerate</span>
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="destructive"
                  onClick={() => handleStatusUpdate('rejected', feedbackText)}
                  disabled={processing}
                  className="transition-colors"
                >
                  <X className="w-4 h-4 mr-2" />
                  <span className="hidden sm:inline">Reject</span>
                </Button>
                <Button
                  onClick={() => handleStatusUpdate('approved', feedbackText)}
                  disabled={processing}
                  className="bg-green-600 hover:bg-green-700 text-white transition-colors"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  <span className="hidden sm:inline">Approve</span>
                </Button>
              </div>
            </div>
          )}
          
          {preview.status === 'approved' && !preview.article_id && (
            <Button
              onClick={handleGenerateArticle}
              disabled={isGenerating}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white transition-colors relative"
            >
              {isGenerating ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Generating Article...
                </>
              ) : (
                'Generate Full Article'
              )}
            </Button>
          )}
          
          {preview.article_id && (
            <div className="w-full flex justify-center">
              <Badge variant="outline" className="text-green-400 border-green-400 py-2 px-4">
                ✅ Article Generated Successfully
              </Badge>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};