import React, { useState, useEffect } from 'react';
import { enforcePromptInApprovalFlow } from '@/lib/prompt-system/approval-integration';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown, ChevronUp, Play, Clock, Calendar, Check, X, Zap, Upload, RotateCcw, Clipboard, Trash2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { formatVideoDuration } from '@/utils/timeFormat';
import { BulkSelectionProvider } from '@/contexts/BulkSelectionContext';
import { BulkActionBar } from '@/components/bulk/BulkActionBar';
import { BulkSelectionCheckbox, BulkSelectAllCheckbox } from '@/components/bulk/BulkSelectionCheckbox';
import { useBulkActions } from '@/hooks/useBulkActions';
import { showErrorToast, showSuccessToast } from '@/utils/toastUtils';
import { useProcessingContext } from '@/contexts/ProcessingContext';
import { useAuth } from '@/hooks/useAuth';

// CSS Animation for subtle blinking frame
const articleProcessingStyles = `
  @keyframes softPulseBorder {
    0%   { box-shadow: 0 0 0px rgba(0, 153, 255, 0.3); }
    5%   { box-shadow: 0 0 8px rgba(0, 153, 255, 0.5); }
    10%  { box-shadow: 0 0 0px rgba(0, 153, 255, 0.3); }
    100% { box-shadow: 0 0 0px rgba(0, 153, 255, 0.0); }
  }

  .article-processing {
    border: 1px solid rgba(0, 153, 255, 0.5) !important;
    border-radius: 8px;
    animation: softPulseBorder 8s ease-in-out infinite;
  }
`;

// Inject the styles into the document head
if (typeof document !== 'undefined') {
  const styleElement = document.createElement('style');
  styleElement.textContent = articleProcessingStyles;
  document.head.appendChild(styleElement);
}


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
  youtube_upload_date?: string;
  youtube_thumbnail_url?: string;
  youtube_view_count?: number;
  youtube_data_fetched_at?: string;
  suggested_title: string;
  client_feedback?: string;
  video_uuid?: string;
  status: string;
  generation_article_id?: string;
  moved_to_generation_at?: string;
}

interface NewSuggestionsContentProps {
  viewMode?: 'grid' | 'list';
}

