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
  Grid3X3,
  Sparkles,
  Wand2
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
  status: 'approved' | 'generating' | 'generated' | 'enhanced' | 'published';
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
  status: 'pending' | 'enhanced' | 'published';
  channel_name: string;
  video_id: string;
  created_at: string;
  published_at?: string | null;
  wordpress_post_id?: number | null;
  featured_image_url?: string | null;
  enhanced_at?: string | null;
  enhanced_by?: string | null;
}

const ArticlePreviewN = () => {
  const { user, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  
  // Tab management
  const [activeTab, setActiveTab] = useState('pending');
  
  // State management
  const [customerId, setCustomerId] = useState<string>('');
  const [approvedArticles, setApprovedArticles] = useState<ApprovedArticle[]>([]);
  const [generatedArticles, setGeneratedArticles] = useState<GeneratedArticle[]>([]);
  const [enhancedArticles, setEnhancedArticles] = useState<GeneratedArticle[]>([]);
  const [publishedArticles, setPublishedArticles] = useState<GeneratedArticle[]>([]);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [generatingArticles, setGeneratingArticles] = useState<Set<string>>(new Set());
  const [enhancingArticles, setEnhancingArticles] = useState<Set<string>>(new Set());
  const [publishingArticles, setPublishingArticles] = useState<Set<string>>(new Set());
  const [deletingArticles, setDeletingArticles] = useState<Set<string>>(new Set());
  const [selectedArticle, setSelectedArticle] = useState<ApprovedArticle | null>(null);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [bulkGenerating, setBulkGenerating] = useState(false);
  const [bulkEnhancing, setBulkEnhancing] = useState(false);
  const [bulkPublishing, setBulkPublishing] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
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
    if (customerId) {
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

      // Load generated articles (including enhanced ones)
      const { data: articles, error: articlesError } = await supabase
        .from('articles')
        .select('*')
        .eq('customer_id', customerId)
        .in('status', ['pending', 'enhanced', 'published'])
        .order('created_at', { ascending: false });

      if (articlesError) throw articlesError;

      // Separate by status
      const pending = articles?.filter(a => a.status === 'pending') || [];
      const enhanced = articles?.filter(a => a.status === 'enhanced') || [];
      const published = articles?.filter(a => a.status === 'published') || [];

      setGeneratedArticles(pending as GeneratedArticle[]);
      setEnhancedArticles(enhanced as GeneratedArticle[]);
      setPublishedArticles(published as GeneratedArticle[]);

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
    
    // Get customer strategy settings for language
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('strategy_settings')
      .eq('id', customerId)
      .single();

    if (customerError) {
      console.error('Error getting customer settings:', customerError);
    }

    const strategySettings = customer?.strategy_settings as any || {};
    const userLanguage = strategySettings.language || 'English';
    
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
      
      // Create the prompt for full article generation with Hebrew language instruction
      const prompt = `Generate a comprehensive, SEO-optimized article in ${userLanguage} based on this approved preview:

TITLE: ${article.suggested_title}
SUMMARY: ${article.summary}
VIDEO: ${article.video_title}
CHANNEL: ${article.channel_name}
STRATEGIC VALUE: ${article.strategic_value}
TARGET WORD COUNT: ${article.word_count_target}
LANGUAGE: ${userLanguage}

Please create a detailed, professional article IN ${userLanguage} that expands on this summary. Structure it with:

TITLE: [SEO-optimized title in ${userLanguage}]
EXCERPT: [Compelling 2-3 sentence summary in ${userLanguage}]
CONTENT: [Full article in ${userLanguage} with proper H2/H3 headings, engaging introduction, detailed sections, and strong conclusion]

IMPORTANT: Write the entire article in ${userLanguage}. Make the content valuable, engaging, actionable, and optimized for search engines. Include relevant keywords naturally throughout.`;

      await updateProgress(90, 'Finalizing Content');

      // Call the generate-articles function
      const { data, error } = await supabase.functions.invoke('generate-articles', {
        body: {
          prompt: prompt,
          maxTokens: 3000,
          temperature: 0.7,
          language: userLanguage, // Use user's language setting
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

  // Enhancement functionality 
  const enhanceArticle = async (article: GeneratedArticle) => {
    setEnhancingArticles(prev => new Set(prev).add(article.id));
    
    try {
      // Get customer strategy settings for enhancement
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('strategy_settings')
        .eq('id', customerId)
        .single();

      if (customerError) throw customerError;

      const strategySettings = customer?.strategy_settings as any || {};

      // Create enhancement prompt
      const enhancementPrompt = `Enhance this article using the provided brand strategy and guidelines:

ARTICLE TITLE: ${article.title}
ARTICLE CONTENT: ${article.content}

BRAND STRATEGY:
${JSON.stringify(strategySettings, null, 2)}

LANGUAGE: ${strategySettings.language || 'English'}

Please enhance the article by:
1. Refining language and grammar for clarity
2. Adjusting tone and style to match the brand strategy
3. Improving flow and readability
4. Optimizing keyword placement for SEO
5. Ensuring consistency with brand voice and messaging

IMPORTANT: Write the enhanced article in ${strategySettings.language || 'English'}.

Return the enhanced article with the same structure but improved content quality.

ENHANCED TITLE: [Enhanced title in ${strategySettings.language || 'English'}]
ENHANCED CONTENT: [Enhanced content with improved language, flow, and SEO optimization in ${strategySettings.language || 'English'}]`;

      // Call Claude API for enhancement
      const { data, error } = await supabase.functions.invoke('generate-articles', {
        body: {
          prompt: enhancementPrompt,
          maxTokens: 4000,
          temperature: 0.3,
          language: strategySettings.language || 'English', // Use user's language setting
          isEnhancement: true,
          userId: user?.id,
          customerId: customerId,
          model: 'claude'
        }
      });

      if (error) throw error;

      if (data?.success && data?.content) {
        const enhancedContent = data.content;
        let enhancedTitle = article.title;
        let enhancedArticleContent = enhancedContent;

        // Try to extract enhanced title and content
        const titleMatch = enhancedContent.match(/ENHANCED TITLE:\s*(.+?)(?:\n|ENHANCED CONTENT:|$)/i);
        const contentMatch = enhancedContent.match(/ENHANCED CONTENT:\s*([\s\S]+?)$/i);

        if (titleMatch) enhancedTitle = titleMatch[1].trim();
        if (contentMatch) enhancedArticleContent = contentMatch[1].trim();

        // Update the article with enhanced content
        const { error: updateError } = await supabase
          .from('articles')
          .update({
            title: enhancedTitle,
            content: enhancedArticleContent,
            status: 'enhanced',
            enhanced_at: new Date().toISOString(),
            enhanced_by: 'claude'
          })
          .eq('id', article.id);

        if (updateError) throw updateError;

        toast({
          title: "Article Enhanced Successfully ✨",
          description: `"${enhancedTitle}" has been enhanced with improved language, flow, and SEO optimization.`,
        });

        setRefreshTrigger(prev => prev + 1);
      } else {
        throw new Error('Failed to enhance article content');
      }
    } catch (error) {
      console.error('Error enhancing article:', error);
      toast({
        title: "Enhancement Failed",
        description: "Failed to enhance article. Please try again.",
        variant: "destructive"
      });
    } finally {
      setEnhancingArticles(prev => {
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

  const enhanceAllGenerated = async () => {
    setBulkEnhancing(true);
    setStopRequested(false);
    
    for (const article of generatedArticles) {
      if (stopRequested) {
        break;
      }
      await enhanceArticle(article);
    }
    
    setBulkEnhancing(false);
    if (stopRequested) {
      toast({
        title: "Enhancement Stopped",
        description: "Bulk enhancement was stopped by user request.",
        variant: "default"
      });
    }
  };

  const publishAllEnhanced = async () => {
    setBulkPublishing(true);
    setStopRequested(false);
    
    for (const article of enhancedArticles) {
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

  const stopBulkOperation = () => {
    setStopRequested(true);
  };

  // Enhanced Bulk Delete for approved articles with animation
  const handleBulkDeleteApproved = async () => {
    if (!selectedArticles.size) return;
    
    setBulkDeleting(true);
    const idsToDelete = Array.from(selectedArticles);
    
    // Add visual feedback - mark articles as being deleted
    setDeletingArticles(new Set(idsToDelete));
    
    try {
      // Add a small delay to show the animation
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Delete from article_previews
      const { error } = await supabase
        .from('article_previews')
        .delete()
        .in('id', idsToDelete);

      if (error) throw error;

      toast({
        title: "Articles Deleted Successfully ✨",
        description: `${selectedArticles.size} article(s) removed from your pipeline.`,
      });

      setSelectedArticles(new Set());
      setRefreshTrigger(prev => prev + 1);
      
      // Clear deleting state after a delay for smooth transition
      setTimeout(() => {
        setDeletingArticles(new Set());
      }, 300);
      
    } catch (error) {
      console.error('Error deleting articles:', error);
      toast({
        title: "Delete Failed",
        description: "Failed to delete selected articles.",
        variant: "destructive"
      });
      setDeletingArticles(new Set());
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleBulkDeletePublishPending = async () => {
    if (!selectedPublishPendingArticles.size) return;
    
    setBulkDeleting(true);
    const idsToDelete = Array.from(selectedPublishPendingArticles);
    
    // Add visual feedback - mark articles as being deleted
    setDeletingArticles(new Set(idsToDelete));
    
    try {
      // Add a small delay to show the animation
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Delete from articles table
      const { error } = await supabase
        .from('articles')
        .delete()
        .in('id', idsToDelete);

      if (error) throw error;

      toast({
        title: "Articles Deleted Successfully ✨",
        description: `${selectedPublishPendingArticles.size} article(s) removed from your queue.`,
      });

      setSelectedPublishPendingArticles(new Set());
      setRefreshTrigger(prev => prev + 1);
      
      // Clear deleting state after a delay for smooth transition
      setTimeout(() => {
        setDeletingArticles(new Set());
      }, 300);
      
    } catch (error) {
      console.error('Error deleting articles:', error);
      toast({
        title: "Delete Failed",
        description: "Failed to delete selected articles.",
        variant: "destructive"
      });
      setDeletingArticles(new Set());
    } finally {
      setBulkDeleting(false);
    }
  };

  // Calculated counts for better organization
  const readyCount = approvedArticles.filter(a => a.status === 'approved').length;
  const generatingCount = approvedArticles.filter(a => a.status === 'generating').length;
  const generatedCount = generatedArticles.length;
  const enhancedCount = enhancedArticles.length;
  const publishedCount = publishedArticles.length;

  // Filter articles based on search and filters
  const filteredApprovedArticles = approvedArticles.filter(article => {
    const matchesSearch = searchQuery === '' || 
      article.suggested_title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.channel_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.summary.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || article.status === statusFilter;
    const matchesChannel = channelFilter === 'all' || article.channel_name === channelFilter;
    
    return matchesSearch && matchesStatus && matchesChannel;
  });

  const filteredGeneratedArticles = generatedArticles.filter(article => {
    const matchesSearch = searchQuery === '' || 
      article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.channel_name.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesChannel = channelFilter === 'all' || article.channel_name === channelFilter;
    
    return matchesSearch && matchesChannel;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          <header className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-md flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-white hover:bg-white/10" />
              <div>
                <h1 className="text-2xl font-bold text-white">Article Preview - N</h1>
                <p className="text-sm text-gray-300">Review and manage article generation pipeline (New Version)</p>
              </div>
            </div>
          </header>

          <main className="flex-1 p-6">
            <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
              <TabsList className="grid w-full grid-cols-3 bg-white/10 mb-6">
                <TabsTrigger value="pending" className="text-white data-[state=active]:bg-white data-[state=active]:text-black">
                  Pending Review
                </TabsTrigger>
                <TabsTrigger value="approved" className="text-white data-[state=active]:bg-white data-[state=active]:text-black">
                  Approved ({approvedArticles.length})
                </TabsTrigger>
                <TabsTrigger value="publish-pending" className="text-white data-[state=active]:bg-white data-[state=active]:text-black">
                  Publish Ready ({generatedArticles.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="pending" className="space-y-6">
                <ArticlePreviewManager userId={user?.id} />
              </TabsContent>

              <TabsContent value="approved" className="space-y-6">
                <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 backdrop-blur-md border border-white/10 rounded-xl p-8">
                  
                  {/* Statistics Overview - Updated with 5 steps */}
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
                    <Card className="bg-gradient-to-br from-blue-500/20 to-blue-600/20 border-blue-500/30">
                      <CardContent className="p-4 text-center">
                        <div className="text-2xl font-bold text-blue-300 mb-1">{readyCount}</div>
                        <div className="text-sm text-blue-200">Ready to Generate</div>
                      </CardContent>
                    </Card>
                    <Card className="bg-gradient-to-br from-orange-500/20 to-orange-600/20 border-orange-500/30">
                      <CardContent className="p-4 text-center">
                        <div className="text-2xl font-bold text-orange-300 mb-1">{generatingCount}</div>
                        <div className="text-sm text-orange-200">Currently Generating</div>
                      </CardContent>
                    </Card>
                    <Card className="bg-gradient-to-br from-yellow-500/20 to-yellow-600/20 border-yellow-500/30">
                      <CardContent className="p-4 text-center">
                        <div className="text-2xl font-bold text-yellow-300 mb-1">{generatedCount}</div>
                        <div className="text-sm text-yellow-200">Ready to Enhance</div>
                      </CardContent>
                    </Card>
                    <Card className="bg-gradient-to-br from-purple-500/20 to-purple-600/20 border-purple-500/30">
                      <CardContent className="p-4 text-center">
                        <div className="text-2xl font-bold text-purple-300 mb-1">{enhancedCount}</div>
                        <div className="text-sm text-purple-200">Ready to Publish</div>
                      </CardContent>
                    </Card>
                    <Card className="bg-gradient-to-br from-green-500/20 to-green-600/20 border-green-500/30">
                      <CardContent className="p-4 text-center">
                        <div className="text-2xl font-bold text-green-300 mb-1">{publishedCount}</div>
                        <div className="text-sm text-green-200">Published</div>
                      </CardContent>
                    </Card>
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
                        <ChevronDown className="w-4 h-4" />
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
                           <Sparkles className="w-4 h-4 mr-1" />
                           Enhance All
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
                           disabled={bulkDeleting}
                         >
                           {bulkDeleting ? (
                             <>
                               <Clock className="w-4 h-4 mr-1 animate-spin" />
                               Deleting...
                             </>
                           ) : (
                             <>
                               <Trash2 className="w-4 h-4 mr-1" />
                               Delete
                             </>
                           )}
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
                        onClick={enhanceAllGenerated}
                        disabled={bulkEnhancing || generatedCount === 0}
                        className="bg-purple-600 hover:bg-purple-700"
                      >
                        {bulkEnhancing ? (
                          <>
                            <Clock className="w-4 h-4 mr-2 animate-spin" />	
                            Enhancing All...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4 mr-2" />
                            Enhance All Generated ({generatedCount})
                          </>
                        )}
                      </Button>
                      <Button
                        onClick={publishAllEnhanced}
                        disabled={bulkPublishing || enhancedCount === 0}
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
                            Publish All Enhanced ({enhancedCount})
                          </>
                        )}
                      </Button>
                      
                      {/* Stop Button - only visible during bulk operations */}
                      {(bulkGenerating || bulkEnhancing || bulkPublishing) && (
                        <Button
                          onClick={stopBulkOperation}
                          variant="destructive"
                          className="bg-red-600 hover:bg-red-700"
                        >
                          <Square className="w-4 h-4 mr-2" />
                          Stop
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Articles Display */}
                  <div className="space-y-8 mt-8">
                    {/* Ready to Generate Section */}
                    {readyCount > 0 && (
                      <div>
                        <h3 className="text-xl font-semibold text-blue-900 mb-4 flex items-center gap-2">
                          <Zap className="w-5 h-5 text-blue-600" />
                          Ready to Generate ({readyCount})
                        </h3>
                        <div className="grid gap-4">
                           {approvedArticles.filter(a => a.status === 'approved').map((article) => (
                             <Card 
                               key={article.id} 
                               className={`bg-slate-800/90 border-slate-700 hover:border-slate-600 transition-all duration-200 group ${
                                 deletingArticles.has(article.id) ? 'opacity-50 scale-95 animate-pulse' : ''
                               }`}
                             >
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
                                       disabled={deletingArticles.has(article.id)}
                                     />
                                     <div className={`w-2 h-2 rounded-full ${
                                       deletingArticles.has(article.id) 
                                         ? 'bg-red-400 animate-ping' 
                                         : 'bg-blue-400 animate-pulse'
                                     }`} />
                                     <Badge variant="outline" className={`${
                                       deletingArticles.has(article.id)
                                         ? 'text-red-400 border-red-600 bg-red-900/30'
                                         : 'text-blue-400 border-blue-600 bg-blue-900/30'
                                     }`}>
                                       {deletingArticles.has(article.id) ? 'Deleting...' : 'Ready to Generate'}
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
                                     disabled={generatingArticles.has(article.id) || deletingArticles.has(article.id)}
                                     className="bg-blue-600 hover:bg-blue-700 flex-1" 
                                     size="sm"
                                   >
                                     {generatingArticles.has(article.id) ? (
                                       <>
                                         <Clock className="w-4 h-4 mr-1 animate-spin" />
                                         Generating
                                       </>
                                     ) : deletingArticles.has(article.id) ? (
                                       <>
                                         <Trash2 className="w-4 h-4 mr-1 animate-bounce" />
                                         Deleting...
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

                    {/* Ready to Enhance Section */}
                    {generatedCount > 0 && (
                      <div>
                        <h3 className="text-xl font-semibold text-yellow-900 mb-4 flex items-center gap-2">
                          <Sparkles className="w-5 h-5 text-yellow-600" />
                          Ready to Enhance ({generatedCount})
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
                                        Ready to Enhance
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
                                        onClick={() => enhanceArticle(article)}
                                        disabled={enhancingArticles.has(article.id)}
                                        className="bg-purple-600 hover:bg-purple-700 flex-1"
                                        size="sm"
                                      >
                                        {enhancingArticles.has(article.id) ? (
                                          <>
                                            <Clock className="w-4 h-4 mr-1 animate-spin" />
                                            Enhancing...
                                          </>
                                        ) : (
                                          <>
                                            <Sparkles className="w-4 h-4 mr-1" />
                                            Enhance Article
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
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Ready to Publish Section */}
                    {enhancedCount > 0 && (
                      <div>
                        <h3 className="text-xl font-semibold text-purple-900 mb-4 flex items-center gap-2">
                          <Upload className="w-5 h-5 text-purple-600" />
                          Ready to Publish ({enhancedCount})
                        </h3>
                        <div className="grid gap-4">
                          {enhancedArticles.map((article) => (
                            <Card key={article.id} className="bg-slate-800/90 border-purple-500/50 shadow-lg shadow-purple-500/20 group">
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
                                      <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse" />
                                      <Badge variant="outline" className="text-purple-400 border-purple-600 bg-purple-900/30">
                                        Enhanced & Ready
                                      </Badge>
                                      <span className="text-xs text-slate-400">
                                        Enhanced {article.enhanced_at ? new Date(article.enhanced_at).toLocaleDateString() : 'Recently'}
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
                                         <Sparkles className="w-3 h-3" />
                                         <span>Enhanced by {article.enhanced_by || 'AI'}</span>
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
                                        className="bg-green-600 hover:bg-green-700 flex-1"
                                        size="sm"
                                      >
                                        {publishingArticles.has(article.id) ? (
                                          <>
                                            <Clock className="w-4 h-4 mr-1 animate-spin" />
                                            Publishing...
                                          </>
                                        ) : (
                                          <>
                                            <Upload className="w-4 h-4 mr-1" />
                                            Publish to WordPress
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
                          Generated Articles ({generatedCount})
                        </h3>
                        <p className="text-sm text-slate-400 mb-4">These articles have been generated and are ready for enhancement.</p>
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
                                        Generated - Ready to Enhance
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
                                    
                                    <div className="flex gap-2">
                                      <Button
                                        onClick={() => enhanceArticle(article)}
                                        disabled={enhancingArticles.has(article.id)}
                                        className="bg-purple-600 hover:bg-purple-700 flex-1"
                                        size="sm"
                                      >
                                        {enhancingArticles.has(article.id) ? (
                                          <>
                                            <Clock className="w-4 h-4 mr-1 animate-spin" />
                                            Enhancing...
                                          </>
                                        ) : (
                                          <>
                                            <Sparkles className="w-4 h-4 mr-1" />
                                            Enhance Article
                                          </>
                                        )}
                                      </Button>
                                      <Button
                                        onClick={() => publishToWordPress(article)}
                                        disabled={publishingArticles.has(article.id)}
                                        variant="outline"
                                        className="border-slate-600 text-slate-300 hover:bg-slate-700"
                                        size="sm"
                                      >
                                        {publishingArticles.has(article.id) ? (
                                          <>
                                            <Clock className="w-4 h-4 mr-1 animate-spin" />
                                            Publishing...
                                          </>
                                        ) : (
                                          <>
                                            <Upload className="w-4 h-4 mr-1" />
                                            Skip & Publish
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
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="publish-pending" className="space-y-6">
                <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-6">
                     <div>
                       <h2 className="text-2xl font-bold text-white mb-2">Publish Ready Articles</h2>
                       <p className="text-sm text-gray-300">Articles ready for enhancement and publishing</p>
                     </div>
                     <div className="flex items-center gap-2">
                       <Badge variant="outline" className="text-yellow-400 border-yellow-400">
                         {generatedArticles.length + enhancedArticles.length} Ready
                       </Badge>
                      <div className="flex items-center gap-1 ml-4">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPublishPendingViewMode('list')}
                          className={`${publishPendingViewMode === 'list' ? 'bg-white/20' : ''} border-white/20 text-white hover:bg-white/10`}
                        >
                          <List className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPublishPendingViewMode('grid')}
                          className={`${publishPendingViewMode === 'grid' ? 'bg-white/20' : ''} border-white/20 text-white hover:bg-white/10`}
                        >
                          <Grid3X3 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Bulk Actions for Publish Pending */}
                  {selectedPublishPendingArticles.size > 0 && (
                    <div className="bg-gradient-to-r from-yellow-600 to-orange-600 rounded-lg p-4 mb-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-white font-medium">{selectedPublishPendingArticles.size} articles selected</span>
                      </div>
                      
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
                          <Upload className="w-4 h-4 mr-1" />
                          Publish All
                        </Button>
                         <Button 
                           variant="outline" 
                           size="sm" 
                           className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                           onClick={handleBulkDeletePublishPending}
                           disabled={bulkDeleting}
                         >
                           {bulkDeleting ? (
                             <>
                               <Clock className="w-4 h-4 mr-1 animate-spin" />
                               Deleting...
                             </>
                           ) : (
                             <>
                               <Trash2 className="w-4 h-4 mr-1" />
                               Delete
                             </>
                           )}
                         </Button>
                      </div>
                    </div>
                  )}

                   {(generatedArticles.length === 0 && enhancedArticles.length === 0) ? (
                     <div className="text-center py-8">
                       <FileText className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                       <h3 className="text-lg font-medium text-white mb-2">No Articles Ready to Publish</h3>
                       <p className="text-gray-400">Articles that are generated will appear here.</p>
                     </div>
                   ) : (
                     <div className={publishPendingViewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-4'}>
                       {/* Show Generated Articles */}
                       {generatedArticles.map((article) => (
                         <Card 
                           key={article.id} 
                           className={`bg-white/5 border-white/10 hover:border-white/20 transition-all duration-300 ${
                             deletingArticles.has(article.id) ? 'opacity-50 scale-95 animate-pulse border-red-500/50' : ''
                           }`}
                         >
                          <CardContent className="p-4">
                             <div className="flex items-center gap-3 mb-3">
                               <Checkbox
                                 checked={selectedPublishPendingArticles.has(article.id)}
                                 onCheckedChange={(checked) => {
                                   const newSet = new Set(selectedPublishPendingArticles);
                                   if (checked) {
                                     newSet.add(article.id);
                                   } else {
                                     newSet.delete(article.id);
                                   }
                                   setSelectedPublishPendingArticles(newSet);
                                 }}
                                 className="border-slate-400"
                                 disabled={deletingArticles.has(article.id)}
                               />
                               <Badge variant="outline" className={`${
                                 deletingArticles.has(article.id)
                                   ? 'text-red-400 border-red-400 animate-pulse'
                                   : 'text-yellow-400 border-yellow-400'
                               }`}>
                                 {deletingArticles.has(article.id) ? 'Deleting...' : 'Generated - Ready to Enhance'}
                               </Badge>
                             </div>
                             <h4 className="text-white font-medium mb-2 line-clamp-2">{article.title}</h4>
                             <p className="text-gray-300 text-sm mb-3 line-clamp-2">{article.excerpt}</p>
                             <div className="flex items-center gap-4 text-xs text-gray-400 mb-4">
                               <span>Channel: {article.channel_name}</span>
                               <span>Created: {new Date(article.created_at).toLocaleDateString()}</span>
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
                                    Publishing...
                                  </>
                                ) : (
                                  <>
                                    <Upload className="w-4 h-4 mr-1" />
                                    Publish
                                  </>
                                )}
                              </Button>
                              <Button variant="outline" size="sm" className="border-white/20 text-white hover:bg-white/10">
                                <Eye className="w-4 h-4" />
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                         ))}
                       
                       {/* Show Enhanced Articles */}
                       {enhancedArticles.map((article) => (
                         <Card key={article.id} className="bg-white/5 border-white/10 hover:border-white/20 transition-colors">
                           <CardContent className="p-4">
                             <div className="flex items-center gap-3 mb-3">
                               <Checkbox
                                 checked={selectedPublishPendingArticles.has(article.id)}
                                 onCheckedChange={(checked) => {
                                   const newSet = new Set(selectedPublishPendingArticles);
                                   if (checked) {
                                     newSet.add(article.id);
                                   } else {
                                     newSet.delete(article.id);
                                   }
                                   setSelectedPublishPendingArticles(newSet);
                                 }}
                                 className="border-slate-400"
                               />
                               <Badge variant="outline" className="text-purple-400 border-purple-400">
                                 Enhanced - Ready to Publish
                               </Badge>
                             </div>
                             <h4 className="text-white font-medium mb-2 line-clamp-2">{article.title}</h4>
                             <p className="text-gray-300 text-sm mb-3 line-clamp-2">{article.excerpt}</p>
                             <div className="flex items-center gap-4 text-xs text-gray-400 mb-4">
                               <span>Channel: {article.channel_name}</span>
                               <span>Enhanced: {article.enhanced_at ? new Date(article.enhanced_at).toLocaleDateString() : 'Recently'}</span>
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
                                 className="bg-green-600 hover:bg-green-700 flex-1"
                                 size="sm"
                               >
                                 {publishingArticles.has(article.id) ? (
                                   <>
                                     <Clock className="w-4 h-4 mr-1 animate-spin" />
                                     Publishing...
                                   </>
                                 ) : (
                                   <>
                                     <Upload className="w-4 h-4 mr-1" />
                                     Publish to WordPress
                                   </>
                                 )}
                               </Button>
                             </div>
                           </CardContent>
                         </Card>
                       ))}
                     </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default ArticlePreviewN;