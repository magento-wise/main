import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { 
  Play, 
  Clock, 
  Eye, 
  Target, 
  X, 
  FileText, 
  Globe, 
  TrendingUp,
  MessageSquare,
  Calendar,
  CheckCircle,
  AlertCircle,
  Star,
  MapPin,
  Hash,
  RefreshCw,
  Lightbulb
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

interface SuggestionCard {
  id: string;
  channelName: string;
  channelId: string;
  videoTitle: string;
  videoId: string;
  uploadDate: string;
  monitorDate: string;
  summary: string;
  strategicFit: {
    geoAlignment: string;
    seoOpportunities: string[];
    audienceMatch: string;
    geographicRelevance: number;
    keywordOpportunities: string[];
  };
  metadata: {
    duration: string;
    viewCount: number;
    transcriptConfidence: number;
    language: string;
  };
  status: 'pending' | 'approved' | 'rejected';
}

const NewSuggestionsTab: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [suggestions, setSuggestions] = useState<SuggestionCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);

  useEffect(() => {
    loadSuggestions();
  }, [user]);

  const loadSuggestions = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // Get user's strategy settings for AI analysis
      const { data: customer } = await supabase
        .from('customers')
        .select('strategy_settings')
        .eq('user_id', user.id)
        .single();

      // Get pending article previews that haven't been approved/rejected yet
      const { data: previews, error } = await supabase
        .from('article_previews')
        .select(`
          id,
          video_id,
          suggested_title,
          summary,
          strategic_value,
          created_at,
          status
        `)
        .eq('user_id', user.id)
        .is('status', null) // Only pending suggestions
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) {
        console.error('Error loading suggestions:', error);
        return;
      }

      // Transform data into suggestion cards with mock data for now
      const transformedSuggestions: SuggestionCard[] = previews?.map(preview => {
        // Parse strategic value if it exists
        let strategicFit = {
          geoAlignment: 'Content aligns with your target geography',
          seoOpportunities: ['keyword1', 'keyword2'],
          audienceMatch: 'Matches your target audience demographics',
          geographicRelevance: 85,
          keywordOpportunities: ['opportunity1', 'opportunity2']
        };

        if (preview.strategic_value) {
          try {
            const parsed = JSON.parse(preview.strategic_value);
            strategicFit = { ...strategicFit, ...parsed };
          } catch (e) {
            console.warn('Could not parse strategic value:', e);
          }
        }

        return {
          id: preview.id,
          channelName: 'Sample Channel', // Mock data
          channelId: 'sample-channel-id',
          videoTitle: preview.suggested_title || 'Sample Video Title',
          videoId: preview.video_id,
          uploadDate: new Date().toISOString(), // Mock data
          monitorDate: preview.created_at,
          summary: preview.summary || 'No summary available',
          strategicFit,
          metadata: {
            duration: 'PT10M30S', // Mock data
            viewCount: 1500, // Mock data
            transcriptConfidence: 95, // Mock data
            language: 'en'
          },
          status: 'pending'
        };
      }) || [];

      setSuggestions(transformedSuggestions);
    } catch (error) {
      console.error('Error loading suggestions:', error);
      toast({
        title: "Error",
        description: "Failed to load suggestions",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateArticle = async (suggestionId: string) => {
    setProcessing(suggestionId);
    try {
      // Mark as approved
      const { error } = await supabase
        .from('article_previews')
        .update({ status: 'approved' })
        .eq('id', suggestionId);

      if (error) throw error;

      // Trigger article generation
      const { error: generateError } = await supabase.functions.invoke('generate-articles', {
        body: { previewId: suggestionId }
      });

      if (generateError) throw generateError;

      toast({
        title: "Article Generation Started",
        description: "Your article is being generated and will be available soon.",
      });

      // Remove from suggestions
      setSuggestions(prev => prev.filter(s => s.id !== suggestionId));
    } catch (error) {
      console.error('Error generating article:', error);
      toast({
        title: "Error",
        description: "Failed to generate article",
        variant: "destructive"
      });
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = async (suggestionId: string) => {
    try {
      const { error } = await supabase
        .from('article_previews')
        .update({ status: 'rejected' })
        .eq('id', suggestionId);

      if (error) throw error;

      toast({
        title: "Suggestion Rejected",
        description: "This suggestion has been removed from your queue.",
      });

      // Remove from suggestions
      setSuggestions(prev => prev.filter(s => s.id !== suggestionId));
    } catch (error) {
      console.error('Error rejecting suggestion:', error);
      toast({
        title: "Error",
        description: "Failed to reject suggestion",
        variant: "destructive"
      });
    }
  };

  const getGeographicRelevanceColor = (score: number) => {
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-yellow-400';
    return 'text-red-400';
  };

  const formatDuration = (duration: string) => {
    // Convert ISO 8601 duration to readable format
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return duration;
    
    const hours = match[1] || '0';
    const minutes = match[2] || '0';
    const seconds = match[3] || '0';
    
    if (hours !== '0') {
      return `${hours}:${minutes.padStart(2, '0')}:${seconds.padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.padStart(2, '0')}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-400"></div>
        <span className="ml-2 text-purple-200">Loading suggestions...</span>
      </div>
    );
  }

  if (suggestions.length === 0) {
    return (
      <Card className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 backdrop-blur-md border-purple-500/30">
        <CardContent className="p-8 text-center">
          <div className="space-y-4">
            <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto">
              <Lightbulb className="w-8 h-8 text-purple-400" />
            </div>
            <h3 className="text-xl font-semibold text-foreground">No New Suggestions</h3>
            <p className="text-purple-200">
              We're monitoring your YouTube channels for new content opportunities. 
              Check back soon for fresh suggestions!
            </p>
            <Button 
              onClick={loadSuggestions}
              variant="outline"
              className="border-purple-400/50 text-purple-300 hover:bg-purple-500/20"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Lightbulb className="w-6 h-6 text-purple-400" />
            New Suggestions
            <Badge variant="outline" className="ml-2 bg-purple-500/20 text-purple-300">
              {suggestions.length}
            </Badge>
          </h2>
          <p className="text-purple-200 mt-1">
            AI-powered content suggestions based on your YouTube channels and strategy
          </p>
        </div>
        <Button 
          onClick={loadSuggestions}
          variant="outline"
          className="border-purple-400/50 text-purple-300 hover:bg-purple-500/20"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Responsive Suggestions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6 md:gap-8">
        {suggestions.map((suggestion) => (
          <Card key={suggestion.id} className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 backdrop-blur-md border-purple-500/30 hover:border-purple-400/50 transition-all duration-300 p-5">
            <CardHeader className="pb-4 px-0">
              {/* Header Section */}
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3 flex-1 min-w-0">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={`https://i.ytimg.com/vi/${suggestion.channelId}/default.jpg`} />
                    <AvatarFallback className="bg-purple-500/20 text-purple-300">
                      {suggestion.channelName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-foreground truncate hover:text-purple-300 cursor-pointer transition-colors">
                      {suggestion.channelName}
                    </h3>
                    <div className="flex flex-col space-y-1 text-sm text-purple-200">
                      <div className="flex items-center space-x-1">
                        <Calendar className="w-3 h-3" />
                        <span>Upload: {formatDate(suggestion.uploadDate)}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock className="w-3 h-3" />
                        <span>Detected: {formatDate(suggestion.monitorDate)}</span>
                      </div>
                    </div>
                  </div>
                </div>
                <Button
                  onClick={() => handleReject(suggestion.id)}
                  variant="ghost"
                  size="sm"
                  className="text-red-400 hover:text-red-300 hover:bg-red-500/20"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 px-0">
              {/* Video Title */}
              <div>
                <h4 className="text-md font-medium text-foreground mb-2 line-clamp-2">
                  {suggestion.videoTitle}
                </h4>
              </div>

              {/* Content Analysis Section */}
              <div className="space-y-4">
                <div>
                  <h5 className="text-sm font-medium text-purple-300 mb-2 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Summary
                  </h5>
                  <p className="text-sm text-foreground/90 line-clamp-3">
                    {suggestion.summary}
                  </p>
                </div>

                <Separator className="bg-purple-500/20" />

                <div>
                  <h5 className="text-sm font-medium text-purple-300 mb-2 flex items-center gap-2">
                    <Target className="w-4 h-4" />
                    Strategic Fit
                  </h5>
                  <div className="space-y-3">
                    <p className="text-sm text-foreground/90">
                      {suggestion.strategicFit.geoAlignment}
                    </p>
                    <p className="text-sm text-foreground/90">
                      {suggestion.strategicFit.audienceMatch}
                    </p>
                    
                    {/* Geographic Relevance Score */}
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-purple-200">Geographic Relevance:</span>
                      <Badge 
                        variant="outline" 
                        className={`${getGeographicRelevanceColor(suggestion.strategicFit.geographicRelevance)} border-current`}
                      >
                        {suggestion.strategicFit.geographicRelevance}%
                      </Badge>
                    </div>

                    {/* Keyword Opportunities */}
                    {suggestion.strategicFit.keywordOpportunities.length > 0 && (
                      <div>
                        <span className="text-sm text-purple-200">Keyword Opportunities:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {suggestion.strategicFit.keywordOpportunities.slice(0, 3).map((keyword, index) => (
                            <Badge key={index} variant="secondary" className="text-xs bg-purple-500/20 text-purple-300">
                              <Hash className="w-3 h-3 mr-1" />
                              {keyword}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-2 pt-2">
                <Button
                  onClick={() => handleGenerateArticle(suggestion.id)}
                  disabled={processing === suggestion.id}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white border-2 border-green-500 shadow-lg hover:shadow-green-500/25 transition-all duration-200 font-semibold"
                >
                  {processing === suggestion.id ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  ) : (
                    <FileText className="w-4 h-4 mr-2" />
                  )}
                  Generate Full Article
                </Button>
              </div>

              {/* Additional Metadata */}
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-purple-500/20">
                <div className="flex items-center space-x-2 text-xs text-purple-200">
                  <Play className="w-3 h-3" />
                  <span>{formatDuration(suggestion.metadata.duration)}</span>
                </div>
                <div className="flex items-center space-x-2 text-xs text-purple-200">
                  <Eye className="w-3 h-3" />
                  <span>{suggestion.metadata.viewCount.toLocaleString()}</span>
                </div>
                <div className="flex items-center space-x-2 text-xs text-purple-200">
                  <CheckCircle className="w-3 h-3" />
                  <span>{suggestion.metadata.transcriptConfidence}% confidence</span>
                </div>
                <div className="flex items-center space-x-2 text-xs text-purple-200">
                  <Globe className="w-3 h-3" />
                  <span>{suggestion.metadata.language.toUpperCase()}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default NewSuggestionsTab;
