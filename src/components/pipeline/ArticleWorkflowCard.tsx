import React, { useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import ArticleApprovalActions from './ArticleApprovalActions';
import { supabase } from '@/integrations/supabase/client';
import { showSuccessToast, showErrorToast } from '@/utils/toastUtils';
import { useArticleBanners, ArticleBanner } from '@/hooks/useArticleBanners';
import { 
  Clock, 
  CheckCircle, 
  Image, 
  Zap, 
  Sparkles,
  ExternalLink,
  Calendar,
  Timer,
  FileText,
  Eye,
  Star,
  TrendingUp,
  PlayCircle,
  ChevronDown,
  ChevronUp,
  BarChart3,
  Target,
  BookOpen,
  Lightbulb,
  Globe,
  Wand2,
  Loader2
} from 'lucide-react';

interface ArticleWorkflowCardProps {
  article: any;
  userId: string;
  onUpdate?: () => void;
}

const ArticleWorkflowCard: React.FC<ArticleWorkflowCardProps> = ({ 
  article, 
  userId, 
  onUpdate 
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [bannerStatus, setBannerStatus] = useState<'idle' | 'loading' | 'ready'>('idle');
  const [bannerUrl, setBannerUrl] = useState<string | null>(article.featured_image_url || null);
  const [existingBanners, setExistingBanners] = useState<ArticleBanner[]>([]);
  const [loadingBanners, setLoadingBanners] = useState(false);
  
  const { getArticleBanner } = useArticleBanners();

  // Load existing banners for articles in final approval stage
  React.useEffect(() => {
    const loadExistingBanners = async () => {
      if (article.workflow_stage === 'awaiting_final_approval' && article.id) {
        setLoadingBanners(true);
        try {
          // Get customer ID
          const { data: customer } = await supabase
            .from('customers')
            .select('id')
            .eq('user_id', userId)
            .single();
          
          if (customer) {
            // Fetch all banners for this article
            const { data: banners, error } = await supabase
              .from('article_banners')
              .select('*')
              .eq('article_id', article.id)
              .eq('customer_id', customer.id)
              .order('created_at', { ascending: false });
            
            if (!error && banners) {
              setExistingBanners(banners);
              // Set the first available banner as the main banner
              const activeBanner = banners.find(b => b.banner_url && b.generation_status === 'completed');
              if (activeBanner?.banner_url && !bannerUrl) {
                setBannerUrl(activeBanner.banner_url);
              }
            }
          }
        } catch (error) {
          console.error('Error loading existing banners:', error);
        } finally {
          setLoadingBanners(false);
        }
      }
    };

    loadExistingBanners();
  }, [article.id, article.workflow_stage, userId, bannerUrl]);

  // Update banner URL when article.featured_image_url changes
  React.useEffect(() => {
    setBannerUrl(article.featured_image_url || null);
  }, [article.featured_image_url]);

  const handleBannerGeneration = async () => {
    if (bannerStatus === 'loading') return;
    
    setBannerStatus('loading');
    
    try {
      // Get customer ID from user
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', userId)
        .single();
      
      if (!customer) {
        throw new Error('Customer not found');
      }
      
      // Call the auto-banner-generation edge function
      const { data, error } = await supabase.functions.invoke('auto-banner-generation', {
        body: {
          articleId: article.id,
          userId: userId,
          customerId: customer.id
        }
      });
      
      if (error) {
        throw error;
      }
      
      if (data?.success && data?.bannerUrl) {
        setBannerUrl(data.bannerUrl);
        setBannerStatus('ready');
        
        // Refresh existing banners to update the display logic
        const refreshBanners = async () => {
          try {
            const { data: customer } = await supabase
              .from('customers')
              .select('id')
              .eq('user_id', userId)
              .single();
            
            if (customer) {
              const { data: updatedBanners } = await supabase
                .from('article_banners')
                .select('*')
                .eq('article_id', article.id)
                .eq('customer_id', customer.id)
                .eq('generation_status', 'completed')
                .order('created_at', { ascending: false });
                
              if (updatedBanners && updatedBanners.length > 0) {
                console.log('Refreshed banners for article:', article.id, updatedBanners);
                setExistingBanners(updatedBanners);
                // Update banner URL to the latest generated banner
                setBannerUrl(updatedBanners[0].banner_url || bannerUrl);
              }
            }
          } catch (refreshError) {
            console.error('Error refreshing banners:', refreshError);
          }
        };

        // Add a small delay to ensure the database update has completed
        setTimeout(refreshBanners, 1000);
        
        showSuccessToast('Banner Generated', 'Article banner has been generated successfully');
        
        // Trigger update to refresh the card
        if (onUpdate) {
          onUpdate();
        }
      } else {
        throw new Error(data?.error || 'Failed to generate banner');
      }
      
    } catch (error) {
      console.error('Banner generation error:', error);
      setBannerStatus('idle');
      showErrorToast('Banner Generation Failed', error.message || 'An error occurred while generating the banner');
    }
  };

  const getStageIcon = (stage: string) => {
    switch (stage) {
      case 'awaiting_final_approval':
        return <CheckCircle className="w-4 h-4 text-purple-400" />;
      case 'generating_banner':
        return <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" />;
      case 'publishing':
        return <Zap className="w-4 h-4 text-indigo-400" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getProgressPercentage = (stage: string) => {
    switch (stage) {
      case 'awaiting_final_approval': return 60;
      case 'generating_banner': return 75;
      case 'publishing': return 95;
      case 'published': return 100;
      default: return 0;
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatDateTime = (dateString?: string) => {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getTimeInStage = (createdAt: string, stageDate?: string) => {
    const startDate = stageDate ? new Date(stageDate) : new Date(createdAt);
    const now = new Date();
    const diffHours = Math.floor((now.getTime() - startDate.getTime()) / (1000 * 60 * 60));
    
    if (diffHours < 24) {
      return `${diffHours}h`;
    } else {
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays}d`;
    }
  };

  const getEstimatedReadingTime = (content?: string) => {
    if (!content) return 'Unknown';
    const wordCount = content.split(' ').length;
    const readingTime = Math.ceil(wordCount / 200); // Average reading speed
    return `${readingTime} min read`;
  };

  const getWordCount = (content?: string) => {
    if (!content) return 'Unknown';
    return content.split(' ').length.toLocaleString();
  };

  const getQualityScore = () => {
    // Mock quality score calculation - in real app, this would come from analysis
    return Math.floor(Math.random() * 20) + 80; // 80-100 range
  };

  const getStrategicValue = () => {
    // Mock strategic value - in real app, this would come from preview data
    const values = ['High', 'Medium', 'Low'];
    return values[Math.floor(Math.random() * values.length)];
  };

  const getYoutubeDuration = () => {
    // Mock duration - in real app, this would come from YouTube API
    const durations = ['5:30', '12:45', '8:20', '15:10', '6:55'];
    return durations[Math.floor(Math.random() * durations.length)];
  };

  const getYoutubeViews = () => {
    // Mock views - in real app, this would come from YouTube API
    const views = [1200, 5400, 12000, 25000, 8900];
    return views[Math.floor(Math.random() * views.length)].toLocaleString();
  };

  const progress = getProgressPercentage(article.workflow_stage);
  const qualityScore = getQualityScore();
  const strategicValue = getStrategicValue();
  const isAwaitingFinalApproval = article.workflow_stage === 'awaiting_final_approval';

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all duration-300">
      <CardHeader className="pb-3">
        {/* Main Title and Status */}
        <div className="flex items-start justify-between">
          <div className="flex-1 pr-4">
            <h3 className="text-white font-semibold text-lg mb-2 line-clamp-2 leading-tight">
              {article.title}
            </h3>
            <div className="flex items-center gap-3 text-sm">
              <div className="flex items-center space-x-2 text-gray-400">
                {getStageIcon(article.workflow_stage)}
                <span>{article.channel_name || 'Unknown Channel'}</span>
              </div>
              <Badge variant="outline" className="text-xs bg-purple-500/20 text-purple-300 border-purple-500/30">
                {article.workflow_stage?.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </Badge>
            </div>
          </div>
          
          {/* Quality & Strategic Indicators + Banner Generation - Only for Final Approval */}
          {isAwaitingFinalApproval && (
            <div className="flex flex-col items-end gap-2 relative">
              {/* Banner Generation Icon */}
              <div 
                className="absolute top-0 right-0 w-6 h-6 bg-white/10 rounded-full flex items-center justify-center cursor-pointer hover:bg-white/20 transition-colors"
                onClick={handleBannerGeneration}
                title={bannerStatus === 'loading' ? 'Generating...' : 'Generate Banner'}
              >
                {bannerStatus === 'loading' ? (
                  <Loader2 className="w-3 h-3 text-white animate-spin" />
                ) : (
                  <Wand2 className="w-3 h-3 text-white" />
                )}
              </div>
              
              <div className="flex items-center gap-2 mt-6">
                <Star className="w-4 h-4 text-yellow-400" />
                <span className="text-sm text-white font-medium">{qualityScore}%</span>
              </div>
              <Badge 
                variant={strategicValue === 'High' ? 'default' : strategicValue === 'Medium' ? 'secondary' : 'outline'}
                className="text-xs"
              >
                {strategicValue} Value
              </Badge>
            </div>
          )}
        </div>

        {/* Progress Bar */}
        <div className="mt-4">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-400">Workflow Progress</span>
            <span className="text-white font-medium">{progress}%</span>
          </div>
          <div className="w-full bg-gray-700/50 rounded-full h-2">
            <div 
              className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {/* Detailed View - Only for Awaiting Final Approval */}
        {isAwaitingFinalApproval ? (
          <>
            {/* Key Metrics Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div className="bg-white/5 rounded-lg p-3 text-center">
                <PlayCircle className="w-4 h-4 text-blue-400 mx-auto mb-1" />
                <div className="text-xs text-gray-400">Duration</div>
                <div className="text-sm text-white font-medium">{getYoutubeDuration()}</div>
              </div>
              
              <div className="bg-white/5 rounded-lg p-3 text-center">
                <Eye className="w-4 h-4 text-green-400 mx-auto mb-1" />
                <div className="text-xs text-gray-400">Views</div>
                <div className="text-sm text-white font-medium">{getYoutubeViews()}</div>
              </div>
              
              <div className="bg-white/5 rounded-lg p-3 text-center">
                <BookOpen className="w-4 h-4 text-orange-400 mx-auto mb-1" />
                <div className="text-xs text-gray-400">Read Time</div>
                <div className="text-sm text-white font-medium">{getEstimatedReadingTime(article.content)}</div>
              </div>
              
              <div className="bg-white/5 rounded-lg p-3 text-center">
                <Timer className="w-4 h-4 text-purple-400 mx-auto mb-1" />
                <div className="text-xs text-gray-400">In Stage</div>
                <div className="text-sm text-white font-medium">{getTimeInStage(article.created_at, article.full_article_generated_at)}</div>
              </div>
            </div>

            {/* Generated Banners Display */}
            <div className="mb-4">
              <div className="flex items-center justify-between text-sm font-medium text-white mb-2">
                <div className="flex items-center gap-2">
                  <Image className="w-4 h-4 text-blue-400" />
                  <span>Suggested Banners</span>
                  {existingBanners.length > 0 && (
                    <Badge variant="secondary" className="text-xs">
                      {existingBanners.length} available
                    </Badge>
                  )}
                </div>
                {loadingBanners && (
                  <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                )}
              </div>
              
              {existingBanners.length > 0 ? (
                <div className="space-y-3">
                  {/* Main Banner */}
                  {bannerUrl && (
                    <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                      <div className="relative">
                        <img 
                          src={bannerUrl} 
                          alt="Generated banner" 
                          className="w-full h-32 object-cover rounded-lg"
                        />
                        <div className="absolute top-2 right-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                          Generated
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {/* Additional Banner Options */}
                  {existingBanners.length > 1 && (
                    <div className="grid grid-cols-3 gap-2">
                      {existingBanners.slice(0, 3).map((banner, index) => (
                        banner.banner_url && banner.banner_url !== bannerUrl && (
                          <div key={banner.id} className="relative group cursor-pointer" onClick={() => setBannerUrl(banner.banner_url!)}>
                            <img 
                              src={banner.banner_url} 
                              alt={`Banner option ${index + 1}`}
                              className="w-full h-16 object-cover rounded-lg opacity-60 hover:opacity-100 transition-opacity"
                            />
                            <div className="absolute inset-0 bg-black/20 hover:bg-transparent transition-colors rounded-lg" />
                            <div className="absolute bottom-1 right-1 bg-purple-500 text-white text-xs px-1.5 py-0.5 rounded">
                              Alt {index + 1}
                            </div>
                          </div>
                        )
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                  <div className="relative">
                    <div className="w-full h-32 bg-gray-700/50 rounded-lg flex items-center justify-center">
                      {article.video_id ? (
                        <img 
                          src={`https://img.youtube.com/vi/${article.video_id}/maxresdefault.jpg`}
                          alt="YouTube thumbnail"
                          className="w-full h-32 object-cover rounded-lg"
                        />
                      ) : (
                        <div className="flex flex-col items-center text-gray-400">
                          <PlayCircle className="w-8 h-8 mb-2" />
                          <span className="text-sm">No banners generated yet</span>
                        </div>
                      )}
                    </div>
                    <div className="absolute top-2 right-2 bg-blue-500 text-white text-xs px-2 py-1 rounded-full">
                      YouTube
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Expandable Details */}
            <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="w-full justify-between text-gray-400 hover:text-white p-2">
                  <span className="text-sm">Detailed Information</span>
                  {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </Button>
              </CollapsibleTrigger>
              
              <CollapsibleContent className="space-y-4 mt-4">
                {/* Timeline Section */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-white">
                    <Calendar className="w-4 h-4 text-blue-400" />
                    Processing Timeline
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Video Upload:</span>
                      <span className="text-white">{formatDate(article.created_at)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Preview Created:</span>
                      <span className="text-white">{formatDateTime(article.created_at)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Article Generated:</span>
                      <span className="text-white">{formatDateTime(article.full_article_generated_at)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Processing Time:</span>
                      <span className="text-white">
                        {article.full_article_generated_at ? 
                          `${Math.floor((new Date(article.full_article_generated_at).getTime() - new Date(article.created_at).getTime()) / (1000 * 60))} min` : 
                          'Processing...'
                        }
                      </span>
                    </div>
                  </div>
                </div>

                <Separator className="bg-white/10" />

                {/* Content Analysis */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-white">
                    <BarChart3 className="w-4 h-4 text-green-400" />
                    Content Analysis
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Word Count:</span>
                      <span className="text-white">{getWordCount(article.content)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Quality Score:</span>
                      <span className="text-green-400 font-medium">{qualityScore}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Strategic Fit:</span>
                      <span className={`font-medium ${
                        strategicValue === 'High' ? 'text-green-400' : 
                        strategicValue === 'Medium' ? 'text-yellow-400' : 'text-orange-400'
                      }`}>
                        {strategicValue}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Target Audience:</span>
                      <span className="text-white">Tech Professionals</span>
                    </div>
                  </div>
                </div>

                <Separator className="bg-white/10" />

                {/* Article Preview */}
                {article.excerpt && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm font-medium text-white">
                      <FileText className="w-4 h-4 text-purple-400" />
                      Article Preview
                    </div>
                    <div className="bg-white/5 rounded-lg p-3">
                      <p className="text-sm text-gray-300 line-clamp-3 leading-relaxed">
                        {article.excerpt || article.content?.substring(0, 200) + '...'}
                      </p>
                    </div>
                  </div>
                )}

                <Separator className="bg-white/10" />

                {/* External Links */}
                <div className="flex flex-wrap gap-2">
                  {article.video_id && (
                    <Button variant="outline" size="sm" asChild className="border-white/20 text-white hover:bg-white/10">
                      <a 
                        href={`https://youtube.com/watch?v=${article.video_id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2"
                      >
                        <PlayCircle className="w-3 h-3" />
                        Watch Source Video
                      </a>
                    </Button>
                  )}
                  
                  <Button variant="outline" size="sm" className="border-white/20 text-white hover:bg-white/10">
                    <Globe className="w-3 h-3 mr-2" />
                    Preview Article
                  </Button>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </>
        ) : (
          /* Simplified View for Other Stages */
          <div className="space-y-3">
            {/* Basic Info */}
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-400">Created:</span>
              <span className="text-white">{formatDate(article.created_at)}</span>
            </div>
            
            {article.full_article_generated_at && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-400">Generated:</span>
                <span className="text-white">{formatDateTime(article.full_article_generated_at)}</span>
              </div>
            )}
            
            {/* Time in current stage */}
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-400">Time in Stage:</span>
              <span className="text-white font-medium">{getTimeInStage(article.created_at, article.full_article_generated_at)}</span>
            </div>
            
            {/* Quick link to source video */}
            {article.video_id && (
              <div className="pt-2">
                <Button variant="outline" size="sm" asChild className="border-white/20 text-white hover:bg-white/10 w-full">
                  <a 
                    href={`https://youtube.com/watch?v=${article.video_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2"
                  >
                    <PlayCircle className="w-3 h-3" />
                    View Source Video
                  </a>
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Action Buttons - Only show for Final Approval stage */}
        {isAwaitingFinalApproval && (
          <div className="border-t border-white/10 pt-4 mt-4">
            <ArticleApprovalActions
              article={article}
              userId={userId}
              onUpdate={onUpdate}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ArticleWorkflowCard;