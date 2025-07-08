import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Eye, 
  Zap, 
  Clock, 
  CheckCircle, 
  X,
  RefreshCw, 
  Grid3X3, 
  List, 
  Search, 
  Upload,
  Play,
  Target,
  TrendingUp,
  Users,
  Calendar,
  User,
  Pause,
  Star,
  MoreVertical,
  FileText,
  Settings
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import ArticlePreviewManager from './ArticlePreviewManager';
import ArticleBannerPreview from './ArticleBannerPreview';

interface PipelineStats {
  pendingReview: number;
  approved: number;
  publishReady: number;
  rejected: number;
}

interface ArticlePreview {
  id: string;
  suggested_title: string;
  summary: string;
  video_title: string;
  channel_name: string;
  video_id: string;
  video_url: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  approved_at?: string;
  strategic_value: string;
}

interface GeneratedArticle {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  status: string;
  channel_name: string;
  video_id: string;
  created_at: string;
  published_at?: string | null;
  wordpress_post_id?: number | null;
  featured_image_url?: string | null;
}

const UnifiedArticlePipelineDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<PipelineStats>({
    pendingReview: 0,
    approved: 0,
    publishReady: 0,
    rejected: 0
  });
  const [customerId, setCustomerId] = useState<string>('');
  const [articlePreviews, setArticlePreviews] = useState<ArticlePreview[]>([]);
  const [generatedArticles, setGeneratedArticles] = useState<GeneratedArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [activeWorkflowStep, setActiveWorkflowStep] = useState(1);
  const [generatingPreviews, setGeneratingPreviews] = useState(false);
  const [generatingArticles, setGeneratingArticles] = useState<Set<string>>(new Set());
  const [publishingArticles, setPublishingArticles] = useState<Set<string>>(new Set());
  const [hasActiveChannels, setHasActiveChannels] = useState(false);
  const [hasContentStrategy, setHasContentStrategy] = useState(false);
  const [validationLoading, setValidationLoading] = useState(true);

  // Get customer ID
  useEffect(() => {
    const getCustomerId = async () => {
      if (user) {
        const { data, error } = await supabase
          .from('customers')
          .select('id')
          .eq('user_id', user.id)
          .single();
        
        if (data && !error) {
          setCustomerId(data.id);
        }
      }
    };
    
    getCustomerId();
  }, [user]);

  // Load data when customerId changes
  useEffect(() => {
    if (customerId) {
      loadDashboardData();
    }
  }, [customerId, refreshTrigger]);

  // Real-time subscription for updates
  useEffect(() => {
    if (!customerId) return;

    const subscription = supabase
      .channel('article-pipeline')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'article_previews'
        }, 
        () => loadDashboardData()
      )
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'articles'
        }, 
        () => loadDashboardData()
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [customerId]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      // Load article previews
      const { data: previews, error: previewsError } = await supabase
        .from('article_previews')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (previewsError) throw previewsError;

      // Load generated articles  
      const { data: articles, error: articlesError } = await supabase
        .from('articles')
        .select('*')
        .eq('customer_id', customerId)
        .in('status', ['pending', 'published'])
        .order('created_at', { ascending: false });

      if (articlesError) throw articlesError;

      const typedPreviews: ArticlePreview[] = (previews || []).map(preview => ({
        ...preview,
        status: preview.status as 'pending' | 'approved' | 'rejected'
      }));

      const typedArticles: GeneratedArticle[] = articles || [];

      setArticlePreviews(typedPreviews);
      setGeneratedArticles(typedArticles);

      // Calculate stats
      const pendingCount = typedPreviews.filter(p => p.status === 'pending').length;
      const approvedCount = typedPreviews.filter(p => p.status === 'approved').length;
      const publishReadyCount = typedArticles.filter(a => a.status === 'pending').length;
      const rejectedCount = typedPreviews.filter(p => p.status === 'rejected').length;

      setStats({
        pendingReview: pendingCount,
        approved: approvedCount,
        publishReady: publishReadyCount,
        rejected: rejectedCount
      });

      // Determine active workflow step
      if (pendingCount > 0) {
        setActiveWorkflowStep(1);
      } else if (approvedCount > 0) {
        setActiveWorkflowStep(2);
      } else if (publishReadyCount > 0) {
        setActiveWorkflowStep(3);
      } else {
        setActiveWorkflowStep(1);
      }

    } catch (error) {
      console.error('Error loading dashboard data:', error);
      toast({
        title: "Error",
        description: "Failed to load dashboard data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const generateArticlePreviews = async () => {
    // Check prerequisites before starting
    if (!hasActiveChannels) {
      toast({
        title: "Setup Required",
        description: "Please add and activate YouTube channels first. Go to Channel Manager to add channels.",
        variant: "destructive"
      });
      return;
    }

    if (!hasContentStrategy) {
      toast({
        title: "Setup Required", 
        description: "Please set up your content strategy first. Go to Content Strategy to configure your preferences.",
        variant: "destructive"
      });
      return;
    }

    setGeneratingPreviews(true);
    try {
      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: {
          userId: user?.id,
          userEmail: user?.email,
          previewMode: true,
          manual: true
        }
      });

      if (error) throw error;

      toast({
        title: "Previews Generated",
        description: `Generated ${data?.previewsCreated || 0} article previews for review`
      });

      setRefreshTrigger(prev => prev + 1);
    } catch (error) {
      console.error('Error generating previews:', error);
      toast({
        title: "Error",
        description: "Failed to generate article previews",
        variant: "destructive"
      });
    } finally {
      setGeneratingPreviews(false);
    }
  };

  const isGenerateButtonDisabled = generatingPreviews || validationLoading || !hasActiveChannels || !hasContentStrategy;

  const getGenerateButtonTooltip = () => {
    if (validationLoading) return "Checking prerequisites...";
    if (!hasActiveChannels) return "Please add and activate YouTube channels first";
    if (!hasContentStrategy) return "Please set up your content strategy first";
    if (generatingPreviews) return "Generating articles...";
    return "Generate article previews from your YouTube channels";
  };

  const generateFullArticle = async (preview: ArticlePreview) => {
    setGeneratingArticles(prev => new Set(prev).add(preview.id));
    
    try {
      const prompt = `Generate a comprehensive, SEO-optimized article based on this approved preview:

TITLE: ${preview.suggested_title}
SUMMARY: ${preview.summary}
VIDEO: ${preview.video_title}
CHANNEL: ${preview.channel_name}
STRATEGIC VALUE: ${preview.strategic_value}

Please create a detailed, professional article that expands on this summary. Structure it with:

TITLE: [SEO-optimized title]
EXCERPT: [Compelling 2-3 sentence summary]
CONTENT: [Full article with proper H2/H3 headings, engaging introduction, detailed sections, and strong conclusion]

Make the content valuable, engaging, actionable, and optimized for search engines.`;

      const { data, error } = await supabase.functions.invoke('generate-articles', {
        body: {
          prompt: prompt,
          maxTokens: 3000,
          temperature: 0.7,
          language: 'English',
          isFullArticle: true,
          userId: user?.id,
          customerId: customerId,
          videoData: {
            title: preview.video_title,
            url: preview.video_url,
            channel: preview.channel_name
          }
        }
      });

      if (error) throw error;

      if (data?.success && data?.content) {
        const content = data.content;
        let title = preview.suggested_title;
        let excerpt = preview.summary;
        let articleContent = content;

        // Try to extract structured content
        const titleMatch = content.match(/TITLE:\s*(.+?)(?:\n|EXCERPT:|$)/i);
        const excerptMatch = content.match(/EXCERPT:\s*(.+?)(?:\n|CONTENT:|$)/i);
        const contentMatch = content.match(/CONTENT:\s*([\s\S]+?)$/i);

        if (titleMatch) title = titleMatch[1].trim();
        if (excerptMatch) excerpt = excerptMatch[1].trim();
        if (contentMatch) articleContent = contentMatch[1].trim();

        // Create the full article
        const { data: articleData, error: articleError } = await supabase
          .from('articles')
          .insert({
            customer_id: customerId,
            title: title,
            excerpt: excerpt,
            content: articleContent,
            status: 'pending',
            channel_name: preview.channel_name,
            video_id: preview.video_id,
            source_channel_id: null
          })
          .select()
          .single();

        if (articleError) throw articleError;

        // Update the preview with the article_id
        await supabase
          .from('article_previews')
          .update({ article_id: articleData.id })
          .eq('id', preview.id);

        toast({
          title: "Article Generated Successfully",
          description: `"${title}" has been generated and is ready for publishing.`
        });

        setRefreshTrigger(prev => prev + 1);
      }
    } catch (error) {
      console.error('Error generating article:', error);
      toast({
        title: "Generation Failed",
        description: "Failed to generate article. Please try again.",
        variant: "destructive"
      });
    } finally {
      setGeneratingArticles(prev => {
        const newSet = new Set(prev);
        newSet.delete(preview.id);
        return newSet;
      });
    }
  };

  const publishToWordPress = async (article: GeneratedArticle) => {
    setPublishingArticles(prev => new Set(prev).add(article.id));
    try {
      // Get WordPress credentials
      const { data: wpCredentials, error: wpError } = await supabase
        .from('user_wp_credentials') 
        .select('*')
        .eq('user_id', user?.id)
        .eq('status', 'connected')
        .order('updated_at', { ascending: false })
        .limit(1)
        .single();

      if (wpError || !wpCredentials) {
        throw new Error('WordPress connection not found. Please connect your WordPress site in Settings → Integrations first.');
      }

      const cleanUrl = wpCredentials.wp_url.replace(/\/$/, '');
      const credentials = btoa(`${wpCredentials.wp_username}:${wpCredentials.wp_password}`);

      const postData = {
        title: article.title,
        content: article.content || '',
        status: 'publish',
        excerpt: article.excerpt
      };

      const response = await fetch(`${cleanUrl}/wp-json/wp/v2/posts`, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(postData)
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`WordPress API error: ${response.status} - ${errorData}`);
      }

      const result = await response.json();

      // Update article status
      const { error } = await supabase
        .from('articles')
        .update({ 
          status: 'published',
          published_at: new Date().toISOString(),
          wordpress_post_id: result.id
        })
        .eq('id', article.id);

      if (error) throw error;

      toast({
        title: "Article Published Successfully! 🚀",
        description: `"${article.title}" has been published to WordPress. Post ID: ${result.id}`
      });

      setRefreshTrigger(prev => prev + 1);
      
    } catch (error: any) {
      console.error('Error publishing article:', error);
      toast({
        title: "Publishing Failed",
        description: error.message || "Failed to publish article. Please check your WordPress connection.",
        variant: "destructive"
      });
    } finally {
      setPublishingArticles(prev => {
        const newSet = new Set(prev);
        newSet.delete(article.id);
        return newSet;
      });
    }
  };

  const approvedPreviews = articlePreviews.filter(p => p.status === 'approved');
  const pendingArticles = generatedArticles.filter(a => a.status === 'pending');

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-6 h-6 animate-spin text-blue-400 mr-2" />
        <span className="text-white">Loading pipeline data...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="text-center">
        <h1 className="text-4xl font-bold text-white mb-2">Article Production Pipeline</h1>
        <p className="text-white/80 text-lg">Complete workflow from preview generation to publishing</p>
        
        {/* Progress Bar */}
        <div className="mt-6 max-w-4xl mx-auto">
          <div className="flex items-center justify-between text-white/60 text-sm mb-2">
            <span>Pending Review</span>
            <span>Approved ({stats.approved})</span>
            <span>Publish Ready ({stats.publishReady})</span>
          </div>
          <Progress 
            value={stats.approved > 0 || stats.publishReady > 0 ? (stats.publishReady > 0 ? 100 : 66) : (stats.pendingReview > 0 ? 33 : 0)} 
            className="h-2 bg-white/20" 
          />
        </div>
      </div>

      {/* Workflow Visualization */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
        {/* Step 1: Generate Preview */}
        <Card className={`bg-white/10 backdrop-blur-md border-white/20 transition-all duration-300 ${activeWorkflowStep === 1 ? 'ring-2 ring-blue-400 scale-105' : ''}`}>
          <CardContent className="p-6 text-center">
            <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${activeWorkflowStep === 1 ? 'bg-blue-500' : 'bg-white/20'}`}>
              <div className="text-2xl font-bold text-white">1</div>
            </div>
            <div className="mb-2">
              <Eye className="w-6 h-6 mx-auto text-blue-400 mb-2" />
              <h3 className="text-lg font-semibold text-white">Generate Preview</h3>
            </div>
            <p className="text-white/70 text-sm mb-4">Get article ideas based on your strategy</p>
            <Button 
              onClick={() => {
                console.log('Generate Articles button clicked - disabled:', isGenerateButtonDisabled);
                generateArticlePreviews();
              }}
              disabled={isGenerateButtonDisabled}
              className="bg-white/90 text-blue-900 hover:bg-white w-full disabled:opacity-50 disabled:cursor-not-allowed"
              title={getGenerateButtonTooltip()}
            >
              {generatingPreviews ? (
                <>
                  <Clock className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : validationLoading ? (
                <>
                  <Clock className="w-4 h-4 mr-2 animate-spin" />
                  Checking...
                </>
              ) : (
                'Generate Articles Preview'
              )}
            </Button>
            {(!hasActiveChannels || !hasContentStrategy) && !validationLoading && (
              <div className="mt-2 text-xs text-amber-300 space-y-1">
                {!hasActiveChannels && (
                  <p>⚠️ No active YouTube channels found</p>
                )}
                {!hasContentStrategy && (
                  <p>⚠️ Content strategy not configured</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Step 2: Review & Approve */}
        <Card className={`bg-white/10 backdrop-blur-md border-white/20 transition-all duration-300 ${activeWorkflowStep === 2 ? 'ring-2 ring-green-400 scale-105' : ''}`}>
          <CardContent className="p-6 text-center">
            <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${activeWorkflowStep === 2 ? 'bg-green-500' : 'bg-white/20'}`}>
              <div className="text-2xl font-bold text-white">2</div>
            </div>
            <div className="mb-2">
              <CheckCircle className="w-6 h-6 mx-auto text-green-400 mb-2" />
              <h3 className="text-lg font-semibold text-white">Review & Approve</h3>
            </div>
            <p className="text-white/70 text-sm mb-4">Pick the best titles to move forward</p>
            <Button 
              onClick={() => window.location.href = '/article-preview?tab=pending'}
              className="bg-white/90 text-green-900 hover:bg-white w-full"
              disabled={stats.pendingReview === 0}
            >
              Review & Configure →
            </Button>
          </CardContent>
        </Card>

        {/* Step 3: Generate Full Article */}
        <Card className={`bg-white/10 backdrop-blur-md border-white/20 transition-all duration-300 ${activeWorkflowStep === 3 ? 'ring-2 ring-purple-400 scale-105' : ''}`}>
          <CardContent className="p-6 text-center">
            <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${activeWorkflowStep === 3 ? 'bg-purple-500' : 'bg-white/20'}`}>
              <div className="text-2xl font-bold text-white">3</div>
            </div>
            <div className="mb-2">
              <Zap className="w-6 h-6 mx-auto text-purple-400 mb-2" />
              <h3 className="text-lg font-semibold text-white">Generate Full Article</h3>
            </div>
            <p className="text-white/70 text-sm mb-4">Create full-length content automatically</p>
            <Button 
              className="bg-white/90 text-purple-900 hover:bg-white w-full"
              disabled={stats.approved === 0}
            >
              Generate Full Articles →
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Status Dashboard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-white/10 backdrop-blur-md border-amber-500/20 hover:bg-white/15 transition-all cursor-pointer">
          <CardContent className="p-6 text-center">
            <Clock className="w-8 h-8 mx-auto mb-2 text-amber-400" />
            <div className="text-3xl font-bold text-white mb-1">{stats.pendingReview}</div>
            <div className="text-amber-400 text-sm font-medium">Pending Review</div>
          </CardContent>
        </Card>

        <Card className="bg-white/10 backdrop-blur-md border-green-500/20 hover:bg-white/15 transition-all cursor-pointer">
          <CardContent className="p-6 text-center">
            <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-400" />
            <div className="text-3xl font-bold text-white mb-1">{stats.approved}</div>
            <div className="text-green-400 text-sm font-medium">Approved</div>
          </CardContent>
        </Card>

        <Card className="bg-white/10 backdrop-blur-md border-blue-500/20 hover:bg-white/15 transition-all cursor-pointer">
          <CardContent className="p-6 text-center">
            <Upload className="w-8 h-8 mx-auto mb-2 text-blue-400" />
            <div className="text-3xl font-bold text-white mb-1">{stats.publishReady}</div>
            <div className="text-blue-400 text-sm font-medium">Publish Ready</div>
          </CardContent>
        </Card>

        <Card className="bg-white/10 backdrop-blur-md border-red-500/20 hover:bg-white/15 transition-all cursor-pointer">
          <CardContent className="p-6 text-center">
            <X className="w-8 h-8 mx-auto mb-2 text-red-400" />
            <div className="text-3xl font-bold text-white mb-1">{stats.rejected}</div>
            <div className="text-red-400 text-sm font-medium">Rejected</div>
          </CardContent>
        </Card>
      </div>

      {/* Article Management Interface */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-white text-xl">Article Management</CardTitle>
              <CardDescription className="text-white/70">
                Manage your content pipeline from preview to publish
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/40 w-4 h-4" />
                <Input
                  placeholder="Search articles..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-white/10 border-white/20 text-white placeholder-white/40 w-64"
                />
              </div>
              <div className="flex items-center bg-white/10 rounded-lg p-1">
                <Button
                  variant={viewMode === 'list' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                  className="text-white"
                >
                  <List className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                  className="text-white"
                >
                  <Grid3X3 className="w-4 h-4" />
                </Button>
              </div>
              <Button 
                onClick={() => setRefreshTrigger(prev => prev + 1)}
                variant="outline"
                size="sm"
                className="border-white/20 text-white hover:bg-white/10"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {stats.approved > 0 && (
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Zap className="w-5 h-5 text-blue-400" />
                Ready to Generate ({stats.approved})
              </h3>
              <div className="grid gap-4">
                {approvedPreviews.map((preview) => (
                  <Card key={preview.id} className="bg-white/10 backdrop-blur-sm border-white/20 hover:bg-white/15 transition-all duration-200">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                          <Badge variant="outline" className="text-green-400 border-green-400 bg-green-900/30">
                            Ready to Generate
                          </Badge>
                        </div>
                      </div>
                      
                      <h4 className="text-white font-semibold text-lg mb-2 line-clamp-2">{preview.suggested_title}</h4>
                      <p className="text-white/70 text-sm mb-4 line-clamp-2">{preview.summary}</p>
                      
                      <div className="flex items-center gap-4 text-xs text-white/60 mb-4">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          <span>{new Date(preview.approved_at || preview.created_at).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          <span>{preview.channel_name}</span>
                        </div>
                      </div>
                      
                      {/* Banner Generation Section */}
                      <div className="mb-4 p-3 bg-black/20 rounded-lg border border-white/10">
                        <ArticleBannerPreview
                          articleId={preview.id}
                          articleTitle={preview.suggested_title}
                          articleSummary={preview.summary}
                          channelName={preview.channel_name}
                          onBannerGenerated={(bannerUrl) => {
                            toast({
                              title: "Banner Generated",
                              description: "Article banner has been created successfully",
                            });
                          }}
                        />
                      </div>
                      
                      <div className="flex gap-2">
                        <Button 
                          onClick={() => generateFullArticle(preview)}
                          disabled={generatingArticles.has(preview.id)}
                          className="bg-blue-600 hover:bg-blue-700 flex-1" 
                          size="sm"
                        >
                          {generatingArticles.has(preview.id) ? (
                            <>
                              <Clock className="w-4 h-4 mr-1 animate-spin" />
                              Generating
                            </>
                          ) : (
                            <>
                              <Zap className="w-4 h-4 mr-1" />
                              Generate Article
                            </>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {stats.publishReady > 0 && (
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Upload className="w-5 h-5 text-green-400" />
                Ready to Publish ({stats.publishReady})
              </h3>
              <div className="grid gap-4">
                {pendingArticles.map((article) => (
                  <Card key={article.id} className="bg-white/10 backdrop-blur-sm border-white/20 hover:bg-white/15 transition-all duration-200">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-3">
                        <Badge variant="outline" className="text-green-400 border-green-400 bg-green-900/30">
                          Ready to Publish
                        </Badge>
                      </div>
                      
                      <h4 className="text-white font-semibold text-lg mb-2 line-clamp-2">{article.title}</h4>
                      <p className="text-white/70 text-sm mb-4 line-clamp-2">{article.excerpt}</p>
                      
                      <div className="flex items-center gap-4 text-xs text-white/60 mb-4">
                        <span className="truncate">{article.channel_name}</span>
                        <span>•</span>
                        <span>~{Math.floor((article.content?.length || 0) / 5)} words</span>
                      </div>
                      
                      <div className="flex gap-2">
                        <Button
                          onClick={() => publishToWordPress(article)}
                          disabled={publishingArticles.has(article.id)}
                          className="bg-green-600 hover:bg-green-700 flex-1"
                          size="sm"
                        >
                          {publishingArticles.has(article.id) ? (
                            <>
                              <Clock className="w-3 h-3 mr-1 animate-spin" />
                              Publishing
                            </>
                          ) : (
                            <>
                              <Upload className="w-3 h-3 mr-1" />
                              Publish to WordPress
                            </>
                          )}
                        </Button>
                        
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-white/20 text-white hover:bg-white/10"
                        >
                          <Eye className="w-3 h-3" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {stats.pendingReview === 0 && stats.approved === 0 && stats.publishReady === 0 && (
            <div className="text-center py-12">
              <Clock className="w-16 h-16 mx-auto mb-4 text-white/40" />
              <h3 className="text-white text-xl font-medium mb-2">No content in pipeline</h3>
              <p className="text-white/60 mb-6">
                Generate some article previews to get started with your content creation workflow.
              </p>
              <Button 
                onClick={generateArticlePreviews}
                disabled={isGenerateButtonDisabled}
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 disabled:opacity-50 disabled:cursor-not-allowed"
                title={getGenerateButtonTooltip()}
              >
                {generatingPreviews ? (
                  <>
                    <Clock className="w-4 h-4 mr-2 animate-spin" />
                    Generating Previews...
                  </>
                ) : validationLoading ? (
                  <>
                    <Clock className="w-4 h-4 mr-2 animate-spin" />
                    Checking Setup...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 mr-2" />
                    Generate Article Previews
                  </>
                )}
              </Button>
              {(!hasActiveChannels || !hasContentStrategy) && !validationLoading && (
                <div className="mt-4 text-sm text-amber-300 space-y-2">
                  {!hasActiveChannels && (
                    <p>⚠️ No active YouTube channels found. <a href="/channels" className="underline hover:text-amber-200">Add channels here</a></p>
                  )}
                  {!hasContentStrategy && (
                    <p>⚠️ Content strategy not configured. <a href="/strategy" className="underline hover:text-amber-200">Set up strategy here</a></p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Preview Management Section */}
          {stats.pendingReview > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Eye className="w-5 h-5 text-amber-400" />
                Article Preview Management
              </h3>
              <div className="bg-white/5 rounded-lg p-4">
                <ArticlePreviewManager userId={user?.id || ''} />
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default UnifiedArticlePipelineDashboard;