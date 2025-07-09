import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ArticlePreviewManager from '@/components/articles/ArticlePreviewManager';
import ArticleBannerPreview from '@/components/articles/ArticleBannerPreview';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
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
  Search,
  Filter,
  ChevronDown,
  Trash2,
  Tag,
  Activity,
  Star,
  MoreVertical,
  User,
  Bell,
  X,
  List,
  Grid3X3
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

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

const ArticlePreview = () => {
  const { user, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  
  // Tab management
  const [activeTab, setActiveTab] = useState('processing-queue');
  
  // All stages state management
  const [customerId, setCustomerId] = useState<string>('');
  const [processingQueueArticles, setProcessingQueueArticles] = useState<any[]>([]);
  const [pendingReviewArticles, setPendingReviewArticles] = useState<any[]>([]);
  const [approvedArticles, setApprovedArticles] = useState<ApprovedArticle[]>([]);
  const [awaitingFinalApprovalArticles, setAwaitingFinalApprovalArticles] = useState<GeneratedArticle[]>([]);
  const [publishingQueueArticles, setPublishingQueueArticles] = useState<GeneratedArticle[]>([]);
  const [recentlyPublishedArticles, setRecentlyPublishedArticles] = useState<GeneratedArticle[]>([]);
  const [rejectedArticles, setRejectedArticles] = useState<any[]>([]);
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
  const [selectedArticles, setSelectedArticles] = useState<Set<string>>(new Set());
  const [selectedPublishPendingArticles, setSelectedPublishPendingArticles] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [channelFilter, setChannelFilter] = useState('all');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [publishPendingViewMode, setPublishPendingViewMode] = useState<'list' | 'grid'>('list');

  // WordPress settings state
  const [wpSettings, setWpSettings] = useState({
    category: 'blog',
    tags: '',
    author: 'admin',
    status: 'publish',
    scheduledDate: ''
  });

  // Handle URL query parameter for tab
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const tabParam = searchParams.get('tab');
    const validTabs = ['processing-queue', 'pending', 'approved', 'awaiting-final-approval', 'publishing-queue', 'recently-published', 'rejected'];
    if (tabParam && validTabs.includes(tabParam)) {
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
    if (customerId) {
      loadAllStagesData();
    }
  }, [customerId, refreshTrigger]);

  const loadAllStagesData = async () => {
    try {
      // Load all article previews
      const { data: previews, error: previewsError } = await supabase
        .from('article_previews')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (previewsError) throw previewsError;

      // Separate previews by status
      const pending = previews?.filter(p => p.status === 'pending') || [];
      const approved = previews?.filter(p => p.status === 'approved') || [];
      const rejected = previews?.filter(p => p.status === 'rejected') || [];

      // Load content queue (processing queue)
      const { data: contentQueue, error: queueError } = await supabase
        .from('content_queue')
        .select('*')
        .eq('client_id', customerId)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (queueError) throw queueError;

      // Load all articles
      const { data: articles, error: articlesError } = await supabase
        .from('articles')
        .select('*')
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false });

      if (articlesError) throw articlesError;

      // Separate articles by workflow stage
      const awaitingFinalApproval = articles?.filter(a => a.workflow_stage === 'awaiting_final_approval') || [];
      const publishingQueue = articles?.filter(a => a.workflow_stage === 'queued_for_publishing') || [];
      const recentlyPublished = articles?.filter(a => a.status === 'published').slice(0, 20) || []; // Latest 20 published
      const generatedPending = articles?.filter(a => a.status === 'pending' && a.workflow_stage !== 'awaiting_final_approval') || [];

      // Map approved previews to interface
      const mappedApproved: ApprovedArticle[] = approved.map(preview => ({
        ...preview,
        status: preview.article_id ? 'generated' : 'approved',
        word_count_target: 800 + Math.floor(Math.random() * 400),
        seo_score: 85 + Math.floor(Math.random() * 15),
        readability_score: 75 + Math.floor(Math.random() * 25),
        generation_progress: 0,
        current_phase: '',
        estimated_completion: ''
      }));

      // Update all state
      setProcessingQueueArticles(contentQueue || []);
      setPendingReviewArticles(pending);
      setApprovedArticles(mappedApproved);
      setAwaitingFinalApprovalArticles(awaitingFinalApproval);
      setPublishingQueueArticles(publishingQueue);
      setRecentlyPublishedArticles(recentlyPublished);
      setRejectedArticles(rejected);
      setGeneratedArticles(generatedPending);
      setPublishedArticles(recentlyPublished);

    } catch (error) {
      console.error('Error loading stages data:', error);
      toast({
        title: "Error",
        description: "Failed to load pipeline data",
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

  // Bulk actions for publish-pending tab
  const handleSelectAllPublishPending = () => {
    if (selectedPublishPendingArticles.size === generatedArticles.length) {
      // Deselect all
      setSelectedPublishPendingArticles(new Set());
    } else {
      // Select all
      setSelectedPublishPendingArticles(new Set(generatedArticles.map(article => article.id)));
    }
  };

  const handleBulkDeletePublishPending = async () => {
    if (selectedPublishPendingArticles.size === 0) {
      toast({
        title: "No Selection",
        description: "Please select articles to delete.",
        variant: "destructive"
      });
      return;
    }

    try {
      const selectedIds = Array.from(selectedPublishPendingArticles);
      
      // Batch delete in chunks to avoid URL length limits
      const BATCH_SIZE = 50; // Process in batches of 50
      let deletedCount = 0;
      
      toast({
        title: "Deleting Articles",
        description: `Processing ${selectedIds.length} articles in batches...`,
      });
      
      for (let i = 0; i < selectedIds.length; i += BATCH_SIZE) {
        const batch = selectedIds.slice(i, i + BATCH_SIZE);
        
        // Delete from all related tables first to avoid foreign key constraints
        // 1. Delete processing_events
        await supabase
          .from('processing_events')
          .delete()
          .in('article_id', batch);
        
        // 2. Delete article_banners
        await supabase
          .from('article_banners')
          .delete()
          .in('article_id', batch);
        
        // 3. Finally delete the articles
        const { error } = await supabase
          .from('articles')
          .delete()
          .in('id', batch);

        if (error) {
          console.error('Delete error:', error);
          throw error;
        }
        
        deletedCount += batch.length;
        
        // Show progress for large batches
        if (selectedIds.length > 100) {
          toast({
            title: "Deleting Progress",
            description: `Deleted ${deletedCount}/${selectedIds.length} articles...`,
          });
        }
      }

      toast({
        title: "Success",
        description: `Successfully deleted ${deletedCount} article${deletedCount > 1 ? 's' : ''}.`,
      });

      // Clear selection and refresh data
      setSelectedPublishPendingArticles(new Set());
      setRefreshTrigger(prev => prev + 1);
      
    } catch (error) {
      console.error('Error deleting articles:', error);
      toast({
        title: "Error",
        description: `Failed to delete articles: ${error.message || 'Please try again.'}`,
        variant: "destructive"
      });
    }
  };

  const handleBulkDeleteApproved = async () => {
    if (selectedArticles.size === 0) {
      toast({
        title: "No Selection",
        description: "Please select articles to delete.",
        variant: "destructive"
      });
      return;
    }

    try {
      const selectedIds = Array.from(selectedArticles);
      const batchSize = 50; // Process in batches of 50
      
      toast({
        title: "Deleting Articles",
        description: `Processing ${selectedIds.length} articles in batches...`,
      });

      // Process in batches to avoid timeouts
      for (let i = 0; i < selectedIds.length; i += batchSize) {
        const batch = selectedIds.slice(i, i + batchSize);
        
        // Delete from all related tables first to avoid foreign key constraints
        // 1. Delete processing_events
        await supabase
          .from('processing_events')
          .delete()
          .in('article_id', batch);
        
        // 2. Delete article_banners
        await supabase
          .from('article_banners')
          .delete()
          .in('article_id', batch);
        
        // 3. Delete from article_previews table for approved articles
        await supabase
          .from('article_previews')
          .delete()
          .in('id', batch);

        // 4. Delete from articles table if any exist
        await supabase
          .from('articles')
          .delete()
          .in('id', batch);
        
        // Show progress for large batches
        if (selectedIds.length > 100) {
          const progress = Math.min(i + batchSize, selectedIds.length);
          toast({
            title: "Deleting Progress",
            description: `Deleted ${progress}/${selectedIds.length} articles...`,
          });
        }
      }

      toast({
        title: "Success",
        description: `Successfully deleted ${selectedIds.length} article${selectedIds.length > 1 ? 's' : ''}`,
      });

      // Clear selection and refresh data
      setSelectedArticles(new Set());
      setRefreshTrigger(prev => prev + 1);
      
    } catch (error) {
      console.error('Error deleting articles:', error);
      toast({
        title: "Error",
        description: "Failed to delete selected articles. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleDeleteSingleArticle = async (articleId: string) => {
    try {
      // Delete from all related tables first to avoid foreign key constraints
      // 1. Delete processing_events
      await supabase
        .from('processing_events')
        .delete()
        .eq('article_id', articleId);
      
      // 2. Delete article_banners
      await supabase
        .from('article_banners')
        .delete()
        .eq('article_id', articleId);
      
      // 3. Finally delete the article
      const { error } = await supabase
        .from('articles')
        .delete()
        .eq('id', articleId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Article deleted successfully",
      });

      // Refresh data
      setRefreshTrigger(prev => prev + 1);
      
    } catch (error) {
      console.error('Error deleting article:', error);
      toast({
        title: "Error",
        description: "Failed to delete article. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleBulkPublishSelected = async () => {
    if (selectedPublishPendingArticles.size === 0) {
      toast({
        title: "No Selection",
        description: "Please select articles to publish.",
        variant: "destructive"
      });
      return;
    }

    setBulkPublishing(true);
    const selectedArticlesToPublish = generatedArticles.filter(article => 
      selectedPublishPendingArticles.has(article.id)
    );
    
    for (const article of selectedArticlesToPublish) {
      if (stopRequested) {
        break;
      }
      await publishToWordPress(article);
    }
    
    setBulkPublishing(false);
    setSelectedPublishPendingArticles(new Set());
    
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
    <div className="flex-1 flex flex-col">
      <header className="h-16 border-b border-white/20 bg-white/10 backdrop-blur-md flex items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Article Management</h1>
            <p className="text-sm text-white/80">Manage your content pipeline from preview to publish</p>
          </div>
            </div>
          </header>

          <main className="flex-1 overflow-auto">
            <Tabs value={activeTab} onValueChange={handleTabChange} className="h-full">
              <div className="border-b border-white/20 bg-white/10 backdrop-blur-md p-4">
                <div className="grid grid-cols-1 lg:grid-cols-6 gap-4">
                  {/* Processing Queue Tab */}
                  <div 
                    onClick={() => handleTabChange('processing-queue')}
                    className={`cursor-pointer transition-all duration-200 rounded-lg p-6 border ${
                      activeTab === 'processing-queue' 
                        ? 'bg-purple-500/20 border-purple-500/40 shadow-lg transform scale-105' 
                        : 'bg-purple-500/10 border-purple-500/20 hover:bg-purple-500/15 hover:border-purple-500/30'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-purple-400 text-sm font-medium">Processing Queue</p>
                        <p className="text-white text-3xl font-bold">{processingQueueArticles.length}</p>
                      </div>
                      <Activity className="w-8 h-8 text-purple-400" />
                    </div>
                  </div>

                  {/* Pending Review Tab */}
                  <div 
                    onClick={() => handleTabChange('pending')}
                    className={`cursor-pointer transition-all duration-200 rounded-lg p-6 border ${
                      activeTab === 'pending' 
                        ? 'bg-yellow-500/20 border-yellow-500/40 shadow-lg transform scale-105' 
                        : 'bg-yellow-500/10 border-yellow-500/20 hover:bg-yellow-500/15 hover:border-yellow-500/30'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-yellow-400 text-sm font-medium">Pending Review</p>
                        <p className="text-white text-3xl font-bold">{pendingReviewArticles.length}</p>
                      </div>
                      <Clock className="w-8 h-8 text-yellow-400" />
                    </div>
                  </div>

                  {/* Approved Tab */}
                  <div 
                    onClick={() => handleTabChange('approved')}
                    className={`cursor-pointer transition-all duration-200 rounded-lg p-6 border ${
                      activeTab === 'approved' 
                        ? 'bg-green-500/20 border-green-500/40 shadow-lg transform scale-105' 
                        : 'bg-green-500/10 border-green-500/20 hover:bg-green-500/15 hover:border-green-500/30'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-green-400 text-sm font-medium">Approved</p>
                        <p className="text-white text-3xl font-bold">{approvedArticles.length}</p>
                      </div>
                      <CheckCircle className="w-8 h-8 text-green-400" />
                    </div>
                  </div>

                  {/* Awaiting Final Approval Tab */}
                  <div 
                    onClick={() => handleTabChange('awaiting-final-approval')}
                    className={`cursor-pointer transition-all duration-200 rounded-lg p-6 border ${
                      activeTab === 'awaiting-final-approval' 
                        ? 'bg-orange-500/20 border-orange-500/40 shadow-lg transform scale-105' 
                        : 'bg-orange-500/10 border-orange-500/20 hover:bg-orange-500/15 hover:border-orange-500/30'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-orange-400 text-sm font-medium">Awaiting Final Approval</p>
                        <p className="text-white text-3xl font-bold">{awaitingFinalApprovalArticles.length}</p>
                      </div>
                      <Eye className="w-8 h-8 text-orange-400" />
                    </div>
                  </div>

                  {/* Publishing Queue Tab */}
                  <div 
                    onClick={() => handleTabChange('publishing-queue')}
                    className={`cursor-pointer transition-all duration-200 rounded-lg p-6 border ${
                      activeTab === 'publishing-queue' 
                        ? 'bg-blue-500/20 border-blue-500/40 shadow-lg transform scale-105' 
                        : 'bg-blue-500/10 border-blue-500/20 hover:bg-blue-500/15 hover:border-blue-500/30'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-blue-400 text-sm font-medium">Publishing Queue</p>
                        <p className="text-white text-3xl font-bold">{publishingQueueArticles.length}</p>
                      </div>
                      <Upload className="w-8 h-8 text-blue-400" />
                    </div>
                  </div>

                  {/* Recently Published Tab */}
                  <div 
                    onClick={() => handleTabChange('recently-published')}
                    className={`cursor-pointer transition-all duration-200 rounded-lg p-6 border ${
                      activeTab === 'recently-published' 
                        ? 'bg-emerald-500/20 border-emerald-500/40 shadow-lg transform scale-105' 
                        : 'bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/15 hover:border-emerald-500/30'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-emerald-400 text-sm font-medium">Recently Published</p>
                        <p className="text-white text-3xl font-bold">{recentlyPublishedArticles.length}</p>
                      </div>
                      <CheckCircle className="w-8 h-8 text-emerald-400" />
                    </div>
                  </div>
                </div>

                {/* Hidden Tabs for functionality */}
                <TabsList className="hidden">
                  <TabsTrigger value="processing-queue">Processing Queue</TabsTrigger>
                  <TabsTrigger value="pending">Pending Review</TabsTrigger>
                  <TabsTrigger value="approved">Approved Pipeline</TabsTrigger>
                  <TabsTrigger value="awaiting-final-approval">Awaiting Final Approval</TabsTrigger>
                  <TabsTrigger value="publishing-queue">Publishing Queue</TabsTrigger>
                  <TabsTrigger value="recently-published">Recently Published</TabsTrigger>
                  <TabsTrigger value="rejected">Rejected</TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="processing-queue" className="min-h-full p-6 m-0">
                <div className="bg-slate-900/95 backdrop-blur-md rounded-lg min-h-full">
                  <div className="p-6">
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="text-2xl font-bold text-white">Processing Queue</h2>
                          <p className="text-sm text-white/80">Newly detected videos waiting for transcript extraction and summary generation</p>
                        </div>
                        <Badge variant="outline" className="text-purple-400 border-purple-400">
                          {processingQueueArticles.length} items
                        </Badge>
                      </div>

                      {/* Processing Queue Items */}
                      {processingQueueArticles.length > 0 ? (
                        <div className="space-y-4">
                          {processingQueueArticles.map((item) => (
                            <Card key={item.id} className="bg-white/5 backdrop-blur-md border-white/10">
                              <CardContent className="p-6">
                                <div className="flex items-start justify-between">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-3">
                                      <Badge variant="outline" className="text-purple-400 border-purple-400">
                                        Processing
                                      </Badge>
                                      <span className="text-xs text-white/60">
                                        Queued {new Date(item.created_at).toLocaleDateString()}
                                      </span>
                                    </div>
                                    <h4 className="text-white font-semibold text-lg mb-2">{item.video_title || 'Processing Video'}</h4>
                                    <p className="text-white/70 text-sm mb-3">{item.topic || 'Extracting transcript and generating summary...'}</p>
                                    <div className="flex items-center gap-4 text-xs text-white/60">
                                      <span>Channel: {item.channel || 'Unknown'}</span>
                                      <span>Status: {item.status || 'Pending'}</span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Clock className="w-4 h-4 text-purple-400 animate-pulse" />
                                    <span className="text-purple-400 text-sm">Processing</span>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-12">
                          <Activity className="w-16 h-16 mx-auto mb-4 text-purple-400/50" />
                          <h3 className="text-white text-xl font-medium mb-2">No Items in Processing Queue</h3>
                          <p className="text-white/60">New videos will appear here when they're being processed.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="pending" className="min-h-full p-6 m-0">
                <div className="bg-slate-900/95 backdrop-blur-md rounded-lg min-h-full">
                  <div className="p-6">
                    <ArticlePreviewManager userId={user.id} />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="approved" className="min-h-full p-6 m-0">
                <div className="bg-slate-900/95 backdrop-blur-md rounded-lg min-h-full">
                  <div className="p-6">
                    <div className="space-y-6">
                      {/* Real-Time Progress Indicators */}
                      <div className="bg-slate-800 rounded-lg p-4 mb-6">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-white font-medium">Processing Queue</span>
                          <span className="text-slate-300 text-sm">{generatingCount}/{approvedArticles.length + generatedArticles.length} articles</span>
                        </div>
                        <div className="w-full bg-slate-700 rounded-full h-2">
                          <div 
                            className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-500"
                            style={{ width: `${approvedArticles.length + generatedArticles.length > 0 ? ((generatedArticles.length + publishedArticles.length) / (approvedArticles.length + generatedArticles.length + publishedArticles.length)) * 100 : 0}%` }}
                          />
                        </div>
                        {generatingCount > 0 && (
                          <div className="flex items-center gap-2 text-sm mt-2">
                            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                            <span className="text-slate-300">Processing articles...</span>
                          </div>
                        )}
                      </div>

                      {/* Performance Analytics Widget */}
                      <div className="grid grid-cols-4 gap-4 mb-6">
                        <div className="bg-slate-800/80 rounded-lg p-4 border border-slate-700">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-slate-400 text-sm">Success Rate</p>
                              <p className="text-white text-2xl font-bold">94.2%</p>
                              <p className="text-green-400 text-xs flex items-center">
                                <TrendingUp className="w-3 h-3 mr-1" />
                                +2.1% from last week
                              </p>
                            </div>
                            <div className="w-8 h-8 bg-green-500/20 rounded-full flex items-center justify-center">
                              <Target className="w-4 h-4 text-green-400" />
                            </div>
                          </div>
                        </div>
                        
                        <div className="bg-slate-800/80 rounded-lg p-4 border border-slate-700">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-slate-400 text-sm">Avg. Process Time</p>
                              <p className="text-white text-2xl font-bold">2.3m</p>
                              <p className="text-blue-400 text-xs flex items-center">
                                <Clock className="w-3 h-3 mr-1" />
                                -0.5m faster
                              </p>
                            </div>
                            <div className="w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center">
                              <Zap className="w-4 h-4 text-blue-400" />
                            </div>
                          </div>
                        </div>
                        
                        <div className="bg-slate-800/80 rounded-lg p-4 border border-slate-700">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-slate-400 text-sm">Queue Health</p>
                              <p className="text-white text-2xl font-bold">98%</p>
                              <p className="text-green-400 text-xs flex items-center">
                                <Activity className="w-3 h-3 mr-1" />
                                Excellent
                              </p>
                            </div>
                            <div className="w-8 h-8 bg-green-500/20 rounded-full flex items-center justify-center">
                              <Activity className="w-4 h-4 text-green-400" />
                            </div>
                          </div>
                        </div>
                        
                        <div className="bg-slate-800/80 rounded-lg p-4 border border-slate-700">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-slate-400 text-sm">Today's Output</p>
                              <p className="text-white text-2xl font-bold">{publishedCount}</p>
                              <p className="text-purple-400 text-xs flex items-center">
                                <FileText className="w-3 h-3 mr-1" />
                                articles published
                              </p>
                            </div>
                            <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center">
                              <FileText className="w-4 h-4 text-purple-400" />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Enhanced Search & Filtering */}
                      <div className="bg-slate-800/50 backdrop-blur rounded-lg p-4 mb-6">
                        <div className="flex gap-4 items-center">
                          <div className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                            <Input 
                              className="pl-10 bg-slate-700/50 border-slate-600 text-white"
                              placeholder="Search by title, channel, keywords..."
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                            />
                          </div>
                          
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm" className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600">
                              <Calendar className="w-4 h-4 mr-1" />
                              Today
                            </Button>
                            <Button variant="outline" size="sm" className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600">
                              <TrendingUp className="w-4 h-4 mr-1" />
                              High Priority
                            </Button>
                            <Button variant="outline" size="sm" className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600">
                              <Clock className="w-4 h-4 mr-1" />
                              Recent
                            </Button>
                          </div>
                        </div>
                        
                        <Collapsible open={showAdvancedFilters} onOpenChange={setShowAdvancedFilters}>
                          <CollapsibleTrigger className="flex items-center gap-2 text-slate-300 mt-3 hover:text-white">
                            <Filter className="w-4 h-4" />
                            Advanced Filters
                            <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${showAdvancedFilters ? 'rotate-180' : ''}`} />
                          </CollapsibleTrigger>
                          <CollapsibleContent className="mt-3 grid grid-cols-4 gap-4">
                            <Select value={channelFilter} onValueChange={setChannelFilter}>
                              <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                                <SelectValue placeholder="Channel" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Channels</SelectItem>
                                {Array.from(new Set(approvedArticles.map(a => a.channel_name))).map(channel => (
                                  <SelectItem key={channel} value={channel}>{channel}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Select>
                              <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                                <SelectValue placeholder="Date Range" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="today">Today</SelectItem>
                                <SelectItem value="week">This Week</SelectItem>
                                <SelectItem value="month">This Month</SelectItem>
                              </SelectContent>
                            </Select>
                            <Select value={statusFilter} onValueChange={setStatusFilter}>
                              <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                                <SelectValue placeholder="Status" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                <SelectItem value="approved">Ready to Generate</SelectItem>
                                <SelectItem value="generating">Generating</SelectItem>
                                <SelectItem value="generated">Ready to Publish</SelectItem>
                              </SelectContent>
                            </Select>
                            <Select>
                              <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                                <SelectValue placeholder="Priority" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="high">High Priority</SelectItem>
                                <SelectItem value="medium">Medium Priority</SelectItem>
                                <SelectItem value="low">Low Priority</SelectItem>
                              </SelectContent>
                            </Select>
                          </CollapsibleContent>
                        </Collapsible>
                      </div>

                      {/* Select All Section */}
                      <div className="bg-slate-800/50 rounded-lg p-4 mb-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Checkbox 
                            checked={(() => {
                              const allArticles = [...approvedArticles, ...generatedArticles];
                              return allArticles.length > 0 && allArticles.every(article => selectedArticles.has(article.id));
                            })()}
                            onCheckedChange={(checked) => {
                              const allArticles = [...approvedArticles, ...generatedArticles];
                              if (checked) {
                                setSelectedArticles(new Set(allArticles.map(article => article.id)));
                              } else {
                                setSelectedArticles(new Set());
                              }
                            }}
                            className="border-slate-400"
                          />
                          <span className="text-white font-medium">
                            Select All ({approvedArticles.length + generatedArticles.length} articles)
                          </span>
                        </div>
                        
                        {selectedArticles.size > 0 && (
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-slate-300">{selectedArticles.size} selected</span>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => setSelectedArticles(new Set())}
                              className="border-slate-600 text-slate-300 hover:bg-slate-700"
                            >
                              Clear Selection
                            </Button>
                          </div>
                        )}
                      </div>

                      {/* Smart Bulk Actions */}
                      {selectedArticles.size > 0 && (
                        <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg p-4 mb-4 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="text-white font-medium">{selectedArticles.size} articles selected</span>
                          </div>
                          
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
                              <Zap className="w-4 h-4 mr-1" />
                              Generate All
                            </Button>
                            <Button variant="outline" size="sm" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
                              <Upload className="w-4 h-4 mr-1" />
                              Publish All
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                              onClick={handleBulkDeleteApproved}
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              Delete
                            </Button>
                            <Button variant="outline" size="sm" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
                              <Tag className="w-4 h-4 mr-1" />
                              Add Tags
                            </Button>
                          </div>
                        </div>
                      )}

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
                          
                          {/* Quick Settings Panel */}
                          <Sheet>
                            <SheetTrigger asChild>
                              <Button variant="outline" className="border-slate-300 text-slate-900 hover:bg-slate-100 bg-white">
                                <Settings className="w-4 h-4 mr-2" />
                                Quick Settings
                              </Button>
                            </SheetTrigger>
                            <SheetContent className="bg-slate-900 border-slate-700">
                              <SheetHeader>
                                <SheetTitle className="text-white">Pipeline Settings</SheetTitle>
                              </SheetHeader>
                              
                              <div className="space-y-6 mt-6">
                                <div className="flex items-center justify-between">
                                  <Label className="text-slate-300">Auto-Generate</Label>
                                  <Switch className="data-[state=checked]:bg-blue-600" />
                                </div>
                                
                                <div>
                                  <Label className="text-slate-300 block mb-2">Processing Priority</Label>
                                  <Select>
                                    <SelectTrigger className="bg-slate-800 border-slate-600 text-white">
                                      <SelectValue placeholder="Select priority..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="high">High Quality</SelectItem>
                                      <SelectItem value="speed">Speed First</SelectItem>
                                      <SelectItem value="balanced">Balanced</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                
                                <div>
                                  <Label className="text-slate-300 block mb-2">Batch Size</Label>
                                  <Slider defaultValue={[5]} max={20} min={1} step={1} className="text-blue-500" />
                                  <p className="text-xs text-slate-400 mt-1">Process 5 articles at once</p>
                                </div>
                              </div>
                            </SheetContent>
                          </Sheet>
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
                            <div className="grid gap-4">
                              {approvedArticles.filter(a => a.status === 'approved').map((article) => (
                                <Card key={article.id} className="bg-slate-800/90 border-slate-700 hover:border-slate-600 transition-all duration-200 group">
                                  <CardContent className="p-6">
                                    <div className="flex items-start justify-between mb-3">
                                      <div className="flex items-center gap-2">
                                        <Checkbox 
                                          checked={selectedArticles.has(article.id)}
                                          onCheckedChange={(checked) => {
                                            const newSelection = new Set(selectedArticles);
                                            if (checked) {
                                              newSelection.add(article.id);
                                            } else {
                                              newSelection.delete(article.id);
                                            }
                                            setSelectedArticles(newSelection);
                                          }}
                                          className="border-slate-400"
                                        />
                                        <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
                                        <Badge variant="outline" className="text-blue-400 border-blue-600 bg-blue-900/30">
                                          Ready to Generate
                                        </Badge>
                                        <Badge variant="outline" className="text-orange-400 border-orange-600 bg-orange-900/30">
                                          High Priority
                                        </Badge>
                                      </div>
                                      <div className="flex items-center gap-1">
                                        <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity">
                                          <Star className="w-4 h-4" />
                                        </Button>
                                        <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity">
                                          <MoreVertical className="w-4 h-4" />
                                        </Button>
                                      </div>
                                    </div>
                                    
                                    <h4 className="text-white font-semibold text-lg mb-2 line-clamp-2">{article.suggested_title}</h4>
                                    <p className="text-slate-300 text-sm mb-4 line-clamp-2">{article.summary}</p>
                                    
                                     <div className="flex items-center gap-4 text-xs text-slate-400 mb-4">
                                       <div className="flex items-center gap-1">
                                         <Calendar className="w-3 h-3" />
                                         <span>{new Date(article.approved_at).toLocaleDateString()}</span>
                                       </div>
                                       <div className="flex items-center gap-1">
                                         <User className="w-3 h-3" />
                                         <span>{article.channel_name}</span>
                                       </div>
                                       <div className="flex items-center gap-1">
                                         <Clock className="w-3 h-3" />
                                         <span>~{Math.ceil((article.word_count_target || 800) / 200)} min read</span>
                                       </div>
                                       <div className="flex items-center gap-1">
                                         <TrendingUp className="w-3 h-3" />
                                         <span>SEO: {article.seo_score}/100</span>
                                       </div>
                                     </div>
                                     
                                     {/* Banner Generation Section */}
                                     <div className="mb-4 p-3 bg-slate-700/50 rounded-lg border border-slate-600">
                                       <ArticleBannerPreview
                                         articleId={article.id}
                                         articleTitle={article.suggested_title}
                                         articleSummary={article.summary}
                                         channelName={article.channel_name}
                                         onBannerGenerated={(bannerUrl) => {
                                           console.log('Banner generated:', bannerUrl);
                                           toast({
                                             title: "Banner Generated",
                                             description: "Article banner has been created successfully",
                                           });
                                         }}
                                       />
                                     </div>
                                     
                                     <div className="flex gap-2">
                                      <Button 
                                        onClick={() => generateFullArticle(article)}
                                        disabled={generatingArticles.has(article.id)}
                                        className="bg-blue-600 hover:bg-blue-700 flex-1" 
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
                                      <Button variant="outline" size="sm" className="border-slate-600 text-white hover:bg-slate-700">
                                        <Eye className="w-4 h-4" />
                                      </Button>
                                      <Button variant="outline" size="sm" className="border-slate-600 text-white hover:bg-slate-700">
                                        <Edit className="w-4 h-4" />
                                      </Button>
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
                                <Card key={article.id} className="bg-slate-800/90 border-orange-500/50 shadow-lg shadow-orange-500/20">
                                  <CardContent className="p-6">
                                    <div className="flex items-start justify-between">
                                      <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-3">
                                          <div className="w-2 h-2 bg-orange-400 rounded-full animate-pulse" />
                                          <Badge variant="outline" className="text-orange-400 border-orange-600 bg-orange-900/30">
                                            Generating
                                          </Badge>
                                          <span className="text-xs text-slate-400">
                                            ETA: {article.estimated_completion}
                                          </span>
                                        </div>
                                        
                                        <h4 className="text-white font-semibold text-lg mb-2">{article.suggested_title}</h4>
                                        <p className="text-slate-300 text-sm mb-3">{article.current_phase}</p>
                                        
                                        <div className="space-y-2">
                                          <div className="flex items-center justify-between text-sm">
                                            <span className="text-slate-400">Generation Progress</span>
                                            <span className="text-white">{article.generation_progress}%</span>
                                          </div>
                                          <Progress 
                                            value={article.generation_progress} 
                                            className="h-2 bg-slate-700"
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
                            <div className="grid gap-4">
                              {generatedArticles.map((article) => (
                                <Card key={article.id} className="bg-slate-800/90 border-yellow-500/50 shadow-lg shadow-yellow-500/20 group">
                                  <CardContent className="p-6">
                                    <div className="flex items-start justify-between">
                                      <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-3">
                                          <Checkbox 
                                            checked={selectedArticles.has(article.id)}
                                            onCheckedChange={(checked) => {
                                              const newSelection = new Set(selectedArticles);
                                              if (checked) {
                                                newSelection.add(article.id);
                                              } else {
                                                newSelection.delete(article.id);
                                              }
                                              setSelectedArticles(newSelection);
                                            }}
                                            className="border-slate-400"
                                          />
                                          <div className="w-2 h-2 bg-yellow-400 rounded-full" />
                                          <Badge variant="outline" className="text-yellow-400 border-yellow-600 bg-yellow-900/30">
                                            Ready to Publish
                                          </Badge>
                                          <span className="text-xs text-slate-400">
                                            Generated {new Date(article.created_at).toLocaleDateString()}
                                          </span>
                                        </div>
                                        
                                        <h4 className="text-white font-semibold text-lg mb-2 line-clamp-2">{article.title}</h4>
                                        <p className="text-slate-300 text-sm mb-3 line-clamp-2">{article.excerpt}</p>
                                        
                                        <div className="flex items-center gap-4 text-xs text-slate-400 mb-4">
                                          <div className="flex items-center gap-1">
                                            <User className="w-3 h-3" />
                                            <span>{article.channel_name}</span>
                                          </div>
                                          <div className="flex items-center gap-1">
                                            <FileText className="w-3 h-3" />
                                            <span>~{Math.floor(article.content?.length / 5) || 0} words</span>
                                          </div>
                                          <div className="flex items-center gap-1">
                                            <Clock className="w-3 h-3" />
                                            <span>~{Math.ceil((article.content?.length || 800) / 1000)} min read</span>
                                          </div>
                                        </div>
                                        
                                        {/* Banner Generation Section */}
                                        <div className="mb-4 p-3 bg-slate-700/50 rounded-lg border border-slate-600">
                                          <ArticleBannerPreview
                                            articleId={article.id}
                                            articleTitle={article.title}
                                            articleSummary={article.excerpt || ''}
                                            channelName={article.channel_name}
                                            onBannerGenerated={(bannerUrl) => {
                                              console.log('Banner generated:', bannerUrl);
                                              toast({
                                                title: "Banner Generated",
                                                description: "Article banner has been created successfully",
                                              });
                                            }}
                                          />
                                        </div>
                                        
                                        <div className="flex gap-2">
                                          <Button
                                            onClick={() => publishToWordPress(article)}
                                            disabled={publishingArticles.has(article.id)}
                                            className="bg-yellow-600 hover:bg-yellow-700 flex-1"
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
                                          <Button variant="outline" size="sm" className="border-slate-600 text-white hover:bg-slate-700">
                                            <Edit className="w-4 h-4" />
                                          </Button>
                                          <Button variant="outline" size="sm" className="border-slate-600 text-white hover:bg-slate-700">
                                            <Eye className="w-4 h-4" />
                                          </Button>
                                        </div>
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
                            <div className="grid gap-4">
                              {publishedArticles.slice(0, 5).map((article) => (
                                <Card key={article.id} className="bg-slate-800/90 border-green-500/50 shadow-lg shadow-green-500/20">
                                  <CardContent className="p-6">
                                    <div className="flex items-start justify-between">
                                      <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-3">
                                          <div className="w-2 h-2 bg-green-400 rounded-full" />
                                          <Badge variant="outline" className="text-green-400 border-green-600 bg-green-900/30">
                                            Published
                                          </Badge>
                                          {article.wordpress_post_id && (
                                            <Badge variant="outline" className="text-blue-400 border-blue-600 bg-blue-900/30">
                                              WP #{article.wordpress_post_id}
                                            </Badge>
                                          )}
                                          <span className="text-xs text-slate-400">
                                            {article.published_at ? new Date(article.published_at).toLocaleDateString() : 'Recently'}
                                          </span>
                                        </div>
                                        
                                        <h4 className="text-white font-semibold text-lg mb-2 line-clamp-2">{article.title}</h4>
                                        <p className="text-slate-300 text-sm mb-3 line-clamp-2">{article.excerpt}</p>
                                        
                                        <div className="flex items-center gap-4 text-xs text-slate-400 mb-4">
                                          <div className="flex items-center gap-1">
                                            <User className="w-3 h-3" />
                                            <span>{article.channel_name}</span>
                                          </div>
                                          <div className="flex items-center gap-1">
                                            <FileText className="w-3 h-3" />
                                            <span>~{Math.floor(article.content?.length / 5) || 0} words</span>
                                          </div>
                                          <div className="flex items-center gap-1">
                                            <CheckCircle className="w-3 h-3" />
                                            <span>Live</span>
                                          </div>
                                         </div>
                                         
                                         {/* Banner Generation Section */}
                                         <div className="mb-4 p-3 bg-slate-700/50 rounded-lg border border-slate-600">
                                           <ArticleBannerPreview
                                             articleId={article.id}
                                             articleTitle={article.title}
                                             articleSummary={article.excerpt || ''}
                                             channelName={article.channel_name}
                                             onBannerGenerated={(bannerUrl) => {
                                               console.log('Banner generated:', bannerUrl);
                                               toast({
                                                 title: "Banner Generated",
                                                 description: "Article banner has been created successfully",
                                               });
                                             }}
                                           />
                                         </div>
                                         
                                         <div className="flex gap-2">
                                          <Button
                                            variant="outline" 
                                            size="sm" 
                                            className="border-slate-600 text-white hover:bg-slate-700 flex-1"
                                          >
                                            <ExternalLink className="w-4 h-4 mr-1" />
                                            View Live
                                          </Button>
                                          <Button variant="outline" size="sm" className="border-slate-600 text-white hover:bg-slate-700">
                                            <Activity className="w-4 h-4" />
                                          </Button>
                                        </div>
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

              <TabsContent value="awaiting-final-approval" className="min-h-full p-6 m-0">
                <div className="bg-slate-900/95 backdrop-blur-md rounded-lg min-h-full">
                  <div className="p-6">
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="text-2xl font-bold text-white">Awaiting Final Approval</h2>
                          <p className="text-sm text-white/80">Full articles ready for final review before publishing</p>
                        </div>
                        <Badge variant="outline" className="text-orange-400 border-orange-400">
                          {awaitingFinalApprovalArticles.length} articles
                        </Badge>
                      </div>

                      {/* Awaiting Final Approval Items */}
                      {awaitingFinalApprovalArticles.length > 0 ? (
                        <div className="space-y-4">
                          {awaitingFinalApprovalArticles.map((article) => (
                            <Card key={article.id} className="bg-white/5 backdrop-blur-md border-white/10">
                              <CardContent className="p-6">
                                <div className="flex items-start justify-between">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-3">
                                      <Badge variant="outline" className="text-orange-400 border-orange-400">
                                        Awaiting Final Approval
                                      </Badge>
                                      <span className="text-xs text-white/60">
                                        Generated {new Date(article.created_at).toLocaleDateString()}
                                      </span>
                                    </div>
                                    <h4 className="text-white font-semibold text-lg mb-2">{article.title}</h4>
                                    <p className="text-white/70 text-sm mb-3">{article.excerpt}</p>
                                    <div className="flex items-center gap-4 text-xs text-white/60">
                                      <span>Channel: {article.channel_name}</span>
                                      <span>Words: ~{Math.floor(article.content?.length / 5) || 0}</span>
                                    </div>
                                  </div>
                                  <div className="flex flex-col gap-2">
                                    <Button
                                      className="bg-green-600 hover:bg-green-700"
                                      size="sm"
                                    >
                                      <CheckCircle className="w-4 h-4 mr-1" />
                                      Approve
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="border-white/20 text-white hover:bg-white/10"
                                    >
                                      <Eye className="w-4 h-4 mr-1" />
                                      Review
                                    </Button>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-12">
                          <Eye className="w-16 h-16 mx-auto mb-4 text-orange-400/50" />
                          <h3 className="text-white text-xl font-medium mb-2">No Articles Awaiting Final Approval</h3>
                          <p className="text-white/60">Generated articles will appear here for final review.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="publishing-queue" className="min-h-full p-6 m-0">
                <div className="bg-slate-900/95 backdrop-blur-md rounded-lg min-h-full">
                  <div className="p-6">
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="text-2xl font-bold text-white">Publishing Queue</h2>
                          <p className="text-sm text-white/80">Articles approved and queued for publishing to WordPress or other CMS</p>
                        </div>
                        <Badge variant="outline" className="text-blue-400 border-blue-400">
                          {publishingQueueArticles.length} articles
                        </Badge>
                      </div>

                      {/* Publishing Queue Items */}
                      {publishingQueueArticles.length > 0 ? (
                        <div className="space-y-4">
                          {publishingQueueArticles.map((article) => (
                            <Card key={article.id} className="bg-white/5 backdrop-blur-md border-white/10">
                              <CardContent className="p-6">
                                <div className="flex items-start justify-between">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-3">
                                      <Badge variant="outline" className="text-blue-400 border-blue-400">
                                        Queued for Publishing
                                      </Badge>
                                      <span className="text-xs text-white/60">
                                        Queued {new Date(article.created_at).toLocaleDateString()}
                                      </span>
                                    </div>
                                    <h4 className="text-white font-semibold text-lg mb-2">{article.title}</h4>
                                    <p className="text-white/70 text-sm mb-3">{article.excerpt}</p>
                                    <div className="flex items-center gap-4 text-xs text-white/60">
                                      <span>Channel: {article.channel_name}</span>
                                      <span>Words: ~{Math.floor(article.content?.length / 5) || 0}</span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Clock className="w-4 h-4 text-blue-400 animate-pulse" />
                                    <span className="text-blue-400 text-sm">Publishing Soon</span>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-12">
                          <Upload className="w-16 h-16 mx-auto mb-4 text-blue-400/50" />
                          <h3 className="text-white text-xl font-medium mb-2">No Articles in Publishing Queue</h3>
                          <p className="text-white/60">Approved articles will appear here when queued for publishing.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="recently-published" className="min-h-full p-6 m-0">
                <div className="bg-slate-900/95 backdrop-blur-md rounded-lg min-h-full">
                  <div className="p-6">
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="text-2xl font-bold text-white">Recently Published</h2>
                          <p className="text-sm text-white/80">Articles that have been successfully published and are live</p>
                        </div>
                        <Badge variant="outline" className="text-emerald-400 border-emerald-400">
                          {recentlyPublishedArticles.length} articles
                        </Badge>
                      </div>

                      {/* Recently Published Items */}
                      {recentlyPublishedArticles.length > 0 ? (
                        <div className="space-y-4">
                          {recentlyPublishedArticles.map((article) => (
                            <Card key={article.id} className="bg-white/5 backdrop-blur-md border-white/10">
                              <CardContent className="p-6">
                                <div className="flex items-start justify-between">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-3">
                                      <Badge variant="outline" className="text-emerald-400 border-emerald-400">
                                        Published
                                      </Badge>
                                      <span className="text-xs text-white/60">
                                        Published {new Date(article.published_at || article.created_at).toLocaleDateString()}
                                      </span>
                                    </div>
                                    <h4 className="text-white font-semibold text-lg mb-2">{article.title}</h4>
                                    <p className="text-white/70 text-sm mb-3">{article.excerpt}</p>
                                    <div className="flex items-center gap-4 text-xs text-white/60">
                                      <span>Channel: {article.channel_name}</span>
                                      <span>Words: ~{Math.floor(article.content?.length / 5) || 0}</span>
                                      {article.wordpress_post_id && (
                                        <span>WP ID: {article.wordpress_post_id}</span>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex flex-col gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="border-white/20 text-white hover:bg-white/10"
                                    >
                                      <ExternalLink className="w-4 h-4 mr-1" />
                                      View Live
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="border-white/20 text-white hover:bg-white/10"
                                    >
                                      <Activity className="w-4 h-4 mr-1" />
                                      Analytics
                                    </Button>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-12">
                          <CheckCircle className="w-16 h-16 mx-auto mb-4 text-emerald-400/50" />
                          <h3 className="text-white text-xl font-medium mb-2">No Recently Published Articles</h3>
                          <p className="text-white/60">Published articles will appear here once they go live.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="publish-pending" className="min-h-full p-6 m-0">
                <div className="bg-slate-900/95 backdrop-blur-md rounded-lg min-h-full">
                  <div className="p-6">
                    <div className="space-y-6">
                      {/* Header */}
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="text-2xl font-bold text-white">Publish Pending</h2>
                          <p className="text-sm text-white/80">Articles ready to be published to your website</p>
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <Button
                            onClick={publishAllGenerated}
                            disabled={bulkPublishing || generatedArticles.length === 0}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            {bulkPublishing ? (
                              <>
                                <Clock className="w-4 h-4 mr-2 animate-spin" />
                                Publishing All...
                              </>
                            ) : (
                              <>
                                <Upload className="w-4 h-4 mr-2" />
                                Publish All ({generatedArticles.length})
                              </>
                            )}
                          </Button>
                          
                          {/* View Toggle for Publish Pending */}
                          <div className="flex items-center bg-white/5 rounded-lg p-1">
                            <Button
                              variant={publishPendingViewMode === 'list' ? 'default' : 'ghost'}
                              size="sm"
                              onClick={() => setPublishPendingViewMode('list')}
                              className={publishPendingViewMode === 'list' 
                                ? 'bg-blue-600 text-white' 
                                : 'text-gray-400 hover:text-white hover:bg-white/10'
                              }
                            >
                              <List className="w-4 h-4 mr-1" />
                              List
                            </Button>
                            <Button
                              variant={publishPendingViewMode === 'grid' ? 'default' : 'ghost'}
                              size="sm"
                              onClick={() => setPublishPendingViewMode('grid')}
                              className={publishPendingViewMode === 'grid' 
                                ? 'bg-blue-600 text-white' 
                                : 'text-gray-400 hover:text-white hover:bg-white/10'
                              }
                            >
                              <Grid3X3 className="w-4 h-4 mr-1" />
                              Grid
                            </Button>
                          </div>
                          
                          <Button variant="outline" className="border-white/20 text-white hover:bg-white/10">
                            <Settings className="w-4 h-4 mr-2" />
                            Publishing Settings
                          </Button>
                        </div>
                      </div>

                      {/* Statistics Card */}
                      <div className="bg-green-500/20 border border-green-500/40 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-green-400 text-sm font-medium">Ready to Publish</p>
                            <p className="text-white text-3xl font-bold">{generatedArticles.length}</p>
                          </div>
                          <Upload className="w-8 h-8 text-green-400" />
                        </div>
                      </div>

                      {/* Bulk Actions Bar */}
                      {generatedArticles.length > 0 && (
                        <div className="flex items-center justify-between bg-white/5 border border-white/20 rounded-lg p-4">
                          <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2">
                              <Checkbox
                                checked={selectedPublishPendingArticles.size === generatedArticles.length && generatedArticles.length > 0}
                                onCheckedChange={handleSelectAllPublishPending}
                                className="border-white/40 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                              />
                              <span className="text-white text-sm">
                                Select All ({generatedArticles.length})
                              </span>
                            </div>
                            {selectedPublishPendingArticles.size > 0 && (
                              <Badge variant="outline" className="text-blue-400 border-blue-400">
                                {selectedPublishPendingArticles.size} selected
                              </Badge>
                            )}
                          </div>
                          
                          {selectedPublishPendingArticles.size > 0 && (
                            <div className="flex items-center gap-2">
                              <Button
                                onClick={handleBulkPublishSelected}
                                disabled={bulkPublishing}
                                className="bg-green-600 hover:bg-green-700"
                                size="sm"
                              >
                                {bulkPublishing ? (
                                  <>
                                    <Clock className="w-4 h-4 mr-2 animate-spin" />
                                    Publishing...
                                  </>
                                ) : (
                                  <>
                                    <Upload className="w-4 h-4 mr-2" />
                                    Publish Selected ({selectedPublishPendingArticles.size})
                                  </>
                                )}
                              </Button>
                              <Button
                                onClick={handleBulkDeletePublishPending}
                                variant="outline"
                                size="sm"
                                className="border-red-400/50 text-red-400 hover:bg-red-600/20 hover:border-red-400"
                              >
                                <Trash2 className="w-4 h-4 mr-2" />
                                Delete Selected ({selectedPublishPendingArticles.size})
                              </Button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Articles List */}
                      {generatedArticles.length > 0 ? (
                        publishPendingViewMode === 'list' ? (
                          <div className="space-y-4">
                            {generatedArticles.map((article) => (
                              <Card key={article.id} className="bg-white/5 backdrop-blur-md border-white/10">
                                <CardContent className="p-6">
                                   <div className="flex items-start justify-between">
                                     <div className="flex items-center gap-3">
                                       <Checkbox
                                         checked={selectedPublishPendingArticles.has(article.id)}
                                         onCheckedChange={(checked) => {
                                           const newSelection = new Set(selectedPublishPendingArticles);
                                           if (checked) {
                                             newSelection.add(article.id);
                                           } else {
                                             newSelection.delete(article.id);
                                           }
                                           setSelectedPublishPendingArticles(newSelection);
                                         }}
                                         className="border-white/40 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                                       />
                                       <div className="flex-1">
                                         <div className="flex items-center gap-3 mb-3">
                                           <Badge variant="outline" className="text-green-400 border-green-400">
                                             Ready to Publish
                                           </Badge>
                                           <span className="text-xs text-white/60">
                                             Generated {new Date(article.created_at).toLocaleDateString()}
                                           </span>
                                         </div>
                                         
                                         <h4 className="text-white font-semibold text-lg mb-2">{article.title}</h4>
                                         <p className="text-white/70 text-sm mb-3">{article.excerpt}</p>
                                         
                                         <div className="flex items-center gap-4 text-xs text-white/60">
                                           <span>Channel: {article.channel_name}</span>
                                           <span>Words: ~{Math.floor(article.content?.length / 5) || 0}</span>
                                         </div>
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
                                         className="border-white/20 text-white hover:bg-white/10"
                                       >
                                         <Eye className="w-4 h-4 mr-1" />
                                         Preview
                                       </Button>
                                       
                                       <Button
                                         variant="outline"
                                         size="sm"
                                         onClick={() => handleDeleteSingleArticle(article.id)}
                                         className="border-red-400/50 text-red-400 hover:bg-red-600/20 hover:border-red-400"
                                       >
                                         <Trash2 className="w-4 h-4 mr-1" />
                                         Delete
                                       </Button>
                                     </div>
                                  </div>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {generatedArticles.map((article) => (
                              <Card key={article.id} className="bg-white/5 backdrop-blur-md border-white/10">
                                <CardContent className="p-4">
                                  <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                      <Checkbox
                                        checked={selectedPublishPendingArticles.has(article.id)}
                                        onCheckedChange={(checked) => {
                                          const newSelection = new Set(selectedPublishPendingArticles);
                                          if (checked) {
                                            newSelection.add(article.id);
                                          } else {
                                            newSelection.delete(article.id);
                                          }
                                          setSelectedPublishPendingArticles(newSelection);
                                        }}
                                        className="border-white/40 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                                      />
                                      <Badge variant="outline" className="text-green-400 border-green-400">
                                        Ready
                                      </Badge>
                                    </div>
                                    
                                    <div>
                                      <h4 className="text-white font-semibold text-base mb-2 line-clamp-2">{article.title}</h4>
                                      <p className="text-white/70 text-sm mb-3 line-clamp-3">{article.excerpt}</p>
                                      
                                      <div className="flex items-center gap-2 text-xs text-white/60 mb-4">
                                        <span className="truncate">{article.channel_name}</span>
                                        <span>•</span>
                                        <span>~{Math.floor(article.content?.length / 5) || 0}w</span>
                                      </div>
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
                                             Publish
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
                                       
                                       <Button
                                         variant="outline"
                                         size="sm"
                                         onClick={() => handleDeleteSingleArticle(article.id)}
                                         className="border-red-400/50 text-red-400 hover:bg-red-600/20 hover:border-red-400"
                                       >
                                         <Trash2 className="w-3 h-3" />
                                       </Button>
                                     </div>
                                  </div>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        )
                      ) : (
                        <div className="text-center py-12">
                          <Upload className="w-16 h-16 mx-auto mb-4 text-white/40" />
                          <h3 className="text-white text-xl font-medium mb-2">No Articles Ready to Publish</h3>
                          <p className="text-white/60 mb-4">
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
  );
};

export default ArticlePreview;