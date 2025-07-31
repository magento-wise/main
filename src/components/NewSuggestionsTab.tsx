import React, { useState, useEffect, useCallback } from 'react';
import './NewSuggestionsTab.css';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  Eye, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Play, 
  Pause, 
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
  ExternalLink,
  Calendar,
  User,
  Hash,
  TrendingUp,
  AlertCircle,
  Info,
  PlayCircle
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { formatDistanceToNow } from 'date-fns';
import { enUS } from 'date-fns/locale';

interface ArticlePreview {
  id: string;
  video_title: string;
  summary: string;
  channel_name: string;
  video_url: string;
  youtube_thumbnail_url?: string;
  status: string;
  created_at: string;
  updated_at: string;
  user_id: string;
  customer_id: string;
  video_id?: string;
  video_duration?: string;
  suggested_title?: string;
  strategic_fit?: string;
  strategic_value?: string;
  client_feedback?: string;
  youtube_upload_date?: string;
  youtube_view_count?: number;
  youtube_data_fetched_at?: string;
  generation_article_id?: string;
  moved_to_generation_at?: string;
  approved_at?: string;
  rejected_at?: string;
  featured_image_url?: string;
  seo_keywords?: string[];
  content_quality_score?: number;
  engagement_potential?: number;
  monetization_potential?: number;
  estimated_read_time?: number;
  priority?: number;
}

interface NewSuggestionsTabProps {
  viewMode?: 'grid' | 'list' | 'compact';
}

