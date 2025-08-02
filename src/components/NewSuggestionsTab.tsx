import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  TrendingUp, 
  RefreshCw, 
  CheckCircle, 
  XCircle, 
  PlayCircle, 
  Clock, 
  Eye, 
  Star,
  Zap,
  Target,
  Users,
  Calendar,
  Info,
  ExternalLink,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  BarChart3
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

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
  const { user } = useAuth();
  const [previews, setPreviews] = useState<ArticlePreview[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'high_priority' | 'recent' | 'quality'>('all');
  const [sortBy, setSortBy] = useState<'date' | 'priority' | 'quality' | 'engagement'>('date');
  const [selectedPreviews, setSelectedPreviews] = useState<Set<string>>(new Set());
  const [bulkAction, setBulkAction] = useState<'approve' | 'reject' | null>(null);

  useEffect(() => {
    fetchPreviews();
  }, [user]);

  const fetchPreviews = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('article_previews')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching previews:', error);
        toast({
          title: "Error",
          description: "Failed to load new suggestions",
          variant: "destructive"
        });
        return;
      }

      setPreviews(data || []);
    } catch (error) {
      console.error('Error fetching previews:', error);
      toast({
        title: "Error",
        description: "Failed to load new suggestions",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (previewId: string) => {
    try {
      const { error } = await supabase
        .from('article_previews')
        .update({ 
          status: 'approved',
          approved_at: new Date().toISOString()
        })
        .eq('id', previewId);

      if (error) {
        console.error('Error approving preview:', error);
        toast({
          title: "Error",
          description: "Failed to approve suggestion",
          variant: "destructive"
        });
        return;
      }

      toast({
        title: "Success",
        description: "Suggestion approved successfully",
      });

      // Refresh the list
      fetchPreviews();
    } catch (error) {
      console.error('Error approving preview:', error);
      toast({
        title: "Error",
        description: "Failed to approve suggestion",
        variant: "destructive"
      });
    }
  };

  const handleReject = async (previewId: string) => {
    try {
      const { error } = await supabase
        .from('article_previews')
        .update({ 
          status: 'rejected',
          rejected_at: new Date().toISOString()
        })
        .eq('id', previewId);

      if (error) {
        console.error('Error rejecting preview:', error);
        toast({
          title: "Error",
          description: "Failed to reject suggestion",
          variant: "destructive"
        });
        return;
      }

      toast({
        title: "Success",
        description: "Suggestion rejected successfully",
      });

      // Refresh the list
      fetchPreviews();
    } catch (error) {
      console.error('Error rejecting preview:', error);
      toast({
        title: "Error",
        description: "Failed to reject suggestion",
        variant: "destructive"
      });
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchPreviews();
    setRefreshing(false);
  };

  const getPriorityColor = (priority: number) => {
    if (priority >= 8) return 'bg-red-500 text-white';
    if (priority >= 6) return 'bg-orange-500 text-white';
    if (priority >= 4) return 'bg-yellow-500 text-white';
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
    if (priority >= 8) return 'bg-gradient-to-r from-red-500 to-pink-500';
    if (priority >= 6) return 'bg-gradient-to-r from-orange-500 to-red-500';
    if (priority >= 4) return 'bg-gradient-to-r from-yellow-500 to-orange-500';
    return 'bg-gradient-to-r from-gray-500 to-gray-600';
  };

  const calculateReadTime = (summary: string, videoDuration?: string): number => {
    const wordsPerMinute = 200;
    const wordCount = summary.split(' ').length;
    const baseReadTime = Math.ceil(wordCount / wordsPerMinute);
    
    if (videoDuration) {
      const videoMinutes = parseVideoDuration(videoDuration);
      return Math.max(baseReadTime, Math.ceil(videoMinutes / 2));
    }
    
    return baseReadTime;
  };

  const parseVideoDuration = (duration: string): number => {
    const match = duration.match(/(\d+):(\d+)/);
    if (match) {
      const minutes = parseInt(match[1]);
      const seconds = parseInt(match[2]);
      return minutes + seconds / 60;
    }
    return 0;
  };

  const calculateQualityScore = (preview: ArticlePreview): number => {
    let score = 5; // Base score
    
    // Add points for having strategic fit
    if (preview.strategic_fit) score += 1;
    
    // Add points for having strategic value
    if (preview.strategic_value) score += 1;
    
    // Add points for having a suggested title
    if (preview.suggested_title) score += 1;
    
    // Add points for having a thumbnail
    if (preview.youtube_thumbnail_url) score += 1;
    
    // Add points for having video duration
    if (preview.video_duration) score += 1;
    
    return Math.min(score, 10);
  };

  const calculateEngagementPotential = (preview: ArticlePreview): number => {
    let potential = 5; // Base potential
    
    // Add potential for having view count
    if (preview.youtube_view_count && preview.youtube_view_count > 1000) potential += 2;
    
    // Add potential for having strategic fit
    if (preview.strategic_fit) potential += 1;
    
    // Add potential for having a good summary length
    if (preview.summary && preview.summary.length > 200) potential += 1;
    
    // Add potential for having a suggested title
    if (preview.suggested_title) potential += 1;
    
    return Math.min(potential, 10);
  };

  const calculateBusinessPriorityScore = (preview: ArticlePreview): number => {
    let priority = 5; // Base priority
    
    // Add priority for high quality score
    const qualityScore = calculateQualityScore(preview);
    if (qualityScore >= 8) priority += 2;
    else if (qualityScore >= 6) priority += 1;
    
    // Add priority for high engagement potential
    const engagementPotential = calculateEngagementPotential(preview);
    if (engagementPotential >= 8) priority += 2;
    else if (engagementPotential >= 6) priority += 1;
    
    // Add priority for having strategic fit
    if (preview.strategic_fit) priority += 1;
    
    // Add priority for recent content
    const daysSinceCreation = (Date.now() - new Date(preview.created_at).getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceCreation <= 1) priority += 1;
    else if (daysSinceCreation <= 3) priority += 0.5;
    
    return Math.min(priority, 10);
  };

  const extractVideoId = (url: string): string | null => {
    const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/);
    return match ? match[1] : null;
  };

  // Filter and sort previews
  const filteredAndSortedPreviews = previews
    .filter(preview => {
      const matchesSearch = 
        preview.video_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        preview.channel_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        preview.summary.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (preview.suggested_title && preview.suggested_title.toLowerCase().includes(searchTerm.toLowerCase()));

      if (!matchesSearch) return false;

      switch (selectedFilter) {
        case 'high_priority':
          return calculateBusinessPriorityScore(preview) >= 7;
        case 'recent':
          const daysSinceCreation = (Date.now() - new Date(preview.created_at).getTime()) / (1000 * 60 * 60 * 24);
          return daysSinceCreation <= 1;
        case 'quality':
          return calculateQualityScore(preview) >= 7;
        default:
          return true;
      }
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'priority':
          return calculateBusinessPriorityScore(b) - calculateBusinessPriorityScore(a);
        case 'quality':
          return calculateQualityScore(b) - calculateQualityScore(a);
        case 'engagement':
          return calculateEngagementPotential(b) - calculateEngagementPotential(a);
        default:
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
    });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center space-x-2">
          <RefreshCw className="h-5 w-5 animate-spin text-blue-500" />
          <span className="text-gray-600">Loading new suggestions...</span>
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
            New Suggestions
          </h2>
          <p className="text-gray-600 mt-1">
            {filteredAndSortedPreviews.length} suggestions available for review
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
            Refresh
          </Button>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <input
                type="text"
                placeholder="Search by title, channel or content..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-3 pl-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              />
              <Eye className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-3">
            <select
              value={selectedFilter}
              onChange={(e) => setSelectedFilter(e.target.value as any)}
              className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-200 bg-white"
            >
              <option value="all">All Suggestions</option>
              <option value="high_priority">High Priority</option>
              <option value="recent">Recent (24 hours)</option>
              <option value="quality">High Quality</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-200 bg-white"
            >
              <option value="date">Sort by Date</option>
              <option value="priority">Sort by Priority</option>
              <option value="quality">Sort by Quality</option>
              <option value="engagement">Sort by Potential</option>
            </select>
          </div>
        </div>
      </div>

      {/* Content Cards */}
      <div className="w-full overflow-hidden">
        {filteredAndSortedPreviews.length === 0 ? (
          <div className="text-center py-16">
            <div className="mx-auto w-20 h-20 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center mb-6">
              <Info className="h-10 w-10 text-blue-500" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-3">No New Suggestions</h3>
            <p className="text-gray-600 max-w-md mx-auto">No new suggestions found for review at this time. Check back later or trigger a manual scan.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAndSortedPreviews.map((preview) => {
              const qualityScore = calculateQualityScore(preview);
              const engagementPotential = calculateEngagementPotential(preview);
              const businessPriority = calculateBusinessPriorityScore(preview);
              const readTime = calculateReadTime(preview.summary, preview.video_duration);

              return (
                <Card key={preview.id} className="group hover:shadow-xl transition-all duration-300 border border-gray-200 bg-white overflow-hidden transform hover:-translate-y-1">
                  {/* Enhanced Card Header */}
                  <div className="p-6 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                        <span className="text-sm font-semibold text-green-700">Ready for Review</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={`${getBusinessPriorityColor(businessPriority)} text-white text-xs px-2 py-1`}>
                          Priority {Math.round(businessPriority)}
                        </Badge>
                        <span className="text-xs text-gray-500">
                          {new Date(preview.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <CardTitle className="text-lg font-bold text-gray-900 line-clamp-2 leading-tight mb-2">
                      {preview.suggested_title || preview.video_title}
                    </CardTitle>
                    
                    {/* Quality Metrics */}
                    <div className="flex items-center gap-4 text-xs">
                      <div className="flex items-center gap-1">
                        <Star className="h-3 w-3 text-yellow-500" />
                        <span className={`font-medium ${getQualityColor(qualityScore)}`}>
                          Quality: {qualityScore}/10
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Zap className="h-3 w-3 text-blue-500" />
                        <span className={`font-medium ${getEngagementColor(engagementPotential)}`}>
                          Potential: {engagementPotential}/10
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-gray-500" />
                        <span className="text-gray-600">{readTime} min read</span>
                      </div>
                    </div>
                  </div>

                  {/* Enhanced Card Content */}
                  <CardContent className="p-6">
                    {/* Video Thumbnail with Enhanced Overlay */}
                    <div className="relative mb-6 rounded-xl overflow-hidden bg-gray-100 shadow-lg">
                      {preview.youtube_thumbnail_url ? (
                        <img
                          src={preview.youtube_thumbnail_url}
                          alt={preview.video_title}
                          className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-105"
                          onError={(e) => {
                            const videoId = extractVideoId(preview.video_url);
                            if (videoId) {
                              e.currentTarget.src = `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
                            } else {
                              e.currentTarget.src = '/placeholder.svg';
                            }
                          }}
                        />
                      ) : preview.video_url ? (
                        <img
                          src={`https://img.youtube.com/vi/${extractVideoId(preview.video_url)}/mqdefault.jpg`}
                          alt={preview.video_title}
                          className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-105"
                          onError={(e) => {
                            e.currentTarget.src = '/placeholder.svg';
                          }}
                        />
                      ) : (
                        <div className="w-full h-48 bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center">
                          <PlayCircle className="h-16 w-16 text-gray-400" />
                        </div>
                      )}
                      
                      {/* Enhanced YouTube Play Button Overlay */}
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <div className="w-20 h-20 bg-red-600 rounded-full flex items-center justify-center shadow-2xl transform scale-90 group-hover:scale-100 transition-transform duration-300">
                          <PlayCircle className="h-10 w-10 text-white fill-current" />
                        </div>
                      </div>
                      
                      {/* Enhanced Duration Badge */}
                      {preview.video_duration && (
                        <div className="absolute bottom-3 right-3 bg-black/80 text-white text-xs px-3 py-1.5 rounded-full font-medium backdrop-blur-sm">
                          {preview.video_duration}
                        </div>
                      )}

                      {/* Channel Badge */}
                      <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm text-gray-800 text-xs px-3 py-1.5 rounded-full font-medium">
                        {preview.channel_name}
                      </div>
                    </div>

                    {/* Original Video Details */}
                    <div className="mb-4">
                      <div className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Original Video</div>
                      <div className="text-sm text-gray-800 font-medium leading-relaxed">{preview.video_title}</div>
                    </div>

                    {/* Enhanced Summary Section */}
                    <div className="mb-4">
                      <div className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Summary</div>
                      <p className="text-sm text-gray-700 leading-relaxed line-clamp-3">
                        {preview.summary}
                      </p>
                      <button className="text-xs text-blue-600 hover:text-blue-800 font-medium mt-2 flex items-center gap-1 transition-colors duration-200">
                        <Eye className="h-3 w-3" />
                        Show More
                      </button>
                    </div>

                    {/* Enhanced Strategic Fit Section */}
                    {preview.strategic_fit && (
                      <div className="mb-4">
                        <div className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Strategic Fit</div>
                        <div className="flex flex-wrap gap-2">
                          <Badge className="bg-gradient-to-r from-blue-500 to-blue-600 text-white text-xs px-3 py-1.5 font-medium">
                            {preview.strategic_fit}
                          </Badge>
                        </div>
                      </div>
                    )}

                    {/* Enhanced Strategic Value Section */}
                    {preview.strategic_value && (
                      <div className="mb-6">
                        <div className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Strategic Value</div>
                        <p className="text-sm text-gray-700 leading-relaxed">
                          {preview.strategic_value}
                        </p>
                      </div>
                    )}

                    {/* Enhanced Action Buttons */}
                    <div className="flex gap-3 mb-4">
                      <Button
                        size="sm"
                        onClick={() => handleApprove(preview.id)}
                        className="flex-1 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold py-2.5 transition-all duration-200 transform hover:scale-105"
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleReject(preview.id)}
                        className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-50 font-semibold py-2.5 transition-all duration-200"
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Reject
                      </Button>
                    </div>

                    {/* Enhanced Footer */}
                    <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <Calendar className="h-3 w-3" />
                        <span>{new Date(preview.created_at).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <BarChart3 className="h-3 w-3 text-gray-400" />
                        <span className="text-xs text-gray-500">Article Generated</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};