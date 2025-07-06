
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Eye, CheckCircle, X, MessageSquare, ExternalLink, Trash2, Sparkles } from 'lucide-react';
import { ArticlePreview, ArticlePreviewService } from '@/services/ArticlePreviewService';
import { BulkActionsBar } from './BulkActionsBar';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useArticleBannerGeneration } from '@/hooks/useArticleBannerGeneration';

interface ArticlePreviewTableProps {
  previews: ArticlePreview[];
  onPreviewUpdate: () => void;
  onGenerateFullArticle: (preview: ArticlePreview) => void;
}

export const ArticlePreviewTable = ({ 
  previews, 
  onPreviewUpdate, 
  onGenerateFullArticle 
}: ArticlePreviewTableProps) => {
  const [feedbackText, setFeedbackText] = useState<{ [key: string]: string }>({});
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());
  const [selectedPreviews, setSelectedPreviews] = useState<string[]>([]);
  const [bulkProcessing, setBulkProcessing] = useState(false);

  const { generateBannerForArticle, generatingArticles } = useArticleBannerGeneration({
    onSuccess: (articleId, bannerUrl) => {
      console.log('Banner generated successfully for article:', articleId);
      // Optionally refresh the data or show additional UI feedback
    }
  });

  const handleStatusUpdate = async (preview: ArticlePreview, status: 'approved' | 'rejected', feedback?: string) => {
    if (!preview.id) return;
    
    setProcessingIds(prev => new Set([...prev, preview.id!]));
    
    try {
      await ArticlePreviewService.updatePreviewStatus(preview.id, status, feedback);
      
      toast({
        title: status === 'approved' ? "Preview Approved" : "Preview Rejected",
        description: `Article preview has been ${status}`,
        variant: status === 'approved' ? "default" : "destructive"
      });
      
      onPreviewUpdate();
      
      // Clear feedback text
      setFeedbackText(prev => ({ ...prev, [preview.id!]: '' }));
      
    } catch (error) {
      console.error(`Error updating preview status:`, error);
      toast({
        title: "Error",
        description: `Failed to ${status} preview`,
        variant: "destructive"
      });
    } finally {
      setProcessingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(preview.id!);
        return newSet;
      });
    }
  };

  const handleFeedbackChange = (previewId: string, value: string) => {
    setFeedbackText(prev => ({ ...prev, [previewId]: value }));
  };

  const handleSelectPreview = (previewId: string) => {
    setSelectedPreviews(prev => 
      prev.includes(previewId) 
        ? prev.filter(id => id !== previewId)
        : [...prev, previewId]
    );
  };

  const handleSelectAll = () => {
    const allIds = previews.map(p => p.id).filter(Boolean) as string[];
    setSelectedPreviews(selectedPreviews.length === allIds.length ? [] : allIds);
  };

  const handleBulkDelete = async (ids: string[]) => {
    setBulkProcessing(true);
    try {
      const { error } = await supabase
        .from('article_previews')
        .delete()
        .in('id', ids);

      if (error) throw error;

      toast({
        title: "Success",
        description: `Deleted ${ids.length} article preview${ids.length > 1 ? 's' : ''}`,
      });

      setSelectedPreviews([]);
      onPreviewUpdate();
    } catch (error) {
      console.error('Error deleting previews:', error);
      toast({
        title: "Error",
        description: "Failed to delete previews",
        variant: "destructive"
      });
    } finally {
      setBulkProcessing(false);
    }
  };

  const handleBulkApprove = async (ids: string[]) => {
    setBulkProcessing(true);
    try {
      const { error } = await supabase
        .from('article_previews')
        .update({ status: 'approved', approved_at: new Date().toISOString() })
        .in('id', ids);

      if (error) throw error;

      toast({
        title: "Success",
        description: `Approved ${ids.length} article preview${ids.length > 1 ? 's' : ''}`,
      });

      setSelectedPreviews([]);
      onPreviewUpdate();
    } catch (error) {
      console.error('Error approving previews:', error);
      toast({
        title: "Error",
        description: "Failed to approve previews",
        variant: "destructive"
      });
    } finally {
      setBulkProcessing(false);
    }
  };

  const handleBulkReject = async (ids: string[]) => {
    setBulkProcessing(true);
    try {
      const { error } = await supabase
        .from('article_previews')
        .update({ status: 'rejected' })
        .in('id', ids);

      if (error) throw error;

      toast({
        title: "Success",
        description: `Rejected ${ids.length} article preview${ids.length > 1 ? 's' : ''}`,
      });

      setSelectedPreviews([]);
      onPreviewUpdate();
    } catch (error) {
      console.error('Error rejecting previews:', error);
      toast({
        title: "Error",
        description: "Failed to reject previews",
        variant: "destructive"
      });
    } finally {
      setBulkProcessing(false);
    }
  };

  const handleBulkExport = async (ids: string[]) => {
    try {
      const previewsToExport = previews.filter(p => ids.includes(p.id!));
      const exportData = JSON.stringify(previewsToExport, null, 2);
      
      const blob = new Blob([exportData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `article-previews-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: "Success",
        description: `Exported ${ids.length} article preview${ids.length > 1 ? 's' : ''}`,
      });
    } catch (error) {
      console.error('Error exporting previews:', error);
      toast({
        title: "Error",
        description: "Failed to export previews",
        variant: "destructive"
      });
    }
  };

  if (previews.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400">
        <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <p>No article previews found</p>
        <p className="text-sm mt-2">Generate some previews to get started</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Bulk Actions Bar */}
      <BulkActionsBar
        selectedCount={selectedPreviews.length}
        selectedArticles={selectedPreviews}
        onClearSelection={() => setSelectedPreviews([])}
        onBulkApprove={handleBulkApprove}
        onBulkReject={handleBulkReject}
        onBulkDelete={handleBulkDelete}
        onBulkExport={handleBulkExport}
        publishingMode="manual"
      />

      {/* Select All Header */}
      {previews.length > 0 && (
        <div className="flex items-center gap-3 mb-4 p-3 bg-white/5 rounded-lg">
          <Checkbox
            checked={selectedPreviews.length === previews.length && previews.length > 0}
            onCheckedChange={handleSelectAll}
            className="border-white/20"
          />
          <span className="text-sm text-gray-300">
            Select all ({previews.length} articles)
          </span>
          {selectedPreviews.length > 0 && (
            <span className="text-sm text-blue-400 ml-2">
              {selectedPreviews.length} selected
            </span>
          )}
        </div>
      )}

      {/* Articles List */}
      {previews.map((preview) => (
        <div key={preview.id} className="bg-white/5 backdrop-blur-md border border-white/10 rounded-lg p-6">
          <div className="flex items-start gap-4">
            {/* Selection Checkbox */}
            <div className="pt-1">
              <Checkbox
                checked={selectedPreviews.includes(preview.id!)}
                onCheckedChange={() => handleSelectPreview(preview.id!)}
                className="border-white/20"
              />
            </div>

            {/* Main Content Grid */}
            <div className="flex-1">
              <div className="grid grid-cols-1 lg:grid-cols-6 gap-4 items-start">
                {/* Video Info */}
                <div className="lg:col-span-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <Eye className="w-4 h-4 text-blue-400" />
                    <span className="text-sm text-gray-400">Video</span>
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-white text-sm font-medium truncate" title={preview.video_title || 'Unknown Video'}>
                      {preview.video_title || 'Unknown Video'}
                    </h4>
                    <p className="text-gray-400 text-xs">{preview.channel_name || 'Unknown Channel'}</p>
                    {(preview as any).video_duration && (
                      <div className="flex items-center mt-1">
                        <span className="text-xs text-blue-400 bg-blue-400/10 px-2 py-0.5 rounded">
                          {(preview as any).video_duration}
                        </span>
                      </div>
                    )}
                    {preview.video_url && (
                      <a 
                        href={preview.video_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="inline-flex items-center text-blue-400 hover:text-blue-300 text-xs"
                      >
                        <ExternalLink className="w-3 h-3 mr-1" />
                        View Video
                      </a>
                    )}
                  </div>
                </div>

                {/* Suggested Title */}
                <div className="lg:col-span-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="text-sm text-gray-400">Suggested Title</span>
                  </div>
                  <p className="text-white text-sm font-medium">
                    {preview.suggested_title}
                  </p>
                </div>

                {/* Summary */}
                <div className="lg:col-span-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="text-sm text-gray-400">Summary</span>
                  </div>
                  <p className="text-gray-300 text-sm line-clamp-3">
                    {preview.summary}
                  </p>
                </div>

                {/* Strategic Fit */}
                <div className="lg:col-span-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="text-sm text-gray-400">Strategic Fit</span>
                  </div>
                  <Badge variant="outline" className="text-blue-400 border-blue-400">
                    {preview.strategic_fit || 'General Content'}
                  </Badge>
                  <p className="text-gray-400 text-xs mt-2 line-clamp-2">
                    {preview.strategic_value}
                  </p>
                </div>

                {/* Status */}
                <div className="lg:col-span-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="text-sm text-gray-400">Status</span>
                  </div>
                  <Badge 
                    variant={preview.status === 'approved' ? 'default' : preview.status === 'rejected' ? 'destructive' : 'secondary'}
                    className={
                      preview.status === 'approved' ? 'bg-green-600 text-white' :
                      preview.status === 'rejected' ? 'bg-red-600 text-white' :
                      'bg-yellow-600 text-white'
                    }
                  >
                    {preview.status}
                  </Badge>
                </div>

                {/* Actions */}
                <div className="lg:col-span-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="text-sm text-gray-400">Actions</span>
                  </div>
                  <div className="flex flex-col space-y-2">
                    {preview.status === 'pending' && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => handleStatusUpdate(preview, 'approved', feedbackText[preview.id!])}
                          disabled={processingIds.has(preview.id!)}
                          className="bg-green-600 hover:bg-green-700 text-white"
                        >
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleStatusUpdate(preview, 'rejected', feedbackText[preview.id!])}
                          disabled={processingIds.has(preview.id!)}
                        >
                          <X className="w-3 h-3 mr-1" />
                          Reject
                        </Button>
                      </>
                    )}
                    
                    {preview.status === 'approved' && !preview.article_id && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => onGenerateFullArticle(preview)}
                          className="bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          Generate Article
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => generateBannerForArticle(preview.id!, preview.suggested_title)}
                          disabled={generatingArticles.has(preview.id!)}
                          className="bg-purple-600 hover:bg-purple-700 text-white"
                        >
                          <Sparkles className="w-3 h-3 mr-1" />
                          {generatingArticles.has(preview.id!) ? 'Generating...' : 'Generate Banner'}
                        </Button>
                      </>
                    )}
                    
                    {preview.article_id && (
                      <>
                        <Badge variant="outline" className="text-green-400 border-green-400">
                          Article Generated
                        </Badge>
                        <Button
                          size="sm"
                          onClick={() => generateBannerForArticle(preview.article_id!, preview.suggested_title)}
                          disabled={generatingArticles.has(preview.article_id!)}
                          className="bg-purple-600 hover:bg-purple-700 text-white"
                        >
                          <Sparkles className="w-3 h-3 mr-1" />
                          {generatingArticles.has(preview.article_id!) ? 'Generating...' : 'Generate Banner'}
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Feedback Section */}
          {preview.status === 'pending' && (
            <div className="mt-4 pt-4 border-t border-white/10 ml-8">
              <label className="block text-sm text-gray-400 mb-2">
                Optional Feedback/Instructions:
              </label>
              <Textarea
                value={feedbackText[preview.id!] || ''}
                onChange={(e) => handleFeedbackChange(preview.id!, e.target.value)}
                placeholder="Add any specific instructions or feedback for this article..."
                className="bg-white/5 border-white/10 text-white placeholder-gray-400"
                rows={2}
              />
            </div>
          )}

          {/* Show existing feedback if any */}
          {preview.client_feedback && (
            <div className="mt-4 pt-4 border-t border-white/10 ml-8">
              <label className="block text-sm text-gray-400 mb-2">Previous Feedback:</label>
              <p className="text-gray-300 text-sm bg-white/5 p-3 rounded border border-white/10">
                {preview.client_feedback}
              </p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
