import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Eye, 
  ExternalLink, 
  Calendar,
  Clock,
  BarChart3
} from 'lucide-react';
import { ArticlePreview } from '@/services/ArticlePreviewService';
import { ArticlePreviewModal } from './ArticlePreviewModal';
import { ArticleBannerThumbnail } from './ArticleBannerThumbnail';
import { getTextDirectionClass, getTextDirection } from '@/utils/textDirection';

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
  const [showModal, setShowModal] = useState(false);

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
          {/* Banner Thumbnail */}
          <div className="lg:col-span-2">
            <ArticleBannerThumbnail
              articleId={preview.id}
              articleTitle={preview.suggested_title}
              articleContent={preview.summary}
              articleCategory={preview.strategic_fit || 'general'}
              onBannerGenerated={onPreviewUpdate}
            />
          </div>

          {/* Title & Metadata */}
          <div className="lg:col-span-3">
            <h3 
              className={`text-white font-medium mb-1 line-clamp-2 ${getTextDirectionClass(preview.suggested_title)}`}
              dir={getTextDirection(preview.suggested_title)}
            >
              {preview.suggested_title}
            </h3>
            <div className="flex items-center gap-3 text-xs text-gray-400">
              <div className="flex items-center gap-1">
                <Eye className="w-3 h-3" />
                {preview.channel_name}
              </div>
              <div className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {preview.created_at && new Date(preview.created_at).toLocaleDateString()}
              </div>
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
          <div className="lg:col-span-2 flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowModal(true)}
              className="border-white/20 text-white hover:bg-white/10"
            >
              <Eye className="w-3 h-3 mr-1" />
              Preview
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
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  <ExternalLink className="w-3 h-3" />
                </Button>
              </a>
            )}
          </div>
        </div>
      </div>

      <ArticlePreviewModal
        preview={preview}
        open={showModal}
        onOpenChange={setShowModal}
        onPreviewUpdate={onPreviewUpdate}
        onGenerateFullArticle={onGenerateFullArticle}
      />
    </>
  );
};