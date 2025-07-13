import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  FileText, 
  Eye, 
  Edit, 
  Calendar,
  ExternalLink,
  Play,
  Settings,
  Target,
  TrendingUp,
  Users,
  Search,
  Filter,
  CheckCircle,
  Clock,
  Zap,
  Upload,
  Star,
  BarChart3,
  ArrowRight,
  Plus,
  RefreshCw,
  Download,
  Trash2,
  MoreVertical,
  ChevronRight,
  Activity,
  Globe,
  Youtube,
  Lightbulb,
  Cog,
  CheckCircle2,
  Send,
  Sparkles,
  List,
  Grid3X3
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { PublishingControls } from '@/components/publishing/PublishingControls';
import { DirectApiGeneration } from '@/services/directApiGeneration';

interface Article {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  status: 'pending' | 'approved' | 'published' | 'rejected';
  channel_name: string;
  video_id: string;
  created_at: string;
  published_at?: string | null;
  wordpress_post_id?: number | null;
  featured_image_url?: string | null;
  quality_score?: number;
  seo_score?: number;
  customer_id: string;
}

interface PipelineStats {
  ideas: number;
  generating: number;
  review: number;
  approved: number;
  publishing: number;
  published: number;
  successRate: number;
  avgProcessingTime: string;
}