export const NewSuggestionsTab: React.FC<NewSuggestionsTabProps> = ({ viewMode = 'grid' }) => {
  const { user: currentUser } = useAuth();
  const [previews, setPreviews] = useState<ArticlePreview[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'high_priority' | 'recent' | 'quality'>('all');
  const [sortBy, setSortBy] = useState<'date' | 'priority' | 'quality' | 'engagement'>('date');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchPreviews = useCallback(async () => {
    if (!currentUser?.id) return;

    try {
      setLoading(true);
      console.log('🔄 NewSuggestionsTab: Refetching data...')

      // Get customer ID for current user
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', currentUser.id)
        .single();

      if (customerError) {
        console.error('❌ Error fetching customer:', customerError);
        return;
      }

      console.log('🔍 NewSuggestionsTab: Current user ID:', currentUser?.id);
      console.log('🔍 NewSuggestionsTab: Customer ID:', customerData?.id);

      // Fetch all previews for this customer
      const { data: allPreviews, error: allPreviewsError } = await supabase
        .from('article_previews')
        .select('*')
        .eq('customer_id', customerData.id);

      console.log('🔍 NewSuggestionsTab: All previews in DB:', allPreviews?.length, 'error:', allPreviewsError);
      console.log('🔍 NewSuggestionsTab: Sample previews:', allPreviews?.slice(0, 3));

      if (allPreviewsError) {
        console.error('❌ Error fetching all previews:', allPreviewsError);
        return;
      }

      // Filter for pending previews (New Suggestions) - Only show user's own articles
      const { data, error } = await supabase
        .from('article_previews')
        .select('*')
        .eq('customer_id', customerData.id)
        .eq('user_id', currentUser?.id) // Ensure user only sees their own articles
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      console.log('🔍 NewSuggestionsTab: Query result - data:', data?.length, 'error:', error);

      if (error) {
        console.error('❌ Error fetching previews:', error);
        toast({
          title: "Error",
          description: "Failed to load new suggestions",
          variant: "destructive"
        });
        return;
      }

      const filteredData = data || [];
      console.log('🔍 NewSuggestionsTab: Filtered data:', filteredData.length);

      setPreviews(filteredData);
    } catch (error) {
      console.error('❌ Error in fetchPreviews:', error);
      toast({
        title: "Error",
        description: "Failed to load new suggestions",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [currentUser?.id]);

  useEffect(() => {
    fetchPreviews();
  }, [fetchPreviews]);

  const handleApprove = async (previewId: string) => {
    try {
      // Get customer ID for the current user
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', currentUser?.id)
        .single();

      if (customerError) {
        console.error('Error fetching customer:', customerError);
        throw new Error('Customer not found');
      }

      // Get the preview data
      const { data: preview, error: previewError } = await supabase
        .from('article_previews')
        .select('*')
        .eq('id', previewId)
        .single();

      if (previewError) {
        console.error('Error fetching preview:', previewError);
        throw new Error('Preview not found');
      }

      // Trigger the manual pipeline trigger to process the preview
      console.log('🔄 Invoking manual-pipeline-trigger function...');
      
      const { data: processResult, error: processError } = await supabase.functions.invoke('manual-pipeline-trigger', {
        body: {
          stage: 'new_suggestions',
          user_id: currentUser?.id,
          customer_id: customer.id,
          items: [preview]
        }
      });

      if (processError) {
        console.error('Error processing preview:', processError);
        console.error('Error details:', JSON.stringify(processError, null, 2));
        
        // Check if it's a network/timeout error
        if (processError.name === 'FunctionsHttpError') {
          console.log('🔄 FunctionsHttpError detected - this might be a network issue');
          
          // Fallback: just update the status manually
          const { error: updateError } = await supabase
            .from('article_previews')
            .update({ status: 'approved' })
            .eq('id', previewId);

          if (updateError) throw updateError;

          toast({
            title: "Success",
            description: "Article preview approved successfully (manual processing - function call failed)",
          });
        } else {
          throw processError;
        }
      } else {
        console.log('Processing result:', processResult);
        toast({
          title: "Success",
          description: `Article preview approved and processed successfully.`,
        });
      }

      fetchPreviews();
    } catch (error) {
      console.error('Error approving preview:', error);
      toast({
        title: "Error",
        description: "Failed to approve article preview",
        variant: "destructive"
      });
    }
  };

  const handleReject = async (previewId: string) => {
    try {
      const { error } = await supabase
        .from('article_previews')
        .update({ status: 'rejected' })
        .eq('id', previewId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Article preview rejected",
      });

      fetchPreviews();
    } catch (error) {
      console.error('Error rejecting preview:', error);
      toast({
        title: "Error",
        description: "Failed to reject article preview",
        variant: "destructive"
      });
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchPreviews();
    setRefreshing(false);
  };

  const filteredAndSortedPreviews = previews
    .filter(preview => {
      const matchesSearch = preview.video_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          preview.channel_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          preview.summary.toLowerCase().includes(searchTerm.toLowerCase());
      
      if (!matchesSearch) return false;

             switch (selectedFilter) {
         case 'high_priority':
           return (preview.priority || 5) >= 8;
         case 'recent':
           return new Date(preview.created_at) > new Date(Date.now() - 24 * 60 * 60 * 1000);
         case 'quality':
           return (preview.content_quality_score || 7) >= 8;
         default:
           return true;
       }
    })
         .sort((a, b) => {
       switch (sortBy) {
         case 'priority':
           return (b.priority || 5) - (a.priority || 5);
         case 'quality':
           return (b.content_quality_score || 7) - (a.content_quality_score || 7);
         case 'engagement':
           return (b.engagement_potential || 6) - (a.engagement_potential || 6);
         default:
           return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
       }
     });

  const getPriorityColor = (priority: number) => {
    if (priority >= 9) return 'bg-red-500 text-white';
    if (priority >= 7) return 'bg-orange-500 text-white';
    if (priority >= 5) return 'bg-yellow-500 text-white';
    return 'bg-gray-500 text-white';
  };

  const getQualityColor = (score: number) => {
    if (score >= 8) return 'text-green-600';
    if (score >= 6) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getEngagementColor = (potential: number) => {
    if (potential >= 8) return 'text-green-600';
    if (potential >= 6) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getBusinessPriorityColor = (priority: number) => {
    if (priority >= 150) return 'text-red-600'; // Very high priority
    if (priority >= 100) return 'text-orange-600'; // High priority
    if (priority >= 75) return 'text-yellow-600'; // Medium priority
    if (priority >= 50) return 'text-blue-600'; // Normal priority
    return 'text-gray-600'; // Low priority
  };

  // Calculate Read Time based on content length and complexity
  const calculateReadTime = (summary: string, videoDuration?: string): number => {
    const wordCount = summary.split(' ').length;
    const baseReadTime = Math.ceil(wordCount / 200); // Average reading speed: 200 words per minute
    
    // Adjust based on video duration if available
    if (videoDuration) {
      const durationMinutes = parseVideoDuration(videoDuration);
      const adjustedTime = Math.max(baseReadTime, Math.ceil(durationMinutes * 0.3)); // 30% of video duration
      return Math.min(adjustedTime, 15); // Cap at 15 minutes
    }
    
    return Math.min(baseReadTime, 10); // Cap at 10 minutes for text-only
  };

  // Parse video duration string (e.g., "PT15M30S" or "15:30")
  const parseVideoDuration = (duration: string): number => {
    if (duration.includes('PT')) {
      // ISO 8601 format: PT15M30S
      const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
      if (match) {
        const hours = parseInt(match[1] || '0');
        const minutes = parseInt(match[2] || '0');
        const seconds = parseInt(match[3] || '0');
        return hours * 60 + minutes + seconds / 60;
      }
    } else if (duration.includes(':')) {
      // Standard format: 15:30
      const parts = duration.split(':');
      const minutes = parseInt(parts[0] || '0');
      const seconds = parseInt(parts[1] || '0');
      return minutes + seconds / 60;
    }
    return 5; // Default 5 minutes
  };

  // Calculate Quality Score based on multiple factors
  const calculateQualityScore = (preview: ArticlePreview): number => {
    let score = 5; // Base score
    
    // Factor 1: Summary length (longer summaries are usually better)
    const summaryLength = preview.summary.length;
    if (summaryLength > 500) score += 2;
    else if (summaryLength > 200) score += 1;
    
    // Factor 2: Strategic information availability
    if (preview.strategic_fit) score += 1;
    if (preview.strategic_value) score += 1;
    
    // Factor 3: SEO keywords availability
    if (preview.seo_keywords && preview.seo_keywords.length > 0) score += 1;
    
    // Factor 4: Video views (if available)
    if (preview.youtube_view_count && preview.youtube_view_count > 10000) score += 1;
    
    // Factor 5: Channel reputation (if channel has good name)
    if (preview.channel_name && preview.channel_name.length > 3) score += 1;
    
    return Math.min(score, 10); // Cap at 10
  };

  // Calculate Engagement Potential based on multiple factors
  const calculateEngagementPotential = (preview: ArticlePreview): number => {
    let potential = 5; // Base potential
    
    // Factor 1: Video views (higher views = higher engagement potential)
    if (preview.youtube_view_count) {
      if (preview.youtube_view_count > 100000) potential += 3;
      else if (preview.youtube_view_count > 10000) potential += 2;
      else if (preview.youtube_view_count > 1000) potential += 1;
    }
    
    // Factor 2: Video duration (longer videos often have more engagement)
    if (preview.video_duration) {
      const duration = parseVideoDuration(preview.video_duration);
      if (duration > 20) potential += 2;
      else if (duration > 10) potential += 1;
    }
    
    // Factor 3: Strategic value (higher strategic value = higher engagement)
    if (preview.strategic_value) {
      if (preview.strategic_value.includes('high') || preview.strategic_value.includes('High')) potential += 1;
      if (preview.strategic_value.includes('excellent') || preview.strategic_value.includes('Excellent')) potential += 1;
    }
    
    // Factor 4: Summary quality (longer, more detailed summaries)
    const summaryLength = preview.summary.length;
    if (summaryLength > 300) potential += 1;
    
    return Math.min(potential, 10); // Cap at 10
  };

  // Calculate Business Priority Score based on multiple factors
  const calculateBusinessPriorityScore = (preview: ArticlePreview): number => {
    let baseScore = 50; // Base score (same as database function)
    let planBonus = 0;
    let ltvBonus = 0;
    let urgencyBonus = 0;
    let timeBonus = 0;
    let retentionBonus = 0;
    
    // Factor 1: Customer Plan (simulated based on strategic value)
    if (preview.strategic_value) {
      if (preview.strategic_value.includes('enterprise') || preview.strategic_value.includes('Enterprise')) {
        planBonus = 100;
      } else if (preview.strategic_value.includes('pro') || preview.strategic_value.includes('Pro')) {
        planBonus = 75;
      } else if (preview.strategic_value.includes('starter') || preview.strategic_value.includes('Starter')) {
        planBonus = 50;
      } else {
        planBonus = 25;
      }
    } else {
      planBonus = 25; // Default to basic plan
    }
    
    // Factor 2: Customer LTV (simulated based on video views)
    if (preview.youtube_view_count) {
      if (preview.youtube_view_count > 100000) {
        ltvBonus = 20; // High value customer
      } else if (preview.youtube_view_count > 10000) {
        ltvBonus = 10; // Medium value customer
      } else {
        ltvBonus = 0; // Standard customer
      }
    }
    
    // Factor 3: Urgency Level (based on strategic fit and value)
    if (preview.strategic_fit && preview.strategic_value) {
      if (preview.strategic_fit.includes('urgent') || preview.strategic_value.includes('urgent')) {
        urgencyBonus = 30;
      } else if (preview.strategic_fit.includes('high') || preview.strategic_value.includes('high')) {
        urgencyBonus = 15;
      } else if (preview.strategic_fit.includes('low') || preview.strategic_value.includes('low')) {
        urgencyBonus = -10;
      } else {
        urgencyBonus = 0; // Normal
      }
    }
    
    // Factor 4: Time in Queue (1 point per hour, capped at 48 hours)
    const hoursWaiting = Math.floor((Date.now() - new Date(preview.created_at).getTime()) / (1000 * 60 * 60));
    timeBonus = Math.min(hoursWaiting, 48);
    
    // Factor 5: Customer Retention Risk (simplified)
    // In real system, this would check support tickets
    retentionBonus = 0; // Default to no risk
    
    return planBonus + ltvBonus + urgencyBonus + timeBonus + retentionBonus;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center space-x-2">
          <RefreshCw className="h-5 w-5 animate-spin text-blue-500" />
          <span className="text-gray-600">טוען הצעות חדשות...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <TrendingUp className="h-6 w-6 text-blue-600" />
            הצעות חדשות
          </h2>
          <p className="text-gray-600 mt-1">
            {filteredAndSortedPreviews.length} הצעות זמינות לבדיקה
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            רענן
          </Button>
        </div>
      </div>

             {/* Filters and Search */}
       <div className="bg-white rounded-lg border border-gray-200 p-4">
         <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <input
              type="text"
              placeholder="חיפוש לפי כותרת, ערוץ או תוכן..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

                     {/* Filters */}
           <div className="flex flex-wrap gap-2">
            <select
              value={selectedFilter}
              onChange={(e) => setSelectedFilter(e.target.value as any)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">כל ההצעות</option>
              <option value="high_priority">עדיפות גבוהה</option>
              <option value="recent">אחרונות (24 שעות)</option>
              <option value="quality">איכות גבוהה</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="date">מיון לפי תאריך</option>
              <option value="priority">מיון לפי עדיפות</option>
              <option value="quality">מיון לפי איכות</option>
              <option value="engagement">מיון לפי פוטנציאל</option>
            </select>
          </div>
        </div>
      </div>

             {/* Content Cards */}
       <div className="w-full overflow-hidden">
         {filteredAndSortedPreviews.length === 0 ? (
        <div className="text-center py-12">
          <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
            <Info className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">אין הצעות חדשות</h3>
          <p className="text-gray-600">לא נמצאו הצעות חדשות לבדיקה כרגע</p>
        </div>
      ) : (
                 <div className="suggestions-grid">
           {filteredAndSortedPreviews.map((preview) => (
             <Card key={preview.id} className="suggestion-card">
              {/* Card Header */}
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                                         <CardTitle className="suggestion-title text-lg font-semibold text-gray-900 mb-2">
                       {preview.video_title}
                     </CardTitle>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <User className="h-4 w-4" />
                      <span>{preview.channel_name}</span>
                    </div>
                  </div>
                                     <Badge className={getPriorityColor(preview.priority || 5)}>
                     עדיפות {preview.priority || 5}
                   </Badge>
                </div>
              </CardHeader>

                                                           {/* Card Content */}
               <CardContent className="suggestion-card-content">
                 {/* Thumbnail */}
                 {preview.youtube_thumbnail_url && (
                   <div className="relative bg-gray-100 rounded-lg overflow-hidden mb-4">
                     <img
                       src={preview.youtube_thumbnail_url}
                       alt={preview.video_title}
                       className="suggestion-thumbnail"
                       onError={(e) => {
                         e.currentTarget.src = '/placeholder.svg';
                       }}
                     />
                   </div>
                 )}

                 {/* Summary */}
                 <p className="suggestion-summary text-gray-700 text-sm leading-relaxed mb-4">
                   {preview.summary}
                 </p>

                 {/* Channel Information */}
                 <div className="mb-4 space-y-2">
                   <div className="flex items-center justify-between text-xs text-gray-600">
                     <span className="font-medium">Channel:</span>
                     <span>{preview.channel_name}</span>
                   </div>
                   
                   <div className="flex items-center justify-between text-xs text-gray-600">
                     <span className="font-medium">Video Duration:</span>
                     <span>{preview.video_duration || 'N/A'}</span>
                   </div>
                   
                   <div className="flex items-center justify-between text-xs text-gray-600">
                     <span className="font-medium">Upload Date:</span>
                     <span>{preview.youtube_upload_date ? new Date(preview.youtube_upload_date).toLocaleDateString() : 'N/A'}</span>
                   </div>
                   
                   <div className="flex items-center justify-between text-xs text-gray-600">
                     <span className="font-medium">Review Date:</span>
                     <span>{new Date(preview.created_at).toLocaleDateString()}</span>
                   </div>
                   
                   <div className="flex items-center justify-between text-xs text-gray-600">
                     <span className="font-medium">Views:</span>
                     <span>{preview.youtube_view_count?.toLocaleString() || 'N/A'}</span>
                   </div>
                 </div>

                                   {/* Strategic Information */}
                  <div className="mb-4 space-y-2">
                    {preview.strategic_fit && (
                      <div className="bg-blue-50 p-2 rounded border-l-2 border-blue-400">
                        <div className="text-xs font-semibold text-blue-700 uppercase tracking-wide">Strategic Fit</div>
                        <div className="text-xs text-blue-600 mt-1">{preview.strategic_fit}</div>
                      </div>
                    )}
                    
                    {preview.strategic_value && (
                      <div className="bg-green-50 p-2 rounded border-l-2 border-green-400">
                        <div className="text-xs font-semibold text-green-700 uppercase tracking-wide">Strategic Value</div>
                        <div className="text-xs text-green-600 mt-1">{preview.strategic_value}</div>
                      </div>
                    )}
                    
                    <div className="bg-purple-50 p-2 rounded border-l-2 border-purple-400">
                      <div className="text-xs font-semibold text-purple-700 uppercase tracking-wide">Script Summary</div>
                      <div className="text-xs text-purple-600 mt-1">{preview.summary}</div>
                    </div>
                  </div>

                  {/* Calculation Details */}
                  <div className="calculation-factors">
                    <div className="text-xs font-semibold text-gray-700 mb-2">Calculation Factors:</div>
                    <div className="space-y-1">
                      <div className="calculation-factor">
                        <div className="calculation-factor-icon calculation-factor-positive"></div>
                        <span>Quality: Based on summary length, strategic info, SEO keywords, views, channel reputation</span>
                      </div>
                      <div className="calculation-factor">
                        <div className="calculation-factor-icon calculation-factor-positive"></div>
                        <span>Engagement: Based on video views, duration, strategic value, summary quality</span>
                      </div>
                      <div className="calculation-factor">
                        <div className="calculation-factor-icon calculation-factor-neutral"></div>
                        <span>Read Time: Based on word count and video duration (200 words/minute average)</span>
                      </div>
                      <div className="calculation-factor">
                        <div className="calculation-factor-icon calculation-factor-positive"></div>
                        <span>Business Priority: Based on customer plan, LTV, urgency, time in queue, retention risk</span>
                      </div>
                    </div>
                  </div>

                                   {/* Metrics */}
                  <div className="suggestion-metrics mb-4">
                    <div className="text-center">
                      <div className={`font-semibold score-indicator ${getQualityColor(calculateQualityScore(preview))} ${
                        calculateQualityScore(preview) >= 8 ? 'score-indicator-high' : 
                        calculateQualityScore(preview) >= 6 ? 'score-indicator-medium' : 'score-indicator-low'
                      }`}>
                        {calculateQualityScore(preview)}/10
                      </div>
                      <div className="text-gray-500 text-xs">Quality Score</div>
                    </div>
                    <div className="text-center">
                      <div className={`font-semibold score-indicator ${getEngagementColor(calculateEngagementPotential(preview))} ${
                        calculateEngagementPotential(preview) >= 8 ? 'score-indicator-high' : 
                        calculateEngagementPotential(preview) >= 6 ? 'score-indicator-medium' : 'score-indicator-low'
                      }`}>
                        {calculateEngagementPotential(preview)}/10
                      </div>
                      <div className="text-gray-500 text-xs">Engagement Potential</div>
                    </div>
                    <div className="text-center">
                      <div className="font-semibold text-blue-600 score-indicator">
                        {calculateReadTime(preview.summary, preview.video_duration)} min
                      </div>
                      <div className="text-gray-500 text-xs">Estimated Read Time</div>
                    </div>
                  </div>

                  {/* Business Priority Score */}
                  <div className="mb-4 p-3 bg-gradient-to-r from-purple-50 to-blue-50 rounded border border-purple-200">
                    <div className="text-center">
                      <div className={`font-bold text-lg ${getBusinessPriorityColor(calculateBusinessPriorityScore(preview))}`}>
                        {calculateBusinessPriorityScore(preview)}
                      </div>
                      <div className="text-gray-600 text-xs font-medium">Business Priority Score</div>
                      <div className="text-gray-500 text-xs mt-1">
                        {calculateBusinessPriorityScore(preview) >= 150 ? 'Very High Priority' :
                         calculateBusinessPriorityScore(preview) >= 100 ? 'High Priority' :
                         calculateBusinessPriorityScore(preview) >= 75 ? 'Medium Priority' :
                         calculateBusinessPriorityScore(preview) >= 50 ? 'Normal Priority' : 'Low Priority'}
                      </div>
                    </div>
                    <div className="mt-2 text-xs text-gray-600">
                      <div className="grid grid-cols-2 gap-1">
                        <div>Plan Bonus: {preview.strategic_value?.includes('enterprise') ? '100' : preview.strategic_value?.includes('pro') ? '75' : '25'}</div>
                        <div>LTV Bonus: {preview.youtube_view_count && preview.youtube_view_count > 100000 ? '20' : preview.youtube_view_count && preview.youtube_view_count > 10000 ? '10' : '0'}</div>
                        <div>Urgency: {preview.strategic_fit?.includes('urgent') ? '30' : preview.strategic_fit?.includes('high') ? '15' : '0'}</div>
                        <div>Time Bonus: {Math.min(Math.floor((Date.now() - new Date(preview.created_at).getTime()) / (1000 * 60 * 60)), 48)}</div>
                      </div>
                    </div>
                  </div>

                 {/* SEO Keywords */}
                 {preview.seo_keywords && preview.seo_keywords.length > 0 && (
                   <div className="suggestion-keywords flex flex-wrap gap-1 mb-4">
                     {preview.seo_keywords.slice(0, 3).map((keyword, index) => (
                       <Badge key={index} variant="secondary" className="text-xs">
                         {keyword}
                       </Badge>
                     ))}
                     {preview.seo_keywords.length > 3 && (
                       <Badge variant="outline" className="text-xs">
                         +{preview.seo_keywords.length - 3} more
                       </Badge>
                     )}
                   </div>
                 )}

                 {/* YouTube Link */}
                 {preview.video_url && (
                   <div className="mb-4">
                     <a 
                       href={preview.video_url} 
                       target="_blank" 
                       rel="noopener noreferrer"
                       className="flex items-center gap-2 text-blue-600 hover:text-blue-800 text-xs font-medium"
                     >
                       <PlayCircle className="h-4 w-4" />
                       Watch on YouTube
                     </a>
                   </div>
                 )}

                                   {/* Timestamp */}
                  <div className="suggestion-timestamp flex items-center gap-2 text-xs text-gray-500">
                    <Calendar className="h-3 w-3" />
                    <span>
                      {formatDistanceToNow(new Date(preview.created_at), { 
                        addSuffix: true, 
                        locale: enUS 
                      })}
                    </span>
                  </div>

                  {/* Waiting for Approval */}
                  {(() => {
                    const daysWaiting = Math.floor((Date.now() - new Date(preview.created_at).getTime()) / (1000 * 60 * 60 * 24));
                    const getWaitingColor = (days: number) => {
                      if (days <= 1) return 'text-green-600';
                      if (days <= 3) return 'text-yellow-600';
                      if (days <= 7) return 'text-orange-600';
                      return 'text-red-600';
                    };
                    const getWaitingIcon = (days: number) => {
                      if (days <= 1) return '🟢';
                      if (days <= 3) return '🟡';
                      if (days <= 7) return '🟠';
                      return '🔴';
                    };
                    
                    const getWaitingClass = (days: number) => {
                      if (days <= 1) return 'waiting-approval-green';
                      if (days <= 3) return 'waiting-approval-yellow';
                      if (days <= 7) return 'waiting-approval-orange';
                      return 'waiting-approval-red';
                    };
                    
                    return (
                      <div className={`waiting-approval ${getWaitingClass(daysWaiting)} mt-2`}>
                        <Clock className="h-3 w-3" />
                        <span className="waiting-approval-icon mr-1">{getWaitingIcon(daysWaiting)}</span>
                        <span>
                          Waiting {formatDistanceToNow(new Date(preview.created_at), { 
                            locale: enUS 
                          })} for approval
                          {daysWaiting > 0 && (
                            <span className="ml-1 font-semibold">
                              ({daysWaiting} day{daysWaiting !== 1 ? 's' : ''})
                            </span>
                          )}
                        </span>
                      </div>
                    );
                  })()}

                                 {/* Action Buttons */}
                 <div className="suggestion-actions flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => handleApprove(preview.id)}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                  >
                    <CheckCircle className="h-4 w-4 mr-1" />
                    אשר
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleReject(preview.id)}
                    className="flex-1"
                  >
                    <XCircle className="h-4 w-4 mr-1" />
                    דחה
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => window.open(preview.video_url, '_blank')}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
                     ))}
         </div>
       )}
       </div>
     </div>
   );
 };