const NewSuggestionsContent: React.FC<NewSuggestionsContentProps> = ({ viewMode = 'grid' }) => {
  const queryClient = useQueryClient();
  const [expandedCards, setExpandedCards] = React.useState<Set<string>>(new Set());
  const [approvingId, setApprovingId] = React.useState<string | null>(null);
  const [processingIds, setProcessingIds] = React.useState<Set<string>>(new Set()); // Track processing articles
  const [completedIds, setCompletedIds] = React.useState<Set<string>>(new Set()); // Track articles ready to disappear
  const { bulkApprove, bulkReject, bulkDelete } = useBulkActions('new_suggestions');
  const { addProcessingArticle } = useProcessingContext();
  const { user } = useAuth();

  // Fetch pending article previews
  const { data: previews = [], isLoading, refetch } = useQuery({
    queryKey: ['new-suggestions'],
    queryFn: async () => {
      console.log('🔄 NewSuggestionsTab: Refetching data...')
      // Get article previews with YouTube metadata
      const currentUser = user;
      console.log('🔍 NewSuggestionsTab: Current user ID:', currentUser?.id);
      
      // First, let's check what previews exist in the database
      const { data: allPreviews, error: allPreviewsError } = await supabase
        .from('article_previews')
        .select('id, user_id, status, created_at, video_title')
        .order('created_at', { ascending: false })
        .limit(10);

      console.log('🔍 NewSuggestionsTab: All previews in DB:', allPreviews?.length, 'error:', allPreviewsError);
      console.log('🔍 NewSuggestionsTab: Sample previews:', allPreviews?.slice(0, 3));

      // Query only pending previews - approved previews should not be shown here
      const { data, error } = await supabase
        .from('article_previews')
        .select(`
          id,
          video_id,
          suggested_title,
          summary,
          strategic_value,
          strategic_fit,
          client_feedback,
          created_at,
          user_id,
          video_duration,
          channel_name,
          video_title,
          video_url,
          video_uuid,
          status,
          youtube_upload_date,
          youtube_thumbnail_url,
          youtube_view_count,
          youtube_data_fetched_at,
          generation_article_id,
          moved_to_generation_at
        `)
        .eq('user_id', currentUser?.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      console.log('🔍 NewSuggestionsTab: Query result - data:', data?.length, 'error:', error);

      if (error) throw error;

      // Only show pending previews - approved previews should not be shown here
      const filteredData = (data as ArticlePreview[]).filter(preview => {
        // Only include pending previews
        return preview.status === 'pending';
      });

      console.log('🔍 NewSuggestionsTab: Filtered data:', filteredData.length);

      // NOTE: Removed YouTube API calls to avoid dependency on invalid API keys
      // The system will work with existing YouTube data or use fallback thumbnails
      
      // Check if any processing articles are now complete
      const currentProcessingIds = Array.from(processingIds);
      if (currentProcessingIds.length > 0) {
        // Check if these articles have completed generation and moved to awaiting_final_approval
        const { data: completedArticles } = await supabase
          .from('articles')
          .select('preview_id, content, workflow_stage')
          .in('preview_id', currentProcessingIds)
          .eq('workflow_stage', 'awaiting_final_approval') // Check for final completion stage
          .not('content', 'is', null)
          .neq('content', '');

        if (completedArticles && completedArticles.length > 0) {
          const newlyCompletedIds = completedArticles.map(article => article.preview_id);
          

          
          // Mark these as completed (they'll disappear in 1 second)
          setCompletedIds(prev => new Set([...prev, ...newlyCompletedIds]));
          
          // Remove them from processing state after 1 second delay
          setTimeout(() => {
            setProcessingIds(prev => {
              const updated = new Set(prev);
              newlyCompletedIds.forEach(id => updated.delete(id));
              return updated;
            });
            
            // Filter out completed articles after the 1-second delay
            return filteredData.filter(preview => 
              !newlyCompletedIds.includes(preview.id)
            );
          }, 1000);
        }
      }
      
      return filteredData.filter(preview => 
        !completedIds.has(preview.id)
      );
    },
    refetchInterval: 3000, // Check every 3 seconds for completion status
  });

  // Approve preview mutation with Claude enhancement
  const approveMutation = useMutation({
    mutationFn: async (previewId: string) => {
      setApprovingId(previewId);
      
      const preview = previews.find(p => p.id === previewId);
      if (!preview) throw new Error('Preview not found');

      // Use unified approval service with only user_id
      const { ApprovalService } = await import('@/services/ApprovalService');
      
      const result = await ApprovalService.approvePreview({
        previewId,
        userId: user!.id,
        autoGenerate: true
      });

      if (!result.success) {
        throw new Error(result.message);
      }

      return { previewId, title: preview.suggested_title, preview, articleId: result.articleId };
    },
    onSuccess: (data) => {
      setApprovingId(null);
      // Add to processing state instead of immediately removing from view
      setProcessingIds(prev => new Set([...prev, data.previewId]));
      
      // Don't invalidate immediately - let the article stay visible with processing animation
      // queryClient.invalidateQueries({ queryKey: ['new-suggestions'] });
      
      // Show success toast with enhanced message
      showSuccessToast(
        'Article Approved & Enhanced! 🎉',
        "We're generating your enhanced article with Claude AI. Watch for the blinking indicator!"
      );
      
      // Add to processing context immediately to show Live Processing Card
      addProcessingArticle(data.previewId, data.title, data.previewId, user!.id);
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

  const formatDateWithTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  // Function to fetch missing YouTube upload date
  const fetchMissingYouTubeData = async (videoId: string) => {
    try {
      console.log(`🔍 Fetching YouTube data for video: ${videoId}`);
      
      // Call the YouTube monitor function to fetch video data
      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: {
          action: 'fetch_single_video',
          video_id: videoId,
          user_id: user?.id
        }
      });

      if (error) {
        console.error('❌ Error fetching YouTube data:', error);
        toast.error('Failed to fetch YouTube data');
        return;
      }

      if (data && data.success) {
        console.log('✅ YouTube data fetched successfully');
        toast.success('YouTube data updated');
        // Refetch the previews to show updated data
        refetch();
      } else {
        console.error('❌ YouTube data fetch failed:', data);
        toast.error('Failed to fetch YouTube data');
      }
    } catch (error) {
      console.error('❌ Exception fetching YouTube data:', error);
      toast.error('Failed to fetch YouTube data');
    }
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
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="bg-accent/20 text-accent-foreground border-accent/30">
            {previews.length} suggestions
          </Badge>
        </div>
      </div>

      {previews.length === 0 ? (
        <Card className="text-center py-8">
          <CardContent>
            <div className="flex flex-col items-center space-y-4">
              <Play className="h-12 w-12 text-muted-foreground" />
              <div>
                <h4 className="text-lg font-medium text-foreground">No new suggestions</h4>
                <p className="text-sm text-muted-foreground">
                  Article previews and approved suggestions waiting for generation will appear here
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
              ) : (
          <div className="w-full">
           {/* Content Grid */}
           {!isLoading && previews.length > 0 && (
             <div className="w-full">
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 3xl:grid-cols-5 4xl:grid-cols-6 5xl:grid-cols-7 gap-4">
              {previews.map((preview) => {
                const isProcessing = processingIds.has(preview.id);
                const isCompleted = completedIds.has(preview.id);
                const isExpanded = expandedCards.has(preview.id);

                return (
                                     <Card 
                     key={preview.id} 
                     className={`w-full h-fit border border-[#2C2F38] bg-[#1A1D26] hover:border-[#3B82F6] transition-all duration-300 shadow-lg hover:shadow-xl ${
                       isProcessing ? 'article-processing' : ''
                     }`}
                   >
                    <CardHeader>
                      {/* Processing indicator overlay */}
                      {isProcessing && !isCompleted && (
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
                      
                      {isCompleted && (
                        <div className="absolute inset-0 bg-gradient-to-r from-green-500/20 to-blue-500/20 backdrop-blur-sm rounded-lg border border-green-400/50 z-10 flex items-center justify-center">
                          <div className="text-center">
                            <div className="flex items-center justify-center mb-2">
                              <div className="w-4 h-4 bg-green-400 rounded-full flex items-center justify-center">
                                <Check className="w-2 h-2 text-green-900" />
                              </div>
                            </div>
                            <p className="text-green-200 text-sm font-medium">✅ Article Ready!</p>
                            <p className="text-green-300 text-xs mt-1">Moving to next stage...</p>
                          </div>
                        </div>
                      )}
                      
                      <div className="flex items-start justify-between">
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
                              {/* Gray-black gradient overlay on 50% of height */}
                              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-gray-900/40 to-black/80 rounded-lg"></div>
                              <button
                                onClick={() => window.open(`https://www.youtube.com/watch?v=${preview.video_id}`, '_blank')}
                                className="absolute top-2 right-2 bg-blue-500 hover:bg-blue-600 text-white text-xs px-2 py-1 rounded-full transition-colors duration-200 cursor-pointer flex items-center gap-1"
                                title="Click to open YouTube video"
                              >
                                <Play className="h-3 w-3" />
                                YouTube
                              </button>
                            </div>
                          )}
                          
                          {/* Title with Checkbox */}
                          <div className="flex items-start gap-3">
                            <BulkSelectionCheckbox 
                              itemId={preview.id} 
                              variant="list"
                              className="flex-shrink-0 mt-1"
                            />
                            <div className="flex-1">
                              <CardTitle className="text-base font-medium text-[#F2F2F2] leading-tight">
                                {preview.video_title}
                              </CardTitle>
                              {/* Status Badge */}
                              <div className="flex items-center gap-2 mt-1">
                                {preview.status === 'pending' && (
                                  <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 text-xs">
                                    Pending Review
                                  </Badge>
                                )}
                                {preview.status === 'approved' && !preview.generation_article_id && (
                                  <Badge variant="secondary" className="bg-blue-100 text-blue-800 text-xs animate-pulse">
                                    Approved - Waiting for Generation
                                  </Badge>
                                )}
                                {preview.status === 'approved' && preview.generation_article_id && (
                                  <Badge variant="secondary" className="bg-green-100 text-green-800 text-xs">
                                    Article Generated
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                          
                           <div className="flex items-center space-x-4 text-sm text-[#A5A5A5]">
                              <div className="flex items-center space-x-1">
                                <Play className="h-3 w-3" />
                                <span>{preview.channel_name}</span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <Clock className="h-3 w-3" />
                                <span>{formatDuration(preview.video_duration)}</span>
                              </div>
                            </div>
                            
                            {/* Date Information - Two dates */}
                            <div className="flex flex-col gap-1 text-xs text-[#A5A5A5]">
                              <div className="flex items-center space-x-1">
                                <Upload className="h-3 w-3" />
                                <span>YouTube: {
                                  preview.youtube_upload_date 
                                    ? formatDate(preview.youtube_upload_date)
                                    : preview.youtube_data_fetched_at
                                    ? `Data fetched ${formatDate(preview.youtube_data_fetched_at)}`
                                    : 'Upload date not available'
                                }</span>
                                {!preview.youtube_upload_date && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-4 w-4 p-0 ml-1 text-blue-400 hover:text-blue-300"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      fetchMissingYouTubeData(preview.video_id);
                                    }}
                                    title="Fetch YouTube upload date"
                                  >
                                    <RefreshCw className="h-3 w-3" />
                                  </Button>
                                )}
                              </div>
                              <div className="flex items-center space-x-1">
                                <Calendar className="h-3 w-3" />
                                <span>Preview: {formatDateWithTime(preview.created_at)}</span>
                              </div>
                            </div>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-4 p-5">
                      {/* Summary */}
                      <div>
                        <h5 className="text-sm font-medium text-[#F2F2F2] mb-1">Summary</h5>
                        <p className="text-sm text-[#DADADA] leading-relaxed">
                          {preview.summary}
                        </p>
                      </div>

                      {/* Strategic Fit & Value */}
                      <div className="space-y-3">
                        <div>
                          <h5 className="text-sm font-semibold text-[#3B82F6] mb-1">Strategic Fit</h5>
                          <p className="text-sm text-[#DADADA] leading-relaxed">
                            {preview.strategic_fit}
                          </p>
                        </div>
                        <div>
                          <h5 className="text-sm font-semibold text-[#22C55E] mb-1">Strategic Value</h5>
                          <p className="text-sm text-[#DADADA] leading-relaxed">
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
                        {/* Debug info - show preview status */}
                        <div className="text-xs text-gray-400 mb-2 w-full text-center">
                          Status: {preview.status} | Processing: {isProcessing ? 'Yes' : 'No'} | Completed: {isCompleted ? 'Yes' : 'No'} | Is Pending: {preview.status === 'pending' ? 'Yes' : 'No'} | Has Generation: {preview.generation_article_id ? 'Yes' : 'No'}
                        </div>
                        
                        {isProcessing && !isCompleted ? (
                          // Show processing state instead of action buttons
                          <div className="flex items-center justify-center gap-2 text-orange-400 py-2">
                            <div className="flex space-x-1">
                              <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce"></div>
                              <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                              <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                            </div>
                            <span className="text-sm font-medium">Article Generation in Progress...</span>
                          </div>
                        ) : isCompleted ? (
                          // Show completion state
                          <div className="flex items-center justify-center gap-2 text-green-400 py-2">
                            <Check className="w-4 h-4" />
                            <span className="text-sm font-medium">Article Complete - Moving to next stage...</span>
                          </div>
                                ) : preview.status === 'pending' ? (
          // Show normal action buttons for pending previews only
          <>
                            <Button
                              onClick={() => approveMutation.mutate(preview.id)}
                              disabled={approvingId === preview.id}
                              size="default"
                              className="h-10 bg-[#2ED573] hover:bg-[#26C767] text-white shadow-md hover:shadow-lg transition-all duration-200 flex items-center font-medium"
                            >
                              {approvingId === preview.id ? (
                                <>
                                  <Zap className="h-4 w-4 mr-2 animate-spin" />
                                  Approving & Enhancing...
                                </>
                              ) : (
                                <>
                                  <Check className="h-4 w-4" />
                                </>
                              )}
                            </Button>
                            
                            <Button
                              onClick={() => rejectMutation.mutate(preview.id)}
                              disabled={rejectMutation.isPending}
                              size="default"
                              className="h-10 bg-[#FF6B6B] hover:bg-[#FF5252] text-white shadow-md hover:shadow-lg transition-all duration-200 flex items-center font-medium"
                              title="Reject and move to trash"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Reject
                            </Button>


                          </>
                        ) : (
                          // Show fallback for other statuses
                          <div className="text-center text-gray-400 py-2">
                            <span className="text-sm">Status: {preview.status}</span>
                          </div>
                        )}
                      </div>
                                         </CardContent>
                   </Card>
                 );
               })}
               </div>
             </div>
           )}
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
  return (
    <BulkSelectionProvider>
      <NewSuggestionsContent viewMode={viewMode} />
    </BulkSelectionProvider>
  );
};