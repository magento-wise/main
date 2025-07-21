import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown, ChevronUp, Play, Clock, Calendar, Check, X, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { formatVideoDuration } from '@/utils/timeFormat';
import { BulkSelectionProvider } from '@/contexts/BulkSelectionContext';
import { BulkActionBar } from '@/components/bulk/BulkActionBar';
import { BulkSelectionCheckbox, BulkSelectAllCheckbox } from '@/components/bulk/BulkSelectionCheckbox';
import { useBulkActions } from '@/hooks/useBulkActions';
import { showErrorToast, showSuccessToast } from '@/utils/toastUtils';
import { useProcessingArticles } from '@/hooks/useProcessingArticles';

interface ArticlePreview {
  id: string;
  video_id: string;
  video_title: string;
  video_url: string;
  channel_name: string;
  video_duration: string;
  summary: string;
  strategic_fit: string;
  strategic_value: string;
  created_at: string;
  user_id: string;
  customer_id: string;
}

interface NewSuggestionsContentProps {
  viewMode?: 'list' | 'grid';
  onArticleApproved?: (id: string, title: string) => void;
}

const NewSuggestionsContent: React.FC<NewSuggestionsContentProps> = ({ viewMode = 'grid', onArticleApproved }) => {
  const queryClient = useQueryClient();
  const [expandedCards, setExpandedCards] = React.useState<Set<string>>(new Set());
  const [approvingId, setApprovingId] = React.useState<string | null>(null);
  const [processingIds, setProcessingIds] = React.useState<Set<string>>(new Set()); // Track processing articles
  const { bulkApprove, bulkReject, bulkDelete } = useBulkActions('new_suggestions');

  // Fetch pending article previews
  const { data: previews = [], isLoading } = useQuery({
    queryKey: ['new-suggestions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('article_previews')
        .select(`
          id,
          video_id,
          video_title,
          video_url,
          channel_name,
          video_duration,
          summary,
          strategic_fit,
          strategic_value,
          created_at,
          user_id,
          customer_id
        `)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Filter out articles that are actually completed (moved to next stage)
      // but keep ones that are just processing
      return (data as ArticlePreview[]).filter(preview => {
        // Always show if not in processing state
        return true; // Let processing articles remain visible with animation
      });
    },
    refetchInterval: 5000, // Check every 5 seconds for articles that have moved to next stage
  });

  // Approve preview mutation
  const approveMutation = useMutation({
    mutationFn: async (previewId: string) => {
      setApprovingId(previewId);
      const { data: preview } = await supabase
        .from('article_previews')
        .select('suggested_title, customer_id, user_id')
        .eq('id', previewId)
        .single();

      if (!preview) throw new Error('Preview not found');

      // Update preview status to approved
      const { error: updateError } = await supabase
        .from('article_previews')
        .update({
          status: 'approved',
          approved_at: new Date().toISOString(),
          moved_to_generation_at: new Date().toISOString(),
        })
        .eq('id', previewId);

      if (updateError) throw updateError;

      // Create new article in queued_for_generation stage
      const { error: insertError } = await supabase
        .from('articles')
        .insert({
          customer_id: preview.customer_id,
          title: preview.suggested_title,
          preview_id: previewId,
          workflow_stage: 'queued_for_generation',
          queued_for_generation_at: new Date().toISOString(),
          status: 'pending'
        });

      if (insertError) throw insertError;

      return { previewId, title: preview.suggested_title };
    },
    onSuccess: (data) => {
      setApprovingId(null);
      // Add to processing state instead of immediately removing from view
      setProcessingIds(prev => new Set([...prev, data.previewId]));
      
      // Don't invalidate immediately - let the article stay visible with processing animation
      // queryClient.invalidateQueries({ queryKey: ['new-suggestions'] });
      
      // Show success toast with enhanced message
      showSuccessToast(
        'Article Approved! 🎉',
        "We're generating your full article now. Watch for the blinking indicator!"
      );
      
      // Notify parent about approval for processing tracking
      if (onArticleApproved) {
        onArticleApproved(data.previewId, data.title);
      }
    },
    onError: (error) => {
      setApprovingId(null);
      console.error('Error approving preview:', error);
      showErrorToast('Failed to approve article', error.message);
    },
  });

  // Reject preview mutation
  const rejectMutation = useMutation({
    mutationFn: async (previewId: string) => {
      const { error } = await supabase
        .from('article_previews')
        .update({
          status: 'rejected',
          rejected_at: new Date().toISOString(),
        })
        .eq('id', previewId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['new-suggestions'] });
      toast.success('Article preview rejected');
    },
    onError: (error) => {
      console.error('Error rejecting preview:', error);
      toast.error('Failed to reject article preview');
    },
  });

  const toggleExpanded = (previewId: string) => {
    const newExpanded = new Set(expandedCards);
    if (newExpanded.has(previewId)) {
      newExpanded.delete(previewId);
    } else {
      newExpanded.add(previewId);
    }
    setExpandedCards(newExpanded);
  };

  const formatDuration = (duration: string) => {
    return formatVideoDuration(duration);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-foreground">New Suggestions</h3>
          <Badge variant="secondary">Loading...</Badge>
        </div>
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-muted rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-3 bg-muted rounded w-full"></div>
                  <div className="h-3 bg-muted rounded w-2/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const allPreviewIds = previews.map(p => p.id);

  return (
    <div className="space-y-4">
      {/* Header with Bulk Select All */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
            <h3 className="text-lg font-semibold text-muted-foreground">New Suggestions</h3>
          {previews.length > 0 && (
            <BulkSelectAllCheckbox allIds={allPreviewIds} />
          )}
        </div>
        <Badge variant="secondary" className="bg-accent/20 text-accent-foreground border-accent/30">
          {previews.length} pending
        </Badge>
      </div>

      {previews.length === 0 ? (
        <Card className="text-center py-8">
          <CardContent>
            <div className="flex flex-col items-center space-y-4">
              <Play className="h-12 w-12 text-muted-foreground" />
              <div>
                <h4 className="text-lg font-medium text-foreground">No new suggestions</h4>
                <p className="text-sm text-muted-foreground">
                  Article previews from your connected YouTube channels will appear here
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className={`${viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-4'}`}>
          {previews.map((preview) => {
            const isExpanded = expandedCards.has(preview.id);
            const isProcessing = processingIds.has(preview.id);
            
            return (
              <Card key={preview.id} className={`relative border border-[#60A5FA] bg-[#1B1F2A] shadow-lg transition-all duration-300 ${isProcessing ? 'ring-2 ring-orange-400/50 shadow-orange-400/20 shadow-lg animate-pulse' : ''}`}>
                <CardHeader>
                  {/* Processing indicator overlay */}
                  {isProcessing && (
                    <div className="absolute inset-0 bg-gradient-to-r from-orange-500/20 to-yellow-500/20 backdrop-blur-sm rounded-lg border border-orange-400/50 z-10 flex items-center justify-center">
                      <div className="text-center">
                        <div className="flex items-center justify-center mb-2 space-x-1">
                          <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-yellow-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                          <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                        </div>
                        <p className="text-orange-200 text-sm font-medium">🚀 Generating Full Article...</p>
                        <p className="text-orange-300 text-xs mt-1">This may take a few minutes</p>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3 flex-1">
                      {/* Bulk Selection Checkbox */}
                      <BulkSelectionCheckbox 
                        itemId={preview.id} 
                        variant="list"
                        className="flex-shrink-0"
                      />
                      <div className="flex-1 space-y-3">
                        {/* YouTube Thumbnail */}
                        {preview.video_id && (
                          <div className="relative w-full">
                            <img 
                              src={`https://img.youtube.com/vi/${preview.video_id}/maxresdefault.jpg`}
                              alt="YouTube thumbnail"
                              className="w-full h-32 object-cover rounded-lg"
                              onError={(e) => {
                                // Fallback to lower resolution if maxresdefault fails
                                e.currentTarget.src = `https://img.youtube.com/vi/${preview.video_id}/hqdefault.jpg`;
                              }}
                            />
                            <div className="absolute top-2 right-2 bg-blue-500 text-white text-xs px-2 py-1 rounded-full">
                              YouTube
                            </div>
                          </div>
                        )}
                        
                        <CardTitle className="text-base font-medium text-[#F2F2F2] line-clamp-2">
                          {preview.video_title}
                        </CardTitle>
                        <div className="flex items-center space-x-4 text-sm text-[#A5A5A5]">
                          <div className="flex items-center space-x-1">
                            <Play className="h-3 w-3" />
                            <span>{preview.channel_name}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Clock className="h-3 w-3" />
                            <span>{formatDuration(preview.video_duration)}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Calendar className="h-3 w-3" />
                            <span>{formatDate(preview.created_at)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 p-5">
                  {/* Summary */}
                  <div>
                    <h5 className="text-sm font-medium text-[#F2F2F2] mb-1">Summary</h5>
                    <p className="text-sm text-[#DADADA] line-clamp-3">
                      {preview.summary}
                    </p>
                  </div>

                  {/* Strategic Fit & Value */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h5 className="text-sm font-semibold text-[#3B82F6] mb-1">Strategic Fit</h5>
                      <p className="text-sm text-[#DADADA]">
                        {preview.strategic_fit}
                      </p>
                    </div>
                    <div>
                      <h5 className="text-sm font-semibold text-[#22C55E] mb-1">Strategic Value</h5>
                      <p className="text-sm text-[#DADADA]">
                        {preview.strategic_value}
                      </p>
                    </div>
                  </div>

                  {/* Script Summary (Collapsible) */}
                  <Collapsible open={isExpanded} onOpenChange={() => toggleExpanded(preview.id)}>
                    <CollapsibleTrigger className="flex items-center justify-between w-full text-left text-[#56CCF2] hover:underline">
                      <h5 className="text-sm font-medium">Script Summary</h5>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-[#56CCF2]" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-[#56CCF2]" />
                      )}
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-2">
                      <p className="text-sm text-[#DADADA]">
                        {preview.summary} {/* Using summary as script summary for now */}
                      </p>
                    </CollapsibleContent>
                  </Collapsible>

                  {/* Action Buttons */}
                  <div className="flex items-center justify-center gap-3 pt-4 border-t border-[#2C2F38]">
                    {isProcessing ? (
                      // Show processing state instead of action buttons
                      <div className="flex items-center justify-center gap-2 text-orange-400 py-2">
                        <div className="flex space-x-1">
                          <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                          <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                        </div>
                        <span className="text-sm font-medium">Article Generation in Progress...</span>
                      </div>
                    ) : (
                      // Show normal action buttons
                      <>
                        <Button
                          onClick={() => approveMutation.mutate(preview.id)}
                          disabled={approvingId === preview.id}
                          size="sm"
                          className="h-9 bg-[#2ED573] hover:bg-[#26C767] text-white shadow-md hover:shadow-lg transition-all duration-200 flex items-center"
                        >
                          {approvingId === preview.id ? (
                            <>
                              <Zap className="h-4 w-4 mr-2 animate-spin" />
                              Approving...
                            </>
                          ) : (
                            <>
                              <Check className="h-4 w-4 mr-2" />
                              Approve
                            </>
                          )}
                        </Button>
                        
                        <Button
                          onClick={() => rejectMutation.mutate(preview.id)}
                          disabled={rejectMutation.isPending}
                          size="sm"
                          className="h-9 bg-[#FF6B6B] hover:bg-[#FF5252] text-white shadow-md hover:shadow-lg transition-all duration-200 flex items-center"
                        >
                          <X className="h-4 w-4 mr-2" />
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
      
      {/* Bulk Action Bar */}
      <BulkActionBar
        stage="New Suggestions"
        onApprove={bulkApprove}
        onReject={bulkReject}
        onDelete={bulkDelete}
        showMoveToNext={false}
      />
    </div>
  );
};

interface NewSuggestionsTabProps {
  viewMode?: 'list' | 'grid';
}

export const NewSuggestionsTab: React.FC<NewSuggestionsTabProps> = ({ viewMode = 'grid' }) => {
  const { addProcessingArticle } = useProcessingArticles();

  const handleArticleApproved = (id: string, title: string) => {
    addProcessingArticle(id, title);
  };

  return (
    <BulkSelectionProvider>
      <NewSuggestionsContent viewMode={viewMode} onArticleApproved={handleArticleApproved} />
    </BulkSelectionProvider>
  );
};