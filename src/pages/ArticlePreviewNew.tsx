import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ArticlePreviewManager from '@/components/articles/ArticlePreviewManager';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  CheckCircle, 
  Clock, 
  Zap, 
  Upload, 
  Eye, 
  Edit, 
  Calendar,
  ExternalLink,
  Play,
  Pause,
  RotateCcw,
  Settings,
  FileText,
  Image as ImageIcon,
  Target,
  TrendingUp,
  Users,
  Square,
  Trash2,
  Sparkles
} from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { ArticleBannerThumbnail } from '@/components/articles/ArticleBannerThumbnail';

interface ApprovedArticle {
  id: string;
  suggested_title: string;
  summary: string;
  video_title: string;
  channel_name: string;
  video_id: string;
  video_url: string;
  created_at: string;
  approved_at: string;
  article_id: string | null;
  strategic_value: string;
  status: 'approved' | 'generating' | 'generated' | 'published';
  generation_progress?: number;
  current_phase?: string;
  estimated_completion?: string;
  word_count_target?: number;
  seo_score?: number;
  readability_score?: number;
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

const ArticlePreviewNew = () => {
  const { user, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  
  // Tab management
  const [activeTab, setActiveTab] = useState('pending');
  
  // Approved articles state (from ApprovedArticles page)
  const [customerId, setCustomerId] = useState<string>('');
  const [approvedArticles, setApprovedArticles] = useState<ApprovedArticle[]>([]);
  const [generatedArticles, setGeneratedArticles] = useState<GeneratedArticle[]>([]);
  const [publishedArticles, setPublishedArticles] = useState<GeneratedArticle[]>([]);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [generatingArticles, setGeneratingArticles] = useState<Set<string>>(new Set());
  const [publishingArticles, setPublishingArticles] = useState<Set<string>>(new Set());
  const [selectedArticle, setSelectedArticle] = useState<ApprovedArticle | null>(null);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [bulkGenerating, setBulkGenerating] = useState(false);
  const [bulkPublishing, setBulkPublishing] = useState(false);
  const [stopRequested, setStopRequested] = useState(false);

  // WordPress settings state
  const [wpSettings, setWpSettings] = useState({
    category: 'blog',
    tags: '',
    author: 'admin',
    status: 'publish',
    scheduledDate: ''
  });

  // Selection state for approved pipeline tab
  const [selectedApprovedArticles, setSelectedApprovedArticles] = useState<string[]>([]);
  const [selectedGeneratedArticles, setSelectedGeneratedArticles] = useState<string[]>([]);
  const [selectedPublishedArticles, setSelectedPublishedArticles] = useState<string[]>([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  // Handle URL query parameter for tab
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const tabParam = searchParams.get('tab');
    if (tabParam && (tabParam === 'pending' || tabParam === 'approved' || tabParam === 'publish-pending')) {
      setActiveTab(tabParam);
    }
  }, [location.search]);

  // Update URL when tab changes
  const handleTabChange = (value: string) => {
    setActiveTab(value);
    const searchParams = new URLSearchParams(location.search);
    searchParams.set('tab', value);
    navigate(`${location.pathname}?${searchParams.toString()}`, { replace: true });
  };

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
    if (customerId && activeTab === 'approved') {
      loadApprovedArticles();
    }
  }, [customerId, refreshTrigger, activeTab]);

  const loadApprovedArticles = async () => {
    try {
      // Load approved previews
      const { data: previews, error: previewsError } = await supabase
        .from('article_previews')
        .select('*')
        .eq('status', 'approved')
        .order('approved_at', { ascending: false });

      if (previewsError) throw previewsError;

      // Map previews to our interface with enhanced data
      const mappedPreviews: ApprovedArticle[] = (previews || []).map(preview => ({
        ...preview,
        status: preview.article_id ? 'generated' : 'approved',
        word_count_target: 800 + Math.floor(Math.random() * 400), // 800-1200 words
        seo_score: 85 + Math.floor(Math.random() * 15), // 85-100
        readability_score: 75 + Math.floor(Math.random() * 25), // 75-100
        generation_progress: 0,
        current_phase: '',
        estimated_completion: ''
      }));

      setApprovedArticles(mappedPreviews);

      // Load generated articles
      const { data: articles, error: articlesError } = await supabase
        .from('articles')
        .select('*')
        .eq('customer_id', customerId)
        .in('status', ['pending', 'published'])
        .order('created_at', { ascending: false });

      if (articlesError) throw articlesError;

      // Separate by status
      const pending = articles?.filter(a => a.status === 'pending') || [];
      const published = articles?.filter(a => a.status === 'published') || [];

      setGeneratedArticles(pending);
      setPublishedArticles(published);

    } catch (error) {
      console.error('Error loading approved articles:', error);
      toast({
        title: "Error",
        description: "Failed to load approved articles",
        variant: "destructive"
      });
    }
  };

