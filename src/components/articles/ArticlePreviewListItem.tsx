import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Eye, 
  ExternalLink, 
  Calendar,
  Clock,
  BarChart3,
  CheckCircle,
  X
} from 'lucide-react';
import { ArticlePreview, ArticlePreviewService } from '@/services/ArticlePreviewService';
import { toast } from '@/hooks/use-toast';
import { ArticlePreviewModal } from './ArticlePreviewModal';
import { ArticleBannerThumbnail } from './ArticleBannerThumbnail';
import { getTextDirectionClass, getTextDirection } from '@/utils/textDirection';
import ArticleBannerPreview from './ArticleBannerPreview';

interface ArticlePreviewListItemProps {
  preview: ArticlePreview;
  onPreviewUpdate: () => void;
  onGenerateFullArticle: (preview: ArticlePreview) => void;
}

export const ArticlePreviewListItem = ({ 
  preview, 
  onPreviewUpdate, 
  onGenerateFullArticle 
}: ArticlePreviewListItemProps) => {
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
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

  const handleStatusUpdate = async (status: 'approved' | 'rejected') => {
    if (!preview.id) return;
    
    setProcessing(true);
    
    try {
      await ArticlePreviewService.updatePreviewStatus(preview.id, status);
      
      toast({
        title: status === 'approved' ? "Preview Approved" : "Preview Rejected",
        description: `Article preview has been ${status}`,
        variant: status === 'approved' ? "default" : "destructive"
      });
      
      onPreviewUpdate();
      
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
    <>
      <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-lg p-4 hover:border-white/20 transition-colors">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          {/* YouTube Thumbnail */}
          <div className="lg:col-span-2">
            <div className="relative aspect-video rounded-lg overflow-hidden bg-gray-800">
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
          </div>

          {/* Title & Metadata */}
          <div className="lg:col-span-3">
            <h3 
              className={`text-white font-medium mb-1 line-clamp-2 text-sm ${getTextDirectionClass(preview.suggested_title)}`}
              dir={getTextDirection(preview.suggested_title)}
            >
              {preview.suggested_title || preview.video_title || "Untitled Article"}
            </h3>
            <div className="flex items-center gap-3 text-xs text-gray-400">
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
                {preview.created_at && (
                  <>
                    {new Date(preview.created_at).toLocaleDateString()}
                    <span className="text-gray-500">•</span>
                    {new Date(preview.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </>
                )}
              </div>
              {(preview as any).video_duration && (
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {(preview as any).video_duration}
                </div>
              )}
            </div>
          </div>

          {/* Summary */}
          <div className="lg:col-span-2">
            <p 
              className={`text-gray-300 text-sm line-clamp-2 ${getTextDirectionClass(preview.summary)}`}
              dir={getTextDirection(preview.summary)}
            >
              {preview.summary}
            </p>
          </div>

          {/* Metrics */}
          <div className="lg:col-span-2">
            <div className="flex flex-col gap-1 text-xs text-gray-400">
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
              {previewData?.word_count && (
                <span>{previewData.word_count} words</span>
              )}
            </div>
          </div>

          {/* Status */}
          <div className="lg:col-span-1">
            <Badge className={getStatusColor(preview.status)}>
              {preview.status}
            </Badge>
          </div>

          {/* Actions */}
          <div className="lg:col-span-2 flex gap-1">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowModal(true)}
              className="border-white/20 bg-white text-black hover:bg-gray-100 transition-all duration-200"
            >
              <Eye className="w-3 h-3 hover-scale" />
            </Button>
            
            {preview.video_url && (
              <a 
                href={preview.video_url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center"
              >
                <Button
                  size="sm"
                  variant="outline"
                  className="border-white/20 bg-white text-black hover:bg-gray-100 transition-all duration-200"
                >
                  <ExternalLink className="w-3 h-3 hover-scale" />
                </Button>
              </a>
            )}

            {/* Approve/Reject buttons for pending status */}
            {preview.status === 'pending' && (
              <>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => handleStatusUpdate('rejected')}
                  disabled={processing}
                  className="px-2 transition-all duration-200"
                >
                  <X className="w-3 h-3 hover-scale" />
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleStatusUpdate('approved')}
                  disabled={processing}
                  className="bg-green-600 hover:bg-green-700 text-white px-2 transition-all duration-200"
                >
                  <CheckCircle className="w-3 h-3 hover-scale" />
                </Button>
              </>
            )}

            {/* Generate Full Article button for approved status */}
            {preview.status === 'approved' && !preview.article_id && (
              <Button
                size="sm"
                onClick={handleGenerateArticle}
                disabled={generating}
                className="bg-blue-600 hover:bg-blue-700 text-white transition-all duration-200 relative"
              >
                {generating ? (
                  <>
                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></div>
                    Generating...
                  </>
                ) : (
                  'Generate'
                )}
              </Button>
            )}
          </div>
        </div>
        
        {/* Banner Generation Section - Only for Approved Previews */}
        {preview.status === 'approved' && (
          <div className="mt-4 pt-4 border-t border-white/10">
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
      </div>

      <ArticlePreviewModal
        preview={preview}
        open={showModal}
        onOpenChange={setShowModal}
        onPreviewUpdate={onPreviewUpdate}
        onGenerateFullArticle={handleGenerateArticle}
        generating={generating}
      />
    </>
  );
};