import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ChevronDown, ChevronUp, Play, Clock, Calendar, Check, X } from 'lucide-react';
import { toast } from 'sonner';
import { BulkSelectionProvider } from '@/contexts/BulkSelectionContext';
import { BulkActionBar } from '@/components/bulk/BulkActionBar';
import { BulkSelectionCheckbox, BulkSelectAllCheckbox } from '@/components/bulk/BulkSelectionCheckbox';
import { useBulkActions } from '@/hooks/useBulkActions';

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

const NewSuggestionsContent: React.FC = () => {
  const queryClient = useQueryClient();
  const [expandedCards, setExpandedCards] = React.useState<Set<string>>(new Set());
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
      return data as ArticlePreview[];
    },
  });

  // Approve preview mutation
  const approveMutation = useMutation({
    mutationFn: async (previewId: string) => {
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
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['new-suggestions'] });
      toast.success('Article approved and queued for generation!');
    },
    onError: (error) => {
      console.error('Error approving preview:', error);
      toast.error('Failed to approve article preview');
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
    // Handle various duration formats
    if (!duration) return 'Unknown';
    return duration;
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
          <h3 className="text-lg font-semibold text-foreground">New Suggestions</h3>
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
        <div className="grid gap-4">
          {previews.map((preview) => {
            const isExpanded = expandedCards.has(preview.id);
            
            return (
              <Card key={preview.id} className="border-accent/30 bg-accent/5 relative">
                {/* Bulk Selection Checkbox */}
                <BulkSelectionCheckbox 
                  itemId={preview.id} 
                  variant="grid"
                />
                
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1 space-y-2">
                      <CardTitle className="text-base font-medium text-foreground line-clamp-2">
                        {preview.video_title}
                      </CardTitle>
                      <div className="flex items-center space-x-4 text-sm text-muted-foreground">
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
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Summary */}
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-1">Summary</h5>
                    <p className="text-sm text-muted-foreground line-clamp-3">
                      {preview.summary}
                    </p>
                  </div>

                  {/* Strategic Fit & Value */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h5 className="text-sm font-medium text-foreground mb-1">Strategic Fit</h5>
                      <p className="text-sm text-muted-foreground">
                        {preview.strategic_fit}
                      </p>
                    </div>
                    <div>
                      <h5 className="text-sm font-medium text-foreground mb-1">Strategic Value</h5>
                      <p className="text-sm text-muted-foreground">
                        {preview.strategic_value}
                      </p>
                    </div>
                  </div>

                  {/* Script Summary (Collapsible) */}
                  <Collapsible open={isExpanded} onOpenChange={() => toggleExpanded(preview.id)}>
                    <CollapsibleTrigger className="flex items-center justify-between w-full text-left">
                      <h5 className="text-sm font-medium text-foreground">Script Summary</h5>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      )}
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-2">
                      <p className="text-sm text-muted-foreground">
                        {preview.summary} {/* Using summary as script summary for now */}
                      </p>
                    </CollapsibleContent>
                  </Collapsible>

                  {/* Action Buttons */}
                  <div className="flex items-center justify-center space-x-3 pt-4 border-t border-border">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            onClick={() => approveMutation.mutate(preview.id)}
                            disabled={approveMutation.isPending}
                            size="icon"
                            className="w-10 h-10 rounded-full bg-[#2ED573] hover:bg-[#26C767] text-white shadow-md hover:shadow-lg transition-all duration-200"
                            aria-label="Approve"
                          >
                            <Check className="h-5 w-5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Approve</p>
                        </TooltipContent>
                      </Tooltip>
                      
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            onClick={() => rejectMutation.mutate(preview.id)}
                            disabled={rejectMutation.isPending}
                            size="icon"
                            className="w-10 h-10 rounded-full bg-[#FF6B6B] hover:bg-[#FF5252] text-white shadow-md hover:shadow-lg transition-all duration-200"
                            aria-label="Reject"
                          >
                            <X className="h-5 w-5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Reject</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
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

export const NewSuggestionsTab: React.FC = () => {
  return (
    <BulkSelectionProvider>
      <NewSuggestionsContent />
    </BulkSelectionProvider>
  );
};