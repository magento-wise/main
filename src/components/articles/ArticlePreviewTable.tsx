
import { useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Youtube, Eye, MessageSquare, CheckCircle, XCircle, Zap } from 'lucide-react';
import { ArticlePreview, ArticlePreviewService } from '@/services/ArticlePreviewService';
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
  const [selectedPreview, setSelectedPreview] = useState<ArticlePreview | null>(null);
  const [feedback, setFeedback] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const getStatusBadge = (status: string) => {
    const colors = {
      'pending': 'bg-yellow-500/20 text-yellow-400',
      'approved': 'bg-green-500/20 text-green-400',
      'rejected': 'bg-red-500/20 text-red-400'
    };
    return colors[status] || 'bg-gray-500/20 text-gray-400';
  };

  const handleApprove = async (preview: ArticlePreview) => {
    setIsSubmitting(true);
    try {
      await ArticlePreviewService.updatePreviewStatus(preview.id!, 'approved');
      toast({
        title: "Preview Approved",
        description: "The article preview has been approved for full generation."
      });
      onPreviewUpdate();
      onGenerateFullArticle(preview);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to approve preview",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReject = async (preview: ArticlePreview) => {
    setIsSubmitting(true);
    try {
      await ArticlePreviewService.updatePreviewStatus(preview.id!, 'rejected', feedback);
      toast({
        title: "Preview Rejected",
        description: "The article preview has been rejected."
      });
      onPreviewUpdate();
      setSelectedPreview(null);
      setFeedback('');
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to reject preview",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFeedbackSubmit = async (preview: ArticlePreview, newFeedback: string) => {
    setIsSubmitting(true);
    try {
      await ArticlePreviewService.updatePreviewStatus(preview.id!, 'approved', newFeedback);
      toast({
        title: "Feedback Submitted",
        description: "Your feedback has been saved and the preview approved."
      });
      onPreviewUpdate();
      onGenerateFullArticle(preview);
      setSelectedPreview(null);
      setFeedback('');
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to submit feedback",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGenerateFullArticle = async (preview: ArticlePreview) => {
    setIsSubmitting(true);
    try {
      await onGenerateFullArticle(preview);
      toast({
        title: "Article Generation Started",
        description: "Full article generation has been started for this preview."
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to start article generation",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="border border-white/10 rounded-lg overflow-hidden bg-white/5 backdrop-blur-md">
        <Table>
          <TableHeader>
            <TableRow className="border-white/10 hover:bg-white/5">
              <TableHead className="text-white">Video</TableHead>
              <TableHead className="text-white">Suggested Title</TableHead>
              <TableHead className="text-white">Summary</TableHead>
              <TableHead className="text-white">Strategic Fit</TableHead>
              <TableHead className="text-white">Status</TableHead>
              <TableHead className="text-white">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {previews.map((preview) => (
              <TableRow key={preview.id} className="border-white/10 hover:bg-white/5">
                <TableCell>
                  <div className="flex items-center gap-3">
                    {preview.video_url && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-400 hover:text-red-300 hover:bg-red-500/10 p-2 h-auto"
                        onClick={() => window.open(preview.video_url, '_blank')}
                        title="Watch source video"
                      >
                        <Youtube className="w-4 h-4" />
                      </Button>
                    )}
                    <div>
                      <p className="text-white text-sm font-medium truncate max-w-[200px]">
                        {preview.video_title}
                      </p>
                      <p className="text-gray-400 text-xs">
                        {preview.channel_name}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-white max-w-[250px]">
                  <p className="truncate" title={preview.suggested_title}>
                    {preview.suggested_title}
                  </p>
                </TableCell>
                <TableCell className="text-gray-300 max-w-[300px]">
                  <p className="text-sm line-clamp-2" title={preview.summary}>
                    {preview.summary}
                  </p>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="text-blue-400 border-blue-400">
                    {preview.strategic_fit || 'General'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge className={getStatusBadge(preview.status)}>
                    {preview.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/10"
                          onClick={() => setSelectedPreview(preview)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl bg-slate-900 border-white/10">
                        <DialogHeader>
                          <DialogTitle className="text-white">Article Preview Details</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 text-white">
                          <div>
                            <h4 className="font-semibold text-blue-400">Suggested Title:</h4>
                            <p>{preview.suggested_title}</p>
                          </div>
                          <div>
                            <h4 className="font-semibold text-blue-400">Summary:</h4>
                            <p className="text-gray-300">{preview.summary}</p>
                          </div>
                          <div>
                            <h4 className="font-semibold text-blue-400">Strategic Value:</h4>
                            <p className="text-gray-300">{preview.strategic_value}</p>
                          </div>
                          {preview.client_feedback && (
                            <div>
                              <h4 className="font-semibold text-blue-400">Client Feedback:</h4>
                              <p className="text-gray-300">{preview.client_feedback}</p>
                            </div>
                          )}
                        </div>
                      </DialogContent>
                    </Dialog>

                    {preview.status === 'pending' && (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-green-400 hover:text-green-300 hover:bg-green-500/10"
                          onClick={() => handleApprove(preview)}
                          disabled={isSubmitting}
                        >
                          <CheckCircle className="w-4 h-4" />
                        </Button>

                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-orange-400 hover:text-orange-300 hover:bg-orange-500/10"
                            >
                              <MessageSquare className="w-4 h-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="bg-slate-900 border-white/10">
                            <DialogHeader>
                              <DialogTitle className="text-white">Provide Feedback & Approve</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                              <Textarea
                                placeholder="Optional: Provide direction or feedback for the article generation..."
                                value={feedback}
                                onChange={(e) => setFeedback(e.target.value)}
                                className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                              />
                              <div className="flex gap-2 justify-end">
                                <Button
                                  variant="outline"
                                  onClick={() => handleFeedbackSubmit(preview, feedback)}
                                  disabled={isSubmitting}
                                  className="bg-green-600 hover:bg-green-700 text-white border-green-600"
                                >
                                  Submit & Approve
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>

                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                          onClick={() => handleReject(preview)}
                          disabled={isSubmitting}
                        >
                          <XCircle className="w-4 h-4" />
                        </Button>
                      </>
                    )}

                    {preview.status === 'approved' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-purple-400 hover:text-purple-300 hover:bg-purple-500/10"
                        onClick={() => handleGenerateFullArticle(preview)}
                        disabled={isSubmitting}
                        title="Generate Full Article"
                      >
                        <Zap className="w-4 h-4 mr-1" />
                        Generate Article
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {previews.length === 0 && (
        <div className="text-center py-8 text-gray-400">
          No article previews found. Generate previews from your YouTube videos first.
        </div>
      )}
    </>
  );
};