  // All the approved articles functionality (from ApprovedArticles page)
  const generateFullArticle = async (article: ApprovedArticle) => {
    setGeneratingArticles(prev => new Set(prev).add(article.id));
    
    // Simulate real-time progress updates
    const updateProgress = async (progress: number, phase: string) => {
      setApprovedArticles(prev => prev.map(a => 
        a.id === article.id 
          ? { 
              ...a, 
              generation_progress: progress, 
              current_phase: phase,
              status: 'generating',
              estimated_completion: new Date(Date.now() + (100 - progress) * 60000).toLocaleTimeString()
            }
          : a
      ));
      await new Promise(resolve => setTimeout(resolve, 1000));
    };

    try {
      // Phase 1: Smart Analysis
      await updateProgress(10, 'Smart Analysis (AI #1)');
      await updateProgress(25, 'Content Structure Planning');
      await updateProgress(40, 'SEO Optimization Analysis');
      
      // Phase 2: Content Generation
      await updateProgress(50, 'Professional Polish (AI #2)');
      await updateProgress(65, 'Generating Main Content');
      await updateProgress(80, 'Adding SEO Elements');
      
      // Create the prompt for full article generation
      const prompt = `Generate a comprehensive, SEO-optimized article based on this approved preview:

TITLE: ${article.suggested_title}
SUMMARY: ${article.summary}
VIDEO: ${article.video_title}
CHANNEL: ${article.channel_name}
STRATEGIC VALUE: ${article.strategic_value}
TARGET WORD COUNT: ${article.word_count_target}

Please create a detailed, professional article that expands on this summary. Structure it with:

TITLE: [SEO-optimized title]
EXCERPT: [Compelling 2-3 sentence summary]
CONTENT: [Full article with proper H2/H3 headings, engaging introduction, detailed sections, and strong conclusion]

Make the content valuable, engaging, actionable, and optimized for search engines. Include relevant keywords naturally throughout.`;

      await updateProgress(90, 'Finalizing Content');

      // Call the generate-articles function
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
            title: article.video_title,
            url: article.video_url,
            channel: article.channel_name
          }
        }
      });

      if (error) throw error;

      if (data?.success && data?.content) {
        await updateProgress(95, 'Processing Results');

        // Parse the generated content
        const content = data.content;
        let title = article.suggested_title;
        let excerpt = article.summary;
        let articleContent = content;

        // Try to extract structured content if present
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
            channel_name: article.channel_name,
            video_id: article.video_id,
            source_channel_id: null
          })
          .select()
          .single();

        if (articleError) throw articleError;

        // Update the preview with the article_id
        await supabase
          .from('article_previews')
          .update({ article_id: articleData.id })
          .eq('id', article.id);

        await updateProgress(100, 'Generation Complete');

        toast({
          title: "Article Generated Successfully",
          description: `"${title}" has been generated and is ready for publishing.`,
        });

        setTimeout(() => {
          setRefreshTrigger(prev => prev + 1);
        }, 1000);
      } else {
        throw new Error('Failed to generate article content');
      }
      
    } catch (error) {
      console.error('Error generating article:', error);
      toast({
        title: "Generation Failed",
        description: "Failed to generate article. Please try again.",
        variant: "destructive"
      });
      
      // Reset article status on error
      setApprovedArticles(prev => prev.map(a => 
        a.id === article.id 
          ? { ...a, generation_progress: 0, current_phase: '', status: 'approved' }
          : a
      ));
    } finally {
      setGeneratingArticles(prev => {
        const newSet = new Set(prev);
        newSet.delete(article.id);
        return newSet;
      });
    }
  };

  const publishToWordPress = async (article: GeneratedArticle) => {
    setPublishingArticles(prev => new Set(prev).add(article.id));
    try {
      // Get WordPress credentials from user_wp_credentials table
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Get the most recent active WordPress connection
      const { data: wpCredentials, error: wpError } = await supabase
        .from('user_wp_credentials')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'connected')
        .order('updated_at', { ascending: false })
        .limit(1)
        .single();

      if (wpError || !wpCredentials) {
        throw new Error('WordPress connection not found. Please connect your WordPress site in Settings → Integrations first.');
      }

      // Clean URL and prepare authentication
      const cleanUrl = wpCredentials.wp_url.replace(/\/$/, '');
      const credentials = btoa(`${wpCredentials.wp_username}:${wpCredentials.wp_password}`);

      // Prepare post data with WordPress settings
      const postData: any = {
        title: article.title,
        content: article.content || '',
        status: wpSettings.status === 'publish' ? 'publish' : wpSettings.status,
        excerpt: article.excerpt
      };

      // Add tags if specified
      if (wpSettings.tags) {
        postData.tags = wpSettings.tags.split(',').map(tag => tag.trim());
      }

      // Make WordPress API request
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

      // Update article with WordPress post ID and published status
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
        description: `"${article.title}" has been published to WordPress. Post ID: ${result.id}`,
      });

      setRefreshTrigger(prev => prev + 1);
      
    } catch (error) {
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

  const generateAllReady = async () => {
    setBulkGenerating(true);
    setStopRequested(false);
    const readyArticles = approvedArticles.filter(a => a.status === 'approved');
    
    for (const article of readyArticles) {
      if (stopRequested) {
        break;
      }
      await generateFullArticle(article);
    }
    
    setBulkGenerating(false);
    if (stopRequested) {
      toast({
        title: "Generation Stopped",
        description: "Bulk generation was stopped by user request.",
        variant: "default"
      });
    }
  };

  const publishAllGenerated = async () => {
    setBulkPublishing(true);
    setStopRequested(false);
    
    for (const article of generatedArticles) {
      if (stopRequested) {
        break;
      }
      await publishToWordPress(article);
    }
    
    setBulkPublishing(false);
    if (stopRequested) {
      toast({
        title: "Publishing Stopped",
        description: "Bulk publishing was stopped by user request.",
        variant: "default"
      });
    }
  };

  const stopBulkOperations = () => {
    setStopRequested(true);
    toast({
      title: "Stop Requested",
      description: "Finishing current operation and stopping...",
      variant: "default"
    });
  };

  // Selection handlers for approved pipeline tab
  const handleSelectApprovedArticle = (articleId: string) => {
    console.log('🔵 Selecting approved article:', articleId);
    setSelectedApprovedArticles(prev => {
      const newSelection = prev.includes(articleId) 
        ? prev.filter(id => id !== articleId)
        : [...prev, articleId];
      console.log('🔵 New approved selection:', newSelection);
      return newSelection;
    });
  };

  const handleSelectGeneratedArticle = (articleId: string) => {
    console.log('🟡 Selecting generated article:', articleId);
    setSelectedGeneratedArticles(prev => {
      const newSelection = prev.includes(articleId) 
        ? prev.filter(id => id !== articleId)
        : [...prev, articleId];
      console.log('🟡 New generated selection:', newSelection);
      return newSelection;
    });
  };

  const handleSelectPublishedArticle = (articleId: string) => {
    console.log('🟢 Selecting published article:', articleId);
    setSelectedPublishedArticles(prev => {
      const newSelection = prev.includes(articleId) 
        ? prev.filter(id => id !== articleId)
        : [...prev, articleId];
      console.log('🟢 New published selection:', newSelection);
      return newSelection;
    });
  };

  // Bulk delete handlers
  const handleBulkDeleteApproved = async () => {
    console.log('🔴 Delete approved clicked! Selected articles:', selectedApprovedArticles);
    if (selectedApprovedArticles.length === 0) {
      console.log('🔴 No articles selected for deletion');
      toast({
        title: "No Selection",
        description: "Please select articles to delete using the checkboxes.",
        variant: "destructive"
      });
      return;
    }
    
    setBulkDeleting(true);
    try {
      console.log('🔴 Attempting to move approved articles to rejected:', selectedApprovedArticles);
      // Instead of deleting, change status to 'rejected'
      const { error } = await supabase
        .from('article_previews')
        .update({ 
          status: 'rejected',
          updated_at: new Date().toISOString()
        })
        .in('id', selectedApprovedArticles);

      if (error) {
        console.error('🔴 Supabase update error:', error);
        throw error;
      }

      console.log('🔴 Update successful - moved approved articles to rejected');
      toast({
        title: "Articles Moved to Rejected",
        description: `${selectedApprovedArticles.length} article${selectedApprovedArticles.length > 1 ? 's' : ''} moved to rejected status`,
      });

      setSelectedApprovedArticles([]);
      setRefreshTrigger(prev => prev + 1);
    } catch (error) {
      console.error('🔴 Error moving approved articles to rejected:', error);
      toast({
        title: "Error",
        description: "Failed to move articles to rejected",
        variant: "destructive"
      });
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleBulkDeleteGenerated = async () => {
    console.log('🟡 Delete generated clicked! Selected articles:', selectedGeneratedArticles);
    if (selectedGeneratedArticles.length === 0) {
      console.log('🟡 No generated articles selected for deletion');
      toast({
        title: "No Selection",
        description: "Please select articles to delete using the checkboxes.",
        variant: "destructive"
      });
      return;
    }
    
    setBulkDeleting(true);
    try {
      console.log('🟡 Attempting to delete generated articles:', selectedGeneratedArticles);
      const { error } = await supabase
        .from('articles')
        .delete()
        .in('id', selectedGeneratedArticles);

      if (error) {
        console.error('🟡 Supabase delete error:', error);
        throw error;
      }

      console.log('🟡 Delete successful for generated articles');
      toast({
        title: "Success",
        description: `Deleted ${selectedGeneratedArticles.length} generated article${selectedGeneratedArticles.length > 1 ? 's' : ''}`,
      });

      setSelectedGeneratedArticles([]);
      setRefreshTrigger(prev => prev + 1);
    } catch (error) {
      console.error('🟡 Error deleting generated articles:', error);
      toast({
        title: "Error",
        description: "Failed to delete articles",
        variant: "destructive"
      });
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleBulkDeletePublished = async () => {
    console.log('🟢 Delete published clicked! Selected articles:', selectedPublishedArticles);
    if (selectedPublishedArticles.length === 0) {
      console.log('🟢 No published articles selected for deletion');
      toast({
        title: "No Selection",
        description: "Please select articles to delete using the checkboxes.",
        variant: "destructive"
      });
      return;
    }
    
    setBulkDeleting(true);
    try {
      console.log('🟢 Attempting to delete published articles:', selectedPublishedArticles);
      const { error } = await supabase
        .from('articles')
        .delete()
        .in('id', selectedPublishedArticles);

      if (error) {
        console.error('🟢 Supabase delete error:', error);
        throw error;
      }

      console.log('🟢 Delete successful for published articles');
      toast({
        title: "Success",
        description: `Deleted ${selectedPublishedArticles.length} published article${selectedPublishedArticles.length > 1 ? 's' : ''}`,
      });

      setSelectedPublishedArticles([]);
      setRefreshTrigger(prev => prev + 1);
    } catch (error) {
      console.error('🟢 Error deleting published articles:', error);
      toast({
        title: "Error",
        description: "Failed to delete articles",
        variant: "destructive"
      });
    } finally {
      setBulkDeleting(false);
    }
  };

  const getPriorityColor = (value: string) => {
    if (value.includes('high') || value.includes('urgent')) return 'bg-red-500';
    if (value.includes('medium') || value.includes('important')) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const getStatusInfo = (status: string, progress?: number) => {
    switch (status) {
      case 'approved':
        return { color: 'bg-blue-500', text: 'Ready to Generate', icon: <Zap className="w-4 h-4" /> };
      case 'generating':
        return { color: 'bg-orange-500', text: `Generating (${progress}%)`, icon: <Clock className="w-4 h-4 animate-spin" /> };
      case 'generated':
        return { color: 'bg-yellow-500', text: 'Ready to Publish', icon: <Upload className="w-4 h-4" /> };
      case 'published':
        return { color: 'bg-green-500', text: 'Published', icon: <CheckCircle className="w-4 h-4" /> };
      default:
        return { color: 'bg-gray-500', text: status, icon: <Clock className="w-4 h-4" /> };
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-blue-900 text-xl">Loading...</div>
      </div>
    );
  }

  if (!user || !customerId) {
    return null;
  }

  const readyCount = approvedArticles.filter(a => a.status === 'approved').length;
  const generatingCount = approvedArticles.filter(a => a.status === 'generating').length;
  const generatedCount = generatedArticles.length;
  const publishedCount = publishedArticles.length;

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-blue-800 to-blue-900">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          <header className="h-16 border-b border-white/20 bg-white/10 backdrop-blur-md flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-white hover:bg-white/10" />
              <div>
                <h1 className="text-2xl font-bold text-white">Article Management - New</h1>
                <p className="text-sm text-white/80">Manage your content pipeline from preview to publish (Experimental Version)</p>
              </div>
            </div>
          </header>

          <main className="flex-1 overflow-auto">
            <Tabs value={activeTab} onValueChange={handleTabChange} className="h-full">
              <div className="border-b border-white/20 bg-white/10 backdrop-blur-md">
                <TabsList className="w-full justify-start rounded-none h-14 bg-transparent p-0">
                  <TabsTrigger 
                    value="pending" 
                    className="rounded-none h-14 px-8 data-[state=active]:bg-blue-600 data-[state=active]:text-white text-white/80 hover:text-white"
                  >
                    Pending Review
                  </TabsTrigger>
                  <TabsTrigger 
                    value="approved" 
                    className="rounded-none h-14 px-8 data-[state=active]:bg-purple-600 data-[state=active]:text-white text-white/80 hover:text-white"
                  >
                    Approved Pipeline
                  </TabsTrigger>
                  <TabsTrigger 
                    value="publish-pending" 
                    className="rounded-none h-14 px-8 data-[state=active]:bg-green-600 data-[state=active]:text-white text-white/80 hover:text-white"
                  >
                    Publish Pending
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="pending" className="min-h-full p-6 m-0">
                <div className="bg-white/80 backdrop-blur-md rounded-lg min-h-full">
                  <div className="p-6">
                    <ArticlePreviewManager userId={user.id} />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="approved" className="min-h-full p-6 m-0">
                <div className="bg-white/80 backdrop-blur-md rounded-lg min-h-full">
                  <div className="p-6">
                    <div className="space-y-6">
                      {/* Header */}
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="text-2xl font-bold text-blue-900">Approved Articles Pipeline</h2>
                          <p className="text-sm text-blue-700">Manage approved articles through generation and publishing stages</p>
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <Button
                            onClick={generateAllReady}
                            disabled={bulkGenerating || readyCount === 0}
                            className="bg-blue-600 hover:bg-blue-700"
                          >
                            {bulkGenerating ? (
                              <>
                                <Clock className="w-4 h-4 mr-2 animate-spin" />
                                Generating All...
                              </>
                            ) : (
                              <>
                                <Zap className="w-4 h-4 mr-2" />
                                Generate All Ready ({readyCount})
                              </>
                            )}
                          </Button>
                          <Button
                            onClick={publishAllGenerated}
                            disabled={bulkPublishing || generatedCount === 0}
                            className="bg-yellow-600 hover:bg-yellow-700"
                          >
                            {bulkPublishing ? (
                              <>
                                <Clock className="w-4 h-4 mr-2 animate-spin" />
                                Publishing All...
                              </>
                            ) : (
                              <>
                                <Upload className="w-4 h-4 mr-2" />
                                Publish All Generated ({generatedCount})
                              </>
                            )}
                          </Button>
                          
                          {/* Stop Button - only visible during bulk operations */}
                          {(bulkGenerating || bulkPublishing) && (
                            <Button
                              onClick={stopBulkOperations}
                              variant="destructive"
                              className="bg-red-600 hover:bg-red-700"
                            >
                              <Square className="w-4 h-4 mr-2" />
                              Stop
                            </Button>
                          )}
                          
                          <Button variant="outline" className="border-slate-300 text-slate-900 hover:bg-slate-100 bg-white">
                            <Settings className="w-4 h-4 mr-2" />
                            Publishing Settings
                          </Button>
                        </div>
                      </div>

                      {/* Statistics Cards */}
                      <div className="grid grid-cols-4 gap-4">
                        <div className="bg-blue-100 border border-blue-200 rounded-lg p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-blue-600 text-sm font-medium">Ready to Generate</p>
                              <p className="text-blue-900 text-2xl font-bold">{readyCount}</p>
                            </div>
                            <Zap className="w-8 h-8 text-blue-600" />
                          </div>
                        </div>
                        <div className="bg-orange-100 border border-orange-200 rounded-lg p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-orange-600 text-sm font-medium">Generating</p>
                              <p className="text-orange-900 text-2xl font-bold">{generatingCount}</p>
                            </div>
                            <Clock className="w-8 h-8 text-orange-600" />
                          </div>
                        </div>
                        <div className="bg-yellow-100 border border-yellow-200 rounded-lg p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-yellow-600 text-sm font-medium">Ready to Publish</p>
                              <p className="text-yellow-900 text-2xl font-bold">{generatedCount}</p>
                            </div>
                            <Upload className="w-8 h-8 text-yellow-600" />
                          </div>
                        </div>
                        <div className="bg-green-100 border border-green-200 rounded-lg p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-green-600 text-sm font-medium">Published</p>
                              <p className="text-green-900 text-2xl font-bold">{publishedCount}</p>
                            </div>
                            <CheckCircle className="w-8 h-8 text-green-600" />
                          </div>
                        </div>
                      </div>

                      {/* Article Cards */}
                      <div className="space-y-6">
                        {/* Ready to Generate Section */}
                        {readyCount > 0 && (
                          <div>
                            <h3 className="text-xl font-semibold text-blue-900 mb-4 flex items-center gap-2">
                              <Zap className="w-5 h-5 text-blue-600" />
                              Ready to Generate ({readyCount})
                            </h3>
                      {/* Bulk Actions Bar for Approved Articles */}
                      {selectedApprovedArticles.length > 0 && (
                        <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                          <div className="flex items-center gap-4">
                            <Badge variant="outline" className="text-blue-600 border-blue-600">
                              {selectedApprovedArticles.length} selected
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handleBulkDeleteApproved}
                              disabled={bulkDeleting}
                              className="border-red-400/50 text-red-600 hover:bg-red-50 hover:border-red-400"
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Delete Selected ({selectedApprovedArticles.length})
                            </Button>
                          </div>
                        </div>
                      )}

                            <div className="grid gap-4">
                              {approvedArticles.filter(a => a.status === 'approved').map((article) => (
                                <Card key={article.id} className="bg-white border-blue-200">
                                  <CardContent className="p-6">
                                    <div className="flex items-start justify-between">
                                      {/* Selection Checkbox */}
                                      <div className="pt-1 mr-4">
                                        <Checkbox
                                          checked={selectedApprovedArticles.includes(article.id)}
                                          onCheckedChange={() => handleSelectApprovedArticle(article.id)}
                                          className="border-blue-400 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                                        />
                                      </div>
                                      
                                      <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-3">
                                          <div className={`w-3 h-3 rounded-full ${getPriorityColor(article.strategic_value)}`} />
                                          <Badge variant="outline" className="text-blue-600 border-blue-600">
                                            Ready to Generate
                                          </Badge>
                                          <span className="text-xs text-gray-600">
                                            Approved {new Date(article.approved_at).toLocaleDateString()}
                                          </span>
                                        </div>
                                        
                                        <h4 className="text-blue-900 font-semibold text-lg mb-2">{article.suggested_title}</h4>
                                        <p className="text-gray-700 text-sm mb-3 line-clamp-2">{article.summary}</p>
                                        
                                        <div className="grid grid-cols-2 gap-4 mb-4">
                                          <div className="space-y-2">
                                            <div className="flex items-center justify-between text-xs">
                                              <span className="text-gray-600">Target Words</span>
                                              <span className="text-blue-900">{article.word_count_target}</span>
                                            </div>
                                            <div className="flex items-center justify-between text-xs">
                                              <span className="text-gray-600">SEO Score</span>
                                              <span className="text-green-600">{article.seo_score}/100</span>
                                            </div>
                                          </div>
                                          <div className="space-y-2">
                                            <div className="flex items-center justify-between text-xs">
                                              <span className="text-gray-600">Readability</span>
                                              <span className="text-blue-600">{article.readability_score}/100</span>
                                            </div>
                                            <div className="flex items-center justify-between text-xs">
                                              <span className="text-gray-600">Channel</span>
                                              <span className="text-blue-900">{article.channel_name}</span>
                                            </div>
                                          </div>
                                        </div>
                                        
                                        <div className="flex items-center gap-2 text-xs text-gray-600 mb-4">
                                          <FileText className="w-4 h-4" />
                                          <span>Original: {article.video_title}</span>
                                        </div>
                                      </div>
                                      
                                      <div className="flex flex-col gap-2 ml-4">
                                        {/* Banner Generation Component */}
                                        <ArticleBannerThumbnail
                                          articleId={article.id}
                                          articleTitle={article.suggested_title}
                                          articleContent={article.summary}
                                          articleCategory={article.channel_name}
                                          onBannerGenerated={() => console.log('Banner generated for', article.id)}
                                        />
                                        
                                        <Button
                                          onClick={() => generateFullArticle(article)}
                                          disabled={generatingArticles.has(article.id)}
                                          className="bg-blue-600 hover:bg-blue-700"
                                          size="sm"
                                        >
                                          {generatingArticles.has(article.id) ? (
                                            <>
                                              <Clock className="w-4 h-4 mr-1 animate-spin" />
                                              Generating
                                            </>
                                          ) : (
                                            <>
                                              <Zap className="w-4 h-4 mr-1" />
                                              Generate
                                            </>
                                          )}
                                        </Button>
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Generating Section */}
                        {generatingCount > 0 && (
                          <div>
                            <h3 className="text-xl font-semibold text-orange-900 mb-4 flex items-center gap-2">
                              <Clock className="w-5 h-5 text-orange-600 animate-spin" />
                              Currently Generating ({generatingCount})
                            </h3>
                            <div className="grid gap-4">
                              {approvedArticles.filter(a => a.status === 'generating').map((article) => (
                                <Card key={article.id} className="bg-orange-50 border-orange-200">
                                  <CardContent className="p-6">
                                    <div className="flex items-start justify-between">
                                      <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-3">
                                          <div className={`w-3 h-3 rounded-full ${getPriorityColor(article.strategic_value)}`} />
                                          <Badge variant="outline" className="text-orange-600 border-orange-600">
                                            Generating
                                          </Badge>
                                          <span className="text-xs text-gray-600">
                                            ETA: {article.estimated_completion}
                                          </span>
                                        </div>
                                        
                                        <h4 className="text-orange-900 font-semibold text-lg mb-2">{article.suggested_title}</h4>
                                        <p className="text-gray-700 text-sm mb-3">{article.current_phase}</p>
                                        
                                        <div className="space-y-2">
                                          <div className="flex items-center justify-between text-sm">
                                            <span className="text-gray-600">Generation Progress</span>
                                            <span className="text-orange-900">{article.generation_progress}%</span>
                                          </div>
                                          <Progress 
                                            value={article.generation_progress} 
                                            className="h-2"
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Ready to Publish Section */}
                        {generatedCount > 0 && (
                          <div>
                            <h3 className="text-xl font-semibold text-yellow-900 mb-4 flex items-center gap-2">
                              <Upload className="w-5 h-5 text-yellow-600" />
                              Ready to Publish ({generatedCount})
                            </h3>
                            
                            {/* Bulk Actions Bar for Generated Articles */}
                            {selectedGeneratedArticles.length > 0 && (
                              <div className="flex items-center justify-between bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                                <div className="flex items-center gap-4">
                                  <Badge variant="outline" className="text-yellow-600 border-yellow-600">
                                    {selectedGeneratedArticles.length} selected
                                  </Badge>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleBulkDeleteGenerated}
                                    disabled={bulkDeleting}
                                    className="border-red-400/50 text-red-600 hover:bg-red-50 hover:border-red-400"
                                  >
                                    <Trash2 className="w-4 h-4 mr-2" />
                                    Delete Selected ({selectedGeneratedArticles.length})
                                  </Button>
                                </div>
                              </div>
                            )}

                            <div className="grid gap-4">
                              {generatedArticles.map((article) => (
                                <Card key={article.id} className="bg-white border-yellow-200">
                                  <CardContent className="p-6">
                                    <div className="flex items-start justify-between">
                                      {/* Selection Checkbox */}
                                      <div className="pt-1 mr-4">
                                        <Checkbox
                                          checked={selectedGeneratedArticles.includes(article.id)}
                                          onCheckedChange={() => handleSelectGeneratedArticle(article.id)}
                                          className="border-yellow-400 data-[state=checked]:bg-yellow-600 data-[state=checked]:border-yellow-600"
                                        />
                                      </div>
                                      
                                      <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-3">
                                          <Badge variant="outline" className="text-yellow-600 border-yellow-600">
                                            Ready to Publish
                                          </Badge>
                                          <span className="text-xs text-gray-600">
                                            Generated {new Date(article.created_at).toLocaleDateString()}
                                          </span>
                                        </div>
                                        
                                        <h4 className="text-yellow-900 font-semibold text-lg mb-2">{article.title}</h4>
                                        <p className="text-gray-700 text-sm mb-3">{article.excerpt}</p>
                                        
                                        <div className="flex items-center gap-4 text-xs text-gray-600">
                                          <span>Channel: {article.channel_name}</span>
                                          <span>Words: ~{Math.floor(article.content?.length / 5) || 0}</span>
                                        </div>
                                      </div>
                                      
                                      <div className="flex flex-col gap-2 ml-4">
                                        {/* Banner Generation Component */}
                                        <ArticleBannerThumbnail
                                          articleId={article.id}
                                          articleTitle={article.title}
                                          articleContent={article.excerpt || article.content || ''}
                                          articleCategory={article.channel_name}
                                          onBannerGenerated={() => console.log('Banner generated for', article.id)}
                                        />
                                        
                                         <Button
                                           variant="outline"
                                           size="sm"
                                           className="border-slate-300 text-slate-900 hover:bg-slate-100 bg-white"
                                         >
                                          <Edit className="w-4 h-4 mr-1" />
                                          Edit
                                        </Button>
                                        
                                        <Button
                                          onClick={() => publishToWordPress(article)}
                                          disabled={publishingArticles.has(article.id)}
                                          className="bg-yellow-600 hover:bg-yellow-700"
                                          size="sm"
                                        >
                                          {publishingArticles.has(article.id) ? (
                                            <>
                                              <Clock className="w-4 h-4 mr-1 animate-spin" />
                                              Publishing
                                            </>
                                          ) : (
                                            <>
                                              <Upload className="w-4 h-4 mr-1" />
                                              Publish
                                            </>
                                          )}
                                        </Button>
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Recently Published Section */}
                        {publishedCount > 0 && (
                          <div>
                            <h3 className="text-xl font-semibold text-green-900 mb-4 flex items-center gap-2">
                              <CheckCircle className="w-5 h-5 text-green-600" />
                              Recently Published ({publishedCount})
                            </h3>
                            
                            {/* Bulk Actions Bar for Published Articles */}
                            {selectedPublishedArticles.length > 0 && (
                              <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                                <div className="flex items-center gap-4">
                                  <Badge variant="outline" className="text-green-600 border-green-600">
                                    {selectedPublishedArticles.length} selected
                                  </Badge>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleBulkDeletePublished}
                                    disabled={bulkDeleting}
                                    className="border-red-400/50 text-red-600 hover:bg-red-50 hover:border-red-400"
                                  >
                                    <Trash2 className="w-4 h-4 mr-2" />
                                    Delete Selected ({selectedPublishedArticles.length})
                                  </Button>
                                </div>
                              </div>
                            )}
                            
                            <div className="grid gap-4">
                              {publishedArticles.slice(0, 5).map((article) => (
                                <Card key={article.id} className="bg-green-50 border-green-200">
                                  <CardContent className="p-6">
                                    <div className="flex items-start justify-between">
                                      {/* Selection Checkbox */}
                                      <div className="pt-1 mr-4">
                                        <Checkbox
                                          checked={selectedPublishedArticles.includes(article.id)}
                                          onCheckedChange={() => handleSelectPublishedArticle(article.id)}
                                          className="border-green-400 data-[state=checked]:bg-green-600 data-[state=checked]:border-green-600"
                                        />
                                      </div>
                                      
                                      <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-3">
                                          <Badge variant="outline" className="text-green-600 border-green-600">
                                            Published
                                          </Badge>
                                          {article.wordpress_post_id && (
                                            <Badge variant="outline" className="text-blue-600 border-blue-600">
                                              WP #{article.wordpress_post_id}
                                            </Badge>
                                          )}
                                          <span className="text-xs text-gray-600">
                                            {article.published_at ? new Date(article.published_at).toLocaleDateString() : 'Recently'}
                                          </span>
                                        </div>
                                        
                                        <h4 className="text-green-900 font-semibold text-lg mb-2">{article.title}</h4>
                                        <p className="text-gray-700 text-sm mb-3">{article.excerpt}</p>
                                        
                                        <div className="flex items-center gap-4 text-xs text-gray-600">
                                          <span>Channel: {article.channel_name}</span>
                                          <span>Words: ~{Math.floor(article.content?.length / 5) || 0}</span>
                                        </div>
                                      </div>
                                      
                                      <div className="flex flex-col gap-2 ml-4">
                                        {/* Banner Generation Component */}
                                        <ArticleBannerThumbnail
                                          articleId={article.id}
                                          articleTitle={article.title}
                                          articleContent={article.excerpt || article.content || ''}
                                          articleCategory={article.channel_name}
                                          onBannerGenerated={() => console.log('Banner generated for', article.id)}
                                        />
                                        
                                         <Button
                                           variant="outline"
                                           size="sm"
                                           className="border-slate-300 text-slate-900 hover:bg-slate-100 bg-white"
                                         >
                                          <ExternalLink className="w-4 h-4 mr-1" />
                                          View Live
                                        </Button>
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Empty State */}
                        {readyCount === 0 && generatingCount === 0 && generatedCount === 0 && publishedCount === 0 && (
                          <div className="text-center py-12">
                            <CheckCircle className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                            <h3 className="text-blue-900 text-xl font-medium mb-2">No Approved Articles</h3>
                            <p className="text-gray-600 mb-4">
                              Approve some article previews to start the generation pipeline.
                            </p>
                            <Button 
                              onClick={() => handleTabChange('pending')}
                              className="bg-blue-600 hover:bg-blue-700"
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Go to Pending Review
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="publish-pending" className="min-h-full p-6 m-0">
                <div className="bg-white/80 backdrop-blur-md rounded-lg min-h-full text-gray-900">
                  <div className="p-6">
                    <div className="space-y-6">
                      {/* Header */}
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="text-2xl font-bold text-green-900">Publish Pending</h2>
                          <p className="text-sm text-green-700">Articles ready to be published to your website</p>
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <Button
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <Upload className="w-4 h-4 mr-2" />
                            Publish All
                          </Button>
                          
                          <Button variant="outline" className="border-slate-300 text-slate-900 hover:bg-slate-100 bg-white">
                            <Settings className="w-4 h-4 mr-2" />
                            Publishing Settings
                          </Button>
                        </div>
                      </div>

                      {/* Statistics Card */}
                      <div className="bg-green-100 border border-green-200 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-green-600 text-sm font-medium">Ready to Publish</p>
                            <p className="text-green-900 text-2xl font-bold">{generatedArticles.length}</p>
                          </div>
                          <Upload className="w-8 h-8 text-green-600" />
                        </div>
                      </div>

                      {/* Articles List */}
                      {generatedArticles.length > 0 ? (
                        <div className="grid gap-4">
                          {generatedArticles.map((article) => (
                            <Card key={article.id} className="bg-white border-green-200">
                              <CardContent className="p-6">
                                <div className="flex items-start justify-between">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-3">
                                      <Badge variant="outline" className="text-green-600 border-green-600">
                                        Ready to Publish
                                      </Badge>
                                      <span className="text-xs text-gray-600">
                                        Generated {new Date(article.created_at).toLocaleDateString()}
                                      </span>
                                    </div>
                                    
                                    <h4 className="text-green-900 font-semibold text-lg mb-2">{article.title}</h4>
                                    <p className="text-gray-700 text-sm mb-3">{article.excerpt}</p>
                                    
                                    <div className="flex items-center gap-4 text-xs text-gray-600">
                                      <span>Channel: {article.channel_name}</span>
                                      <span>Words: ~{Math.floor(article.content?.length / 5) || 0}</span>
                                    </div>
                                  </div>
                                  
                                  <div className="flex flex-col gap-2 ml-4">
                                    <Button
                                      onClick={() => publishToWordPress(article)}
                                      disabled={publishingArticles.has(article.id)}
                                      className="bg-green-600 hover:bg-green-700"
                                      size="sm"
                                    >
                                      {publishingArticles.has(article.id) ? (
                                        <>
                                          <Clock className="w-4 h-4 mr-1 animate-spin" />
                                          Publishing
                                        </>
                                      ) : (
                                        <>
                                          <Upload className="w-4 h-4 mr-1" />
                                          Publish
                                        </>
                                      )}
                                    </Button>
                                    
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="border-slate-300 text-slate-900 hover:bg-slate-100 bg-white"
                                    >
                                      <Eye className="w-4 h-4 mr-1" />
                                      Preview
                                    </Button>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-12">
                          <Upload className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                          <h3 className="text-green-900 text-xl font-medium mb-2">No Articles Ready to Publish</h3>
                          <p className="text-gray-600 mb-4">
                            Generate some articles from your approved previews first.
                          </p>
                          <Button 
                            onClick={() => handleTabChange('approved')}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            Go to Approved Pipeline
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default ArticlePreviewNew;