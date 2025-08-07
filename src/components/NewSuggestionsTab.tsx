import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown, ChevronUp, Play, Clock, Calendar, Check, Loader2, Upload, Trash2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { formatVideoDuration } from '@/utils/timeFormat';
import { BulkSelectionProvider } from '@/contexts/BulkSelectionContext';
import { BulkActionBar } from '@/components/bulk/BulkActionBar';
import { BulkSelectionCheckbox, BulkSelectAllCheckbox } from '@/components/bulk/BulkSelectionCheckbox';
import { useBulkActions } from '@/hooks/useBulkActions';
import { useAuth } from '@/hooks/useAuth';
import { CleanApprovalService } from '@/services/CleanApprovalService';

// Clean, simple component without complex animations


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
  processed_at?: string;
  article_id?: string;
}

interface NewSuggestionsContentProps {
  viewMode?: 'grid' | 'list';
}

const NewSuggestionsContent: React.FC<NewSuggestionsContentProps> = ({ viewMode = 'grid' }) => {
  const queryClient = useQueryClient();
  const [expandedCards, setExpandedCards] = React.useState<Set<string>>(new Set());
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

      // Query previews that haven't been processed yet (backward compatible)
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
          youtube_upload_date,
          youtube_thumbnail_url,
          youtube_view_count,
          youtube_data_fetched_at,
          processed_at,
          article_id
        `)
        .eq('user_id', currentUser?.id)
        .order('created_at', { ascending: false });

      console.log('🔍 NewSuggestionsTab: Query result - data:', data?.length, 'error:', error);

      if (error) throw error;

      // Filter out processed previews (backward compatible with old system)
      const unprocessedPreviews = (data as ArticlePreview[])?.filter(preview => {
        // Show preview if:
        // 1. processed_at is null (new system)
        // 2. OR processed_at doesn't exist (old system compatibility)
        // 3. AND article_id is null (hasn't been converted to article yet)
        return !preview.processed_at && !preview.article_id;
      }) || [];

      console.log('🔍 NewSuggestionsTab: Query result - data:', data?.length, 'error:', error);

      if (error) throw error;

      console.log('🔍 NewSuggestionsTab: Total previews:', data?.length);
      console.log('🔍 NewSuggestionsTab: Unprocessed previews:', unprocessedPreviews.length);

      return unprocessedPreviews;
    },
    refetchInterval: 3000, // Check every 3 seconds for completion status
  });

  // New clean approve handler
  const handleApprove = async (previewId: string) => {
    const result = await CleanApprovalService.approveAndGenerate(previewId);
    
    if (result.success) {
      // Refresh the list to remove processed preview
      queryClient.invalidateQueries({ queryKey: ['new-suggestions'] });
    }
  };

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
                const isExpanded = expandedCards.has(preview.id);

                return (
                  <Card 
                    key={preview.id} 
                    className="w-full h-fit border border-[#2C2F38] bg-[#1A1D26] hover:border-[#3B82F6] transition-all duration-300 shadow-lg hover:shadow-xl"
                  >
                    <CardHeader>
                      
                      <div className="flex items-start justify-between">
                        <div className="flex-1 space-y-3">
                          {/* YouTube Thumbnail */}
                          {preview.video_id && (
                            <div className="relative w-full">
                              <img 
                                src={`https://img.youtube.com/vi/${preview.video_id}/hqdefault.jpg`}
                                alt="YouTube thumbnail"
                                className="w-full h-32 object-cover rounded-lg"
                                onError={(e) => {
                                  // Fallback to default thumbnail if hqdefault fails
                                  e.currentTarget.src = `https://img.youtube.com/vi/${preview.video_id}/default.jpg`;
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
                                <Badge variant="secondary" className="bg-blue-100 text-blue-800 text-xs">
                                  Ready for Review
                                </Badge>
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
                        <Button
                          onClick={() => handleApprove(preview.id)}
                          disabled={CleanApprovalService.isProcessing(preview.id)}
                          size="default"
                          className="h-10 bg-[#2ED573] hover:bg-[#26C767] text-white shadow-md hover:shadow-lg transition-all duration-200 flex items-center font-medium"
                        >
                          {CleanApprovalService.isProcessing(preview.id) ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Generating...
                            </>
                          ) : (
                            <>
                              <Check className="h-4 w-4 mr-2" />
                              Approve & Generate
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
        onApprove={async (previewIds: string[]) => {
          await CleanApprovalService.bulkApproveAndGenerate(previewIds);
          queryClient.invalidateQueries({ queryKey: ['new-suggestions'] });
        }}
        onReject={async (previewIds: string[]) => {
          // Keep existing reject functionality
          for (const previewId of previewIds) {
            await rejectMutation.mutateAsync(previewId);
          }
        }}
        onDelete={async (previewIds: string[]) => {
          // Keep existing delete functionality  
          for (const previewId of previewIds) {
            const { error } = await supabase
              .from('article_previews')
              .delete()
              .eq('id', previewId);
            if (error) console.error('Delete error:', error);
          }
          queryClient.invalidateQueries({ queryKey: ['new-suggestions'] });
        }}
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