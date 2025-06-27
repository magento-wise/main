
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Eye, CheckCircle, X, MessageSquare, ExternalLink, Sparkles } from 'lucide-react';
import { ArticlePreview, ArticlePreviewService } from '@/services/ArticlePreviewService';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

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
  const { user } = useAuth();
  const [feedbackText, setFeedbackText] = useState<{ [key: string]: string }>({});
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());
  const [lastLogin, setLastLogin] = useState<string | null>(null);

  // Load user's last login time to compare with preview creation times
  useState(() => {
    const loadLastLogin = async () => {
      if (!user) return;
      
      const { data, error } = await supabase
        .from('profiles')
        .select('last_login')
        .eq('id', user.id)
        .single();
        
      if (!error && data?.last_login) {
        setLastLogin(data.last_login);
      }
    };
    
    loadLastLogin();
  });

  const isNewSinceLastVisit = (createdAt: string) => {
    if (!lastLogin) return false;
    return new Date(createdAt) > new Date(lastLogin);
  };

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
      {previews.map((preview) => {
        const isNew = isNewSinceLastVisit(preview.created_at);
        
        return (
          <div key={preview.id} className={`bg-white/5 backdrop-blur-md border rounded-lg p-6 transition-all duration-300 ${
            isNew ? 'border-blue-400/40 shadow-blue-400/20 shadow-lg' : 'border-white/10'
          } hover:bg-white/10`}>
            <div className="grid grid-cols-1 lg:grid-cols-6 gap-4 items-start">
              {/* Video Info */}
              <div className="lg:col-span-1">
                <div className="flex items-center space-x-2 mb-2">
                  <Eye className="w-4 h-4 text-blue-400" />
                  <span className="text-sm text-gray-400">Video</span>
                  {isNew && (
                    <Badge variant="outline" className="text-blue-400 border-blue-400 text-xs">
                      <Sparkles className="w-3 h-3 mr-1" />
                      New
                    </Badge>
                  )}
                </div>
                <div className="space-y-1">
                  <h4 className="text-white text-sm font-medium truncate" title={preview.video_title || 'Unknown Video'}>
                    {preview.video_title || 'Unknown Video'}
                  </h4>
                  <p className="text-gray-400 text-xs">{preview.channel_name || 'Unknown Channel'}</p>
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
                    <Button
                      size="sm"
                      onClick={() => onGenerateFullArticle(preview)}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      Generate Article
                    </Button>
                  )}
                  
                  {preview.article_id && (
                    <Badge variant="outline" className="text-green-400 border-green-400">
                      Article Generated
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {/* Feedback Section */}
            {preview.status === 'pending' && (
              <div className="mt-4 pt-4 border-t border-white/10">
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
              <div className="mt-4 pt-4 border-t border-white/10">
                <label className="block text-sm text-gray-400 mb-2">Previous Feedback:</label>
                <p className="text-gray-300 text-sm bg-white/5 p-3 rounded border border-white/10">
                  {preview.client_feedback}
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