const ContentStudio = () => {
  const { user, loading } = useAuth();
  const [customerId, setCustomerId] = useState<string>('');
  const [articles, setArticles] = useState<Article[]>([]);
  const [pipelineStats, setPipelineStats] = useState<PipelineStats>({
    ideas: 0,
    generating: 0,
    review: 0,
    approved: 0,
    publishing: 0,
    published: 0,
    successRate: 0,
    avgProcessingTime: '0 min'
  });
  const [activeTab, setActiveTab] = useState('review');
  const [selectedArticles, setSelectedArticles] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [channelFilter, setChannelFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('grid');
  const [approvedPreviewsCount, setApprovedPreviewsCount] = useState(0);
  const [selectedPipelineStatus, setSelectedPipelineStatus] = useState<string | null>(null);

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

  useEffect(() => {
    if (customerId) {
      loadArticles();
      loadApprovedPreviewsCount();
    }
  }, [customerId]);

  const loadApprovedPreviewsCount = async () => {
    if (!user?.id) return;
    
    try {
      const { count, error } = await supabase
        .from('article_previews')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('status', 'approved');

      if (!error) {
        setApprovedPreviewsCount(count || 0);
      }
    } catch (error) {
      console.error('Error loading approved previews count:', error);
    }
  };

  const loadArticles = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Use real data from database
      const articlesWithScores = (data || []).map(article => ({
        ...article,
        status: (article.status as 'pending' | 'approved' | 'published' | 'rejected') || 'pending',
        // These fields don't exist in DB yet, so we'll show N/A
        quality_score: null,
        seo_score: null
      }));

      setArticles(articlesWithScores);
      
      // Calculate real pipeline stats from actual data
      const totalArticles = articlesWithScores.length;
      const pendingCount = articlesWithScores.filter(a => a.status === 'pending').length;
      const approvedCount = articlesWithScores.filter(a => a.status === 'approved').length;
      const publishedCount = articlesWithScores.filter(a => a.status === 'published').length;
      const successRate = totalArticles > 0 ? Math.round((publishedCount / totalArticles) * 100) : 0;
      
      const stats = {
        ideas: 0, // This would need tracking in your workflow
        generating: 0, // This would need real-time generation tracking  
        review: pendingCount,
        approved: approvedCount,
        publishing: approvedCount, // Ready to publish articles are approved ones
        published: publishedCount,
        successRate: successRate,
        avgProcessingTime: totalArticles > 0 ? 'N/A' : '0 min' // Would need processing time tracking
      };
      setPipelineStats(stats);

    } catch (error) {
      console.error('Error loading articles:', error);
      toast({
        title: "Error",
        description: "Failed to load articles",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const generateNewArticles = async () => {
    try {
      // Check for approved previews first
      const { data: approvedPreviews, error: previewError } = await supabase
        .from('article_previews')
        .select('*')
        .eq('user_id', user?.id)
        .eq('status', 'approved');

      if (previewError) {
        toast({
          title: "Error",
          description: "Failed to load approved previews",
          variant: "destructive"
        });
        return;
      }

      if (!approvedPreviews || approvedPreviews.length === 0) {
        toast({
          title: "No Previews Ready", 
          description: "Approve some article previews first to generate full articles.",
          variant: "destructive"
        });
        return;
      }

      toast({
        title: "Generating Articles",
        description: `Processing ${approvedPreviews.length} approved previews into full articles using direct API integration...`,
      });

      // Use direct API generation for each approved preview
      for (const preview of approvedPreviews) {
        try {
          console.log('🚀 Generating article for preview:', preview.suggested_title);
          
          // Create article record first
          const { data: articleData, error: articleError } = await supabase
            .from('articles')
            .insert({
              customer_id: customerId,
              title: preview.suggested_title,
              video_id: preview.video_id,
              channel_name: preview.channel_name,
              workflow_stage: 'queued_for_generation',
              status: 'generating'
            })
            .select()
            .single();

          if (articleError) {
            console.error('Error creating article record:', articleError);
            continue;
          }

          // Generate content using DirectApiGeneration service
          await DirectApiGeneration.generateAndSaveArticle(
            articleData.id,
            preview.id,
            user?.id || ''
          );

          console.log('✅ Successfully generated article for:', preview.suggested_title);
          
        } catch (error) {
          console.error('Error generating article for preview:', preview.id, error);
          continue;
        }
      }

      toast({
        title: "Articles Generated!",
        description: `Successfully generated ${approvedPreviews.length} articles. Check the pipeline for review.`,
      });

      // Refresh the articles list and approved previews count
      loadArticles();
      loadApprovedPreviewsCount();

    } catch (error) {
      console.error('Error generating articles:', error);
      toast({
        title: "Error",
        description: "An unexpected error occurred while generating articles.",
        variant: "destructive"
      });
    }
  };

  const handleBulkApprove = async () => {
    if (selectedArticles.size === 0) return;
    
    try {
      const { error } = await supabase
        .from('articles')
        .update({ status: 'approved' })
        .in('id', Array.from(selectedArticles));

      if (error) throw error;

      toast({
        title: "Articles Approved",
        description: `${selectedArticles.size} articles approved successfully`,
      });

      setSelectedArticles(new Set());
      loadArticles();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to approve articles",
        variant: "destructive"
      });
    }
  };

  const handleBulkPublish = async () => {
    if (selectedArticles.size === 0) return;
    
    toast({
      title: "Publishing Articles",
      description: `Publishing ${selectedArticles.size} articles to WordPress...`,
    });
  };

  const filteredArticles = articles.filter(article => {
    const matchesSearch = article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         article.channel_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || article.status === statusFilter;
    const matchesChannel = channelFilter === 'all' || article.channel_name === channelFilter;
    
    return matchesSearch && matchesStatus && matchesChannel;
  });

  const getArticlesByTab = (tab: string) => {
    switch (tab) {
      case 'review':
        return filteredArticles.filter(a => a.status === 'pending');
      case 'approved':
        return filteredArticles.filter(a => a.status === 'approved');
      case 'published':
        return filteredArticles.filter(a => a.status === 'published');
      default:
        return filteredArticles;
    }
  };

  const getArticlesByPipelineStatus = (status: string) => {
    switch (status) {
      case 'ideas':
        return []; // Would need to implement ideas tracking
      case 'generating':
        return []; // Would need to implement generating tracking
      case 'review':
        return filteredArticles.filter(a => a.status === 'pending');
      case 'approved':
        return filteredArticles.filter(a => a.status === 'approved');
      case 'publishing':
        return filteredArticles.filter(a => a.status === 'approved'); // Ready to publish are approved articles
      case 'published':
        return filteredArticles.filter(a => a.status === 'published');
      default:
        return [];
    }
  };

  const handlePipelineStatusClick = (status: string) => {
    setSelectedPipelineStatus(status);
  };

  const renderPipelineStatusContent = () => {
    if (!selectedPipelineStatus) return null;

    // Special handling for publishing status
    if (selectedPipelineStatus === 'publishing') {
      return (
        <Card className="bg-white/10 backdrop-blur-md border-white/20 mt-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-white flex items-center gap-2">
                <Send className="w-5 h-5" />
                Publishing Queue & Settings
              </CardTitle>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setSelectedPipelineStatus(null)}
                className="border-white/20 text-white hover:bg-white/10"
              >
                Close
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <PublishingControls 
              userId={user?.id || ''} 
              onPublishingModeChange={(mode) => {
                // Handle publishing mode changes if needed
                console.log('Publishing mode changed to:', mode);
              }}
            />
          </CardContent>
        </Card>
      );
    }

    const statusArticles = getArticlesByPipelineStatus(selectedPipelineStatus);
    const statusLabels = {
      ideas: 'Ideas',
      generating: 'Generating',
      review: 'Review',
      approved: 'Approved',
      publishing: 'Publishing',
      published: 'Published'
    };

    return (
      <Card className="bg-white/10 backdrop-blur-md border-white/20 mt-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5" />
              {statusLabels[selectedPipelineStatus as keyof typeof statusLabels]} Articles ({statusArticles.length})
            </CardTitle>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setSelectedPipelineStatus(null)}
              className="border-white/20 text-white hover:bg-white/10"
            >
              Close
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {statusArticles.length > 0 ? (
              statusArticles.map((article) => (
                <Card key={article.id} className="bg-white/10 backdrop-blur-md border-white/20 hover:bg-white/15 transition-all">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="flex-1">
                        <h3 className="font-semibold text-white mb-2 text-lg">{article.title}</h3>
                        <div className="flex items-center gap-4 text-sm text-blue-200 mb-3">
                          <span className="flex items-center gap-1">
                            <Youtube className="w-4 h-4" />
                            {article.channel_name}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {new Date(article.created_at).toLocaleDateString()}
                          </span>
                          <Badge variant="outline" className={`border-${selectedPipelineStatus === 'approved' ? 'green' : selectedPipelineStatus === 'published' ? 'blue' : 'yellow'}-500/50 text-${selectedPipelineStatus === 'approved' ? 'green' : selectedPipelineStatus === 'published' ? 'blue' : 'yellow'}-400`}>
                            {article.status}
                          </Badge>
                        </div>
                        
                        <p className="text-white/80 mb-4 line-clamp-2">{article.excerpt}</p>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            {renderQualityStars(article.quality_score)}
                            <div className="text-sm text-blue-200">
                              SEO Score: <span className="text-white font-medium">{article.seo_score ? `${article.seo_score}%` : 'N/A'}</span>
                            </div>
                          </div>
                          
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                              <Eye className="w-4 h-4 mr-1" />
                              Preview
                            </Button>
                            {selectedPipelineStatus === 'approved' && (
                              <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                                <Upload className="w-4 h-4 mr-1" />
                                Publish
                              </Button>
                            )}
                            {selectedPipelineStatus === 'review' && (
                              <Button size="sm" className="bg-green-600 hover:bg-green-700">
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Approve
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="col-span-full text-center py-8">
                <p className="text-white/70">No articles found for this status.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  const renderQualityStars = (score: number | null) => {
    if (!score) {
      return (
        <div className="flex items-center gap-1">
          <span className="text-xs text-white/70">Quality score not available</span>
        </div>
      );
    }
    
    const stars = Math.floor(score / 20);
    return (
      <div className="flex items-center gap-1">
        {[...Array(5)].map((_, i) => (
          <Star 
            key={i} 
            className={`w-3 h-3 ${i < stars ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
          />
        ))}
        <span className="text-xs text-white/70 ml-1">({score}%)</span>
      </div>
    );
  };

  if (loading || isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin text-white mx-auto mb-4" />
          <p className="text-white">Loading Content Studio...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header Section */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Content Pipeline Dashboard</h1>
          <p className="text-blue-200 text-lg">Manage your entire content workflow from idea to publish</p>
        </div>

        {/* Quick Stats Bar */}
        <Card className="bg-white/10 backdrop-blur-md border-white/20">
          <CardContent className="p-6">
            <div className="grid grid-cols-4 gap-6 text-center">
              <div>
                <div className="text-2xl font-bold text-white">{pipelineStats.published}</div>
                <div className="text-blue-200 text-sm">Total Published</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-400">{pipelineStats.successRate}%</div>
                <div className="text-blue-200 text-sm">Success Rate</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-yellow-400">{pipelineStats.avgProcessingTime}</div>
                <div className="text-blue-200 text-sm">Avg Processing</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-blue-400">{pipelineStats.review + pipelineStats.approved}</div>
                <div className="text-blue-200 text-sm">Ready to Publish</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Pipeline Overview */}
        <Card className="bg-white/10 backdrop-blur-md border-white/20">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Content Pipeline Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <div 
                  className="bg-purple-500 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2 cursor-pointer hover:bg-purple-600 transition-colors"
                  onClick={() => handlePipelineStatusClick('ideas')}
                >
                  <Lightbulb className="w-4 h-4" />
                  Ideas: {pipelineStats.ideas}
                </div>
                <ArrowRight className="w-4 h-4 text-gray-400" />
              </div>
              <div className="flex items-center gap-2">
                <div 
                  className="bg-orange-500 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2 cursor-pointer hover:bg-orange-600 transition-colors"
                  onClick={() => handlePipelineStatusClick('generating')}
                >
                  <Cog className="w-4 h-4" />
                  Generating: {pipelineStats.generating}
                </div>
                <ArrowRight className="w-4 h-4 text-gray-400" />
              </div>
              <div className="flex items-center gap-2">
                <div 
                  className="bg-yellow-500 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2 cursor-pointer hover:bg-yellow-600 transition-colors"
                  onClick={() => handlePipelineStatusClick('review')}
                >
                  <Eye className="w-4 h-4" />
                  Review: {pipelineStats.review}
                </div>
                <ArrowRight className="w-4 h-4 text-gray-400" />
              </div>
              <div className="flex items-center gap-2">
                <div 
                  className="bg-blue-500 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2 cursor-pointer hover:bg-blue-600 transition-colors"
                  onClick={() => handlePipelineStatusClick('approved')}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Approved: {pipelineStats.approved}
                </div>
                <ArrowRight className="w-4 h-4 text-gray-400" />
              </div>
              <div className="flex items-center gap-2">
                <div 
                  className="bg-indigo-500 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2 cursor-pointer hover:bg-indigo-600 transition-colors"
                  onClick={() => handlePipelineStatusClick('publishing')}
                >
                  <Send className="w-4 h-4" />
                  Publishing: {pipelineStats.publishing}
                </div>
                <ArrowRight className="w-4 h-4 text-gray-400" />
              </div>
              <div 
                className="bg-green-500 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2 cursor-pointer hover:bg-green-600 transition-colors"
                onClick={() => handlePipelineStatusClick('published')}
              >
                <Sparkles className="w-4 h-4" />
                Published: {pipelineStats.published}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Pipeline Status Content */}
        {renderPipelineStatusContent()}

        {/* Quick Actions Center */}
        <Card className="bg-white/10 backdrop-blur-md border-white/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-semibold text-white flex items-center gap-2">
                <Zap className="w-5 h-5" />
                Quick Actions
              </h3>
              <div className="flex gap-3">
                <Button 
                  onClick={generateNewArticles} 
                  className="bg-purple-600 hover:bg-purple-700"
                  disabled={approvedPreviewsCount === 0}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Generate Articles {approvedPreviewsCount > 0 && `(${approvedPreviewsCount})`}
                </Button>
                <Button onClick={() => setActiveTab('review')} variant="outline" className="border-white/20 text-white hover:bg-white/10">
                  <Eye className="w-4 h-4 mr-2" />
                  Review Queue ({pipelineStats.review})
                </Button>
                <Button onClick={handleBulkApprove} variant="outline" className="border-white/20 text-white hover:bg-white/10" disabled={selectedArticles.size === 0}>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Bulk Approve ({selectedArticles.size})
                </Button>
                <Button onClick={handleBulkPublish} className="bg-green-600 hover:bg-green-700" disabled={selectedArticles.size === 0}>
                  <Upload className="w-4 h-4 mr-2" />
                  Publish Ready ({selectedArticles.size})
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Search and Filters */}
        <Card className="bg-white/10 backdrop-blur-md border-white/20">
          <CardContent className="p-4">
            <div className="flex gap-4 items-center">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input 
                  className="pl-10 bg-white/10 border-white/20 text-white placeholder-gray-300"
                  placeholder="Search by title, channel, keywords..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-48 bg-white/10 border-white/20 text-white">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending Review</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                </SelectContent>
              </Select>
              <Select value={channelFilter} onValueChange={setChannelFilter}>
                <SelectTrigger className="w-48 bg-white/10 border-white/20 text-white">
                  <SelectValue placeholder="Filter by channel" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Channels</SelectItem>
                  {Array.from(new Set(articles.map(a => a.channel_name))).map(channel => (
                    <SelectItem key={channel} value={channel}>{channel}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              {/* View Mode Toggle */}
              <div className="flex bg-white/10 rounded-lg p-1 border border-white/20">
                <Button
                  size="sm"
                  variant={viewMode === 'list' ? 'default' : 'ghost'}
                  onClick={() => setViewMode('list')}
                  className={`px-3 py-1.5 ${viewMode === 'list' ? 'bg-white/20 text-white shadow-sm' : 'text-white/70 hover:text-white hover:bg-white/10'}`}
                >
                  <List className="w-4 h-4" />
                </Button>
                <Button
                  size="sm"
                  variant={viewMode === 'grid' ? 'default' : 'ghost'}
                  onClick={() => setViewMode('grid')}
                  className={`px-3 py-1.5 ${viewMode === 'grid' ? 'bg-white/20 text-white shadow-sm' : 'text-white/70 hover:text-white hover:bg-white/10'}`}
                >
                  <Grid3X3 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="bg-white/10 border-white/20">
            <TabsTrigger value="review" className="data-[state=active]:bg-white/20 data-[state=active]:text-white text-white/70 flex items-center gap-2">
              <Eye className="w-4 h-4" />
              Review Queue ({pipelineStats.review})
            </TabsTrigger>
            <TabsTrigger value="approved" className="data-[state=active]:bg-white/20 data-[state=active]:text-white text-white/70 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Approved ({pipelineStats.approved})
            </TabsTrigger>
            <TabsTrigger value="published" className="data-[state=active]:bg-white/20 data-[state=active]:text-white text-white/70 flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              Published ({pipelineStats.published})
            </TabsTrigger>
            <TabsTrigger value="analytics" className="data-[state=active]:bg-white/20 data-[state=active]:text-white text-white/70 flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Analytics
            </TabsTrigger>
          </TabsList>

          {/* Bulk Actions Toolbar */}
          {selectedArticles.size > 0 && (
            <Card className="bg-green-500/20 border-green-500/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-white font-medium">
                    {selectedArticles.size} articles selected
                  </span>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={handleBulkApprove} className="bg-green-600 hover:bg-green-700">
                      <CheckCircle className="w-4 h-4 mr-1" />
                      Approve All
                    </Button>
                    <Button size="sm" onClick={handleBulkPublish} className="bg-blue-600 hover:bg-blue-700">
                      <Upload className="w-4 h-4 mr-1" />
                      Publish All
                    </Button>
                    <Button size="sm" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                      <Download className="w-4 h-4 mr-1" />
                      Export
                    </Button>
                    <Button size="sm" variant="outline" className="border-red-500/50 text-red-400 hover:bg-red-500/20">
                      <Trash2 className="w-4 h-4 mr-1" />
                      Delete
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <TabsContent value="review" className="space-y-4">
            <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-3'}>
              {getArticlesByTab('review').map((article) => (
                <Card key={article.id} className={`bg-white/10 backdrop-blur-md border-white/20 hover:bg-white/15 transition-all ${viewMode === 'list' ? 'p-3' : ''}`}>
                  <CardContent className={viewMode === 'grid' ? 'p-6' : 'p-4'}>
                    <div className={`flex items-start gap-4 ${viewMode === 'list' ? 'items-center' : ''}`}>
                      <Checkbox 
                        checked={selectedArticles.has(article.id)}
                        onCheckedChange={(checked) => {
                          const newSelected = new Set(selectedArticles);
                          if (checked) {
                            newSelected.add(article.id);
                          } else {
                            newSelected.delete(article.id);
                          }
                          setSelectedArticles(newSelected);
                        }}
                        className="mt-1"
                      />
                      
                      <div className="flex-1">
                        <h3 className={`font-semibold text-white mb-2 ${viewMode === 'list' ? 'text-base' : 'text-lg'}`}>{article.title}</h3>
                        <div className={`flex items-center gap-4 text-sm text-blue-200 mb-3 ${viewMode === 'list' ? 'mb-2' : ''}`}>
                          <span className="flex items-center gap-1">
                            <Youtube className="w-4 h-4" />
                            {article.channel_name}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {new Date(article.created_at).toLocaleDateString()}
                          </span>
                          <Badge variant="outline" className="border-yellow-500/50 text-yellow-400">
                            {article.status}
                          </Badge>
                        </div>
                        
                        {viewMode === 'grid' && (
                          <p className="text-white/80 mb-4 line-clamp-2">{article.excerpt}</p>
                        )}
                        
                        <div className={`flex items-center justify-between ${viewMode === 'list' ? 'mt-2' : ''}`}>
                          <div className="flex items-center gap-4">
                            {renderQualityStars(article.quality_score)}
                            <div className="text-sm text-blue-200">
                              SEO Score: <span className="text-white font-medium">{article.seo_score ? `${article.seo_score}%` : 'N/A'}</span>
                            </div>
                          </div>
                          
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                              <Eye className="w-4 h-4 mr-1" />
                              {viewMode === 'list' ? '' : 'Preview'}
                            </Button>
                            <Button size="sm" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                              <Edit className="w-4 h-4 mr-1" />
                              {viewMode === 'list' ? '' : 'Edit'}
                            </Button>
                            <Button size="sm" className="bg-green-600 hover:bg-green-700">
                              <CheckCircle className="w-4 h-4 mr-1" />
                              {viewMode === 'list' ? '' : 'Approve'}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="approved" className="space-y-4">
            <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-3'}>
              {getArticlesByTab('approved').map((article) => (
                <Card key={article.id} className={`bg-white/10 backdrop-blur-md border-white/20 hover:bg-white/15 transition-all ${viewMode === 'list' ? 'p-3' : ''}`}>
                  <CardContent className={viewMode === 'grid' ? 'p-6' : 'p-4'}>
                    <div className={`flex items-start gap-4 ${viewMode === 'list' ? 'items-center' : ''}`}>
                      <Checkbox 
                        checked={selectedArticles.has(article.id)}
                        onCheckedChange={(checked) => {
                          const newSelected = new Set(selectedArticles);
                          if (checked) {
                            newSelected.add(article.id);
                          } else {
                            newSelected.delete(article.id);
                          }
                          setSelectedArticles(newSelected);
                        }}
                        className="mt-1"
                      />
                      
                      <div className="flex-1">
                        <h3 className={`font-semibold text-white mb-2 ${viewMode === 'list' ? 'text-base' : 'text-lg'}`}>{article.title}</h3>
                        <div className={`flex items-center gap-4 text-sm text-blue-200 mb-3 ${viewMode === 'list' ? 'mb-2' : ''}`}>
                          <span className="flex items-center gap-1">
                            <Youtube className="w-4 h-4" />
                            {article.channel_name}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {new Date(article.created_at).toLocaleDateString()}
                          </span>
                          <Badge className="bg-green-500/20 text-green-400 border-green-500/50">
                            Approved
                          </Badge>
                        </div>
                        
                        {viewMode === 'grid' && (
                          <p className="text-white/80 mb-4 line-clamp-2">{article.excerpt}</p>
                        )}
                        
                        <div className={`flex items-center justify-between ${viewMode === 'list' ? 'mt-2' : ''}`}>
                          <div className="flex items-center gap-4">
                            {renderQualityStars(article.quality_score)}
                            <div className="text-sm text-blue-200">
                              SEO Score: <span className="text-white font-medium">{article.seo_score ? `${article.seo_score}%` : 'N/A'}</span>
                            </div>
                          </div>
                          
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                              <Eye className="w-4 h-4 mr-1" />
                              {viewMode === 'list' ? '' : 'Preview'}
                            </Button>
                            <Button size="sm" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                              <Zap className="w-4 h-4 mr-1" />
                              {viewMode === 'list' ? '' : 'Enhance'}
                            </Button>
                            <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                              <Upload className="w-4 h-4 mr-1" />
                              {viewMode === 'list' ? '' : 'Publish'}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="published" className="space-y-4">
            <div className="grid gap-4">
              {getArticlesByTab('published').map((article) => (
                <Card key={article.id} className="bg-white/10 backdrop-blur-md border-white/20">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-white mb-2">{article.title}</h3>
                        <div className="flex items-center gap-4 text-sm text-blue-200 mb-3">
                          <span className="flex items-center gap-1">
                            <Youtube className="w-4 h-4" />
                            {article.channel_name}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            Published: {article.published_at ? new Date(article.published_at).toLocaleDateString() : 'N/A'}
                          </span>
                          <Badge className="bg-green-500/20 text-green-400 border-green-500/50">
                            Published
                          </Badge>
                          {article.wordpress_post_id && (
                            <Badge variant="outline" className="border-blue-500/50 text-blue-400">
                              WP ID: {article.wordpress_post_id}
                            </Badge>
                          )}
                        </div>
                        
                        <p className="text-white/80 mb-4 line-clamp-2">{article.excerpt}</p>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            {renderQualityStars(article.quality_score)}
                            <div className="text-sm text-blue-200">
                              SEO Score: <span className="text-white font-medium">{article.seo_score ? `${article.seo_score}%` : 'N/A'}</span>
                            </div>
                          </div>
                          
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                              <BarChart3 className="w-4 h-4 mr-1" />
                              Analytics
                            </Button>
                            <Button size="sm" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                              <ExternalLink className="w-4 h-4 mr-1" />
                              View Post
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="bg-white/10 backdrop-blur-md border-white/20">
                <CardContent className="p-6 text-center">
                  <div className="text-3xl font-bold text-blue-400 mb-2">{pipelineStats.published}</div>
                  <div className="text-white/70">Total Published</div>
                </CardContent>
              </Card>
              <Card className="bg-white/10 backdrop-blur-md border-white/20">
                <CardContent className="p-6 text-center">
                  <div className="text-3xl font-bold text-green-400 mb-2">{pipelineStats.successRate}%</div>
                  <div className="text-white/70">Success Rate</div>
                </CardContent>
              </Card>
              <Card className="bg-white/10 backdrop-blur-md border-white/20">
                <CardContent className="p-6 text-center">
                  <div className="text-3xl font-bold text-yellow-400 mb-2">{pipelineStats.avgProcessingTime}</div>
                  <div className="text-white/70">Avg Processing Time</div>
                </CardContent>
              </Card>
              <Card className="bg-white/10 backdrop-blur-md border-white/20">
                <CardContent className="p-6 text-center">
                  <div className="text-3xl font-bold text-purple-400 mb-2">
                    {pipelineStats.published > 0 ? `${pipelineStats.successRate}%` : 'N/A'}
                  </div>
                  <div className="text-white/70">Success Rate</div>
                </CardContent>
              </Card>
            </div>
            
            <Card className="bg-white/10 backdrop-blur-md border-white/20">
              <CardHeader>
                <CardTitle className="text-white">Publishing Calendar</CardTitle>
                <CardDescription className="text-blue-200">Optimal publishing schedule based on audience analytics</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center text-white/70 py-12">
                  <Calendar className="w-16 h-16 mx-auto mb-4 text-blue-400" />
                  <p>Publishing calendar and analytics coming soon...</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default ContentStudio;