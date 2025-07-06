import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import ArticleBannerPreview from './ArticleBannerPreview';

interface ArticlePreviewCardProps {
  preview: ArticlePreview;
  onPreviewUpdate: () => void;
  onGenerateFullArticle: (preview: ArticlePreview) => void;
}

export const ArticlePreviewCard = ({ 
  preview, 
  onPreviewUpdate, 
  onGenerateFullArticle 
}: ArticlePreviewCardProps) => {
  const navigate = useNavigate();
  const [feedbackText, setFeedbackText] = useState('');
  const [processing, setProcessing] = useState(false);
  const [generating, setGenerating] = useState(false);

  const handleGenerateArticle = async () => {
    setGenerating(true);
    try {
      await onGenerateFullArticle(preview);
      toast({
        title: "Article Generation Started",
        description: "Your article is being generated in the background",
        variant: "default"
      });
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

  // Parse preview data if it exists in preview_data field
  const previewData = preview.preview_data ? JSON.parse(preview.preview_data) : null;

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10 hover:border-white/20 transition-colors">
      <CardHeader className="pb-4">
        {/* YouTube Thumbnail */}
        <div className="relative aspect-video rounded-lg overflow-hidden bg-gray-800 mb-4">
          <img
            src={`https://img.youtube.com/vi/${preview.video_id}/hqdefault.jpg`}
            alt={preview.video_title || preview.suggested_title}
            className="w-full h-full object-cover"
            onError={(e) => {
              // Fallback to a placeholder if thumbnail fails to load
              e.currentTarget.src = 'https://images.unsplash.com/photo-1488590528505-98d2b5aba04b?w=480&h=360&fit=crop';
            }}
          />
          {(preview as any).video_duration && (
            <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
              {(preview as any).video_duration}
            </div>
          )}
          {preview.video_url && (
            <a 
              href={preview.video_url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="absolute inset-0 flex items-center justify-center bg-black/0 hover:bg-black/30 transition-colors group"
            >
              <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="w-0 h-0 border-l-4 border-l-white border-t-2 border-t-transparent border-b-2 border-b-transparent ml-1"></div>
              </div>
            </a>
          )}
        </div>
        
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle 
              className={`text-white text-lg mb-2 font-normal ${getTextDirectionClass(preview.suggested_title)}`}
              dir={getTextDirection(preview.suggested_title)}
            >
              {preview.suggested_title || preview.video_title || "Untitled Article"}
            </CardTitle>
            <div className="flex items-center gap-4 text-sm text-gray-400">
              <div className="flex items-center gap-1">
                <Eye className="w-3 h-3" />
                <button
                  onClick={() => navigate('/channels')}
                  className="text-blue-400 hover:text-blue-300 hover:underline cursor-pointer transition-colors"
                  title="Go to Channels Settings"
                >
                  {preview.channel_name}
                </button>
              </div>
              <div className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {preview.created_at && new Date(preview.created_at).toLocaleDateString()}
              </div>
              {(preview as any).video_duration && (
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {(preview as any).video_duration}
                </div>
              )}
              {previewData?.estimated_read_time && (
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {previewData.estimated_read_time}
                </div>
              )}
              {previewData?.seo_score && (
                <div className="flex items-center gap-1">
                  <BarChart3 className="w-3 h-3" />
                  SEO: {previewData.seo_score}/100
                </div>
              )}
            </div>
          </div>
          <Badge className={getStatusColor(preview.status)}>
            {preview.status}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Video Metadata */}
        <div className="bg-white/5 rounded-lg p-3">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-white text-sm font-medium">Original Video</h4>
            {preview.video_url && (
              <a 
                href={preview.video_url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center text-blue-400 hover:text-blue-300 text-xs"
              >
                <ExternalLink className="w-3 h-3 mr-1" />
                Watch
              </a>
            )}
          </div>
          <p 
            className={`text-gray-300 ${getTextDirectionClass(preview.video_title || '')}`}
            dir={getTextDirection(preview.video_title || '')}
          >
            {preview.video_title || "No video title available"}
          </p>
        </div>

        {/* Summary */}
        <div>
          <h4 className="text-white text-sm font-medium mb-2">Summary</h4>
          <p 
            className={`text-gray-300 text-sm leading-relaxed ${getTextDirectionClass(preview.summary)}`}
            dir={getTextDirection(preview.summary)}
          >
            {preview.summary}
          </p>
        </div>

        {/* Outline */}
        {previewData?.outline && Array.isArray(previewData.outline) && (
          <div>
            <h4 className="text-white text-sm font-medium mb-2">Article Outline</h4>
            <ol className={`text-gray-300 text-sm space-y-1 ${getTextDirectionClass(previewData.outline.join(' '))}`}>
              {previewData.outline.map((point: string, index: number) => (
                <li 
                  key={index} 
                  className={`flex ${getTextDirectionClass(point)}`}
                  dir={getTextDirection(point)}
                >
                  <span className="text-blue-400 mr-2 font-medium">{index + 1}.</span>
                  <span>{point}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* Strategic Fit */}
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-white text-sm font-medium mb-1">Strategic Fit</h4>
            <Badge variant="outline" className="text-blue-400 border-blue-400">
              {preview.strategic_fit || 'General Content'}
            </Badge>
          </div>
          {previewData?.word_count && (
            <div className="text-right">
              <h4 className="text-white text-sm font-medium mb-1">Est. Word Count</h4>
              <span className="text-gray-300 text-sm">{previewData.word_count} words</span>
            </div>
          )}
        </div>

        {/* Strategic Value */}
        {preview.strategic_value && (
          <div>
            <h4 className="text-white text-sm font-medium mb-2">Strategic Value</h4>
          <p 
            className={`text-gray-300 text-sm ${getTextDirectionClass(preview.strategic_value)}`}
            dir={getTextDirection(preview.strategic_value)}
          >
            {preview.strategic_value}
          </p>
          </div>
        )}

        {/* Banner Generation Section - Only for Approved Previews */}
        {preview.status === 'approved' && (
          <div className="border-t border-white/10 pt-4">
            <ArticleBannerPreview
              articleId={preview.id}
              articleTitle={preview.suggested_title}
              articleSummary={preview.summary}
              channelName={preview.channel_name}
              onBannerGenerated={(bannerUrl) => {
                console.log('Banner generated for preview:', bannerUrl);
                toast({
                  title: "Banner Generated",
                  description: "Article banner has been created successfully",
                });
              }}
            />
          </div>
        )}

        {/* Feedback Section for Pending */}
        {preview.status === 'pending' && (
          <div className="border-t border-white/10 pt-4">
            <label className="block text-sm text-gray-400 mb-2">
              Optional Feedback/Instructions:
            </label>
            <Textarea
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Add any specific instructions or feedback for this article..."
              className="bg-white/5 border-white/10 text-white placeholder-gray-400 mb-3"
              rows={2}
            />
          </div>
        )}

        {/* Previous Feedback */}
        {preview.client_feedback && (
          <div className="border-t border-white/10 pt-4">
            <h4 className="text-white text-sm font-medium mb-2">Previous Feedback</h4>
            <p 
              className={`text-gray-300 text-sm bg-white/5 p-3 rounded border border-white/10 ${getTextDirectionClass(preview.client_feedback)}`}
              dir={getTextDirection(preview.client_feedback)}
            >
              {preview.client_feedback}
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="border-t border-white/10 pt-4">
          {preview.status === 'pending' && (
            <div className="grid grid-cols-2 gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={processing}
                className="border-white/20 bg-white text-black hover:bg-gray-100 transition-all duration-200"
              >
                <Edit className="w-3 h-3 mr-1 hover-scale" />
                Edit
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={processing}
                className="border-white/20 bg-white text-black hover:bg-gray-100 transition-all duration-200"
              >
                <RefreshCw className="w-3 h-3 mr-1 hover-scale" />
                Regenerate
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => handleStatusUpdate('rejected', feedbackText)}
                disabled={processing}
                className="transition-all duration-200"
              >
                <X className="w-3 h-3 mr-1 hover-scale" />
                Reject
              </Button>
              <Button
                size="sm"
                onClick={() => handleStatusUpdate('approved', feedbackText)}
                disabled={processing}
                className="bg-green-600 hover:bg-green-700 text-white transition-all duration-200"
              >
                <CheckCircle className="w-3 h-3 mr-1 hover-scale" />
                Approve
              </Button>
            </div>
          )}
          
          {preview.status === 'approved' && !preview.article_id && (
            <Button
              size="sm"
              onClick={handleGenerateArticle}
              disabled={generating}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white transition-all duration-200 relative"
            >
              {generating ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Generating Full Article...
                </>
              ) : (
                'Generate Full Article'
              )}
            </Button>
          )}
          
          {preview.article_id && (
            <Badge variant="outline" className="w-full justify-center text-green-400 border-green-400">
              Article Generated
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
};