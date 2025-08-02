import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Eye, Zap, Clock, CheckCircle, AlertCircle, RefreshCw, Grid3X3, List, Search, Trash2, Square, CheckSquare, Pause, Edit, Rocket, BookOpen, FileText } from 'lucide-react';
import { ArticlePreviewTable } from './ArticlePreviewTable';
import { ArticlePreviewCard } from './ArticlePreviewCard';
import { ArticlePreviewListItem } from './ArticlePreviewListItem';
import { ArticlePreview, ArticlePreviewService } from '@/services/ArticlePreviewService';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { showErrorToast, showSuccessToast, showCopyableError } from '@/utils/toastUtils';
import { useRejectedCountRefresh } from '@/hooks/useRejectedCountRefresh';


interface ArticlePreviewManagerProps {
  userId: string;
}

const ArticlePreviewManager = ({ userId }: ArticlePreviewManagerProps) => {
  const [previews, setPreviews] = useState<ArticlePreview[]>([]);
  const [loading, setLoading] = useState(true);
  const [generatingPreviews, setGeneratingPreviews] = useState(false);
  const [activeTab, setActiveTab] = useState('processing');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPreviews, setSelectedPreviews] = useState<string[]>([]);
  const [isSelectAllActive, setIsSelectAllActive] = useState(false);
  const [pauseRequested, setPauseRequested] = useState(false);
  const { refreshRejectedCount } = useRejectedCountRefresh();

  useEffect(() => {
    console.log('ArticlePreviewManager: Component mounted with userId:', userId);
    if (userId) {
      loadPreviews();
    } else {
      console.error('ArticlePreviewManager: No userId provided');
    }
  }, [userId]);

  const loadPreviews = async () => {
    try {
      console.log('Loading previews for authenticated user');
      
      // Use RLS-secured query that automatically filters by auth.uid()
      const { data, error } = await supabase
        .from('article_previews')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading previews:', error);
        throw error;
      }

      console.log('Loaded previews:', data);
      
      // Type cast the status field to ensure it matches our interface
      const typedPreviews: ArticlePreview[] = (data || []).map(preview => ({
        ...preview,
        status: preview.status === 'generating' ? 'pending' : preview.status
      } as ArticlePreview));
      
      setPreviews(typedPreviews);
      
    } catch (error) {
      console.error('Error loading previews:', error);
      showCopyableError(error, "Loading Previews");
    } finally {
      setLoading(false);
    }
  };

  const generatePreviewsFromVideos = async () => {
    console.log('🔵 Generate Previews button clicked - starting function');
    setGeneratingPreviews(true);
    setPauseRequested(false);
    
    // Show initial loading message
    showSuccessToast(
      "Preview Generation Started",
      "Analyzing your YouTube channels... Results will appear soon!"
    );
    
    try {
      console.log('Generating previews for user:', userId);
      
      // Get authenticated user directly
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      
      if (userError || !user) {
        throw new Error(`Authentication error: ${userError?.message || 'No user found'}`);
      }

      console.log('Authenticated user:', user.email);

      // Get the customer record first to get the customer_id
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (customerError || !customer) {
        throw new Error(`Customer not found: ${customerError?.message || 'No customer record'}`);
      }

      console.log('Customer ID:', customer.id);

      // Get user's YouTube channels using customer_id (matching the working Channels page)
      const { data: channels, error: channelsError } = await supabase
        .from('youtube_channels')
        .select('*')
        .eq('customer_id', customer.id) // Use customer.id like the ChannelManager does
        .order('created_at', { ascending: false });

      if (channelsError) {
        throw new Error(`Error fetching channels: ${channelsError.message}`);
      }

      console.log('YouTube channels:', channels);

      if (!channels || channels.length === 0) {
        showErrorToast(
          "No Channels", 
          "No active YouTube channels found. Please add some channels first."
        );
        return;
      }

      console.log('🔵 About to call youtube-monitor edge function...');
      
      // Check if pause was requested before making the call
      if (pauseRequested) {
        showSuccessToast(
          "Generation Paused",
          "Preview generation was paused by user request."
        );
        return;
      }
      
      // Call the YouTube monitor function in preview mode
      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: {
          userId: user.id,
          userEmail: user.email,
          previewMode: true, // This should generate previews only
          manual: true
        }
      });

      console.log('🔵 Edge function response received:', { data, error });

      if (error) {
        console.error('Edge function error:', error);
        throw error;
      }

      console.log('Edge function response:', data);

      showSuccessToast(
        "Previews Generated",
        `Generated ${data?.previewsCreated || 0} article previews for review`
      );

      // Reload previews to show the new ones
      await loadPreviews();
      
    } catch (error) {
      console.error('🔴 Error generating previews:', error);
      console.error('🔴 Error details:', {
        name: error?.name,
        message: error?.message,
        stack: error?.stack
      });
      showCopyableError(error, "Preview Generation");
    } finally {
      console.log('🔵 Setting generatingPreviews to false');
      setGeneratingPreviews(false);
      setPauseRequested(false);
    }
  };

  const pausePreviewGeneration = () => {
    setPauseRequested(true);
    showSuccessToast(
      "Pause Requested",
      "Finishing current operation and pausing..."
    );
  };

  const handleDeleteAllRejected = async () => {
    try {
      console.log('Deleting all rejected previews');
      
      const { error } = await supabase
        .from('article_previews')
        .delete()
        .eq('status', 'rejected');

      if (error) {
        console.error('Error deleting rejected previews:', error);
        throw error;
      }

      showSuccessToast(
        "Rejected Previews Deleted",
        "All rejected article previews have been permanently deleted."
      );

      // Reload previews to update the UI
      await loadPreviews();
      
      // Refresh the rejected count in the SystemHealthIndicator
      await refreshRejectedCount();
      
    } catch (error) {
      console.error('Error deleting rejected previews:', error);
      showCopyableError(error, "Delete Rejected Previews");
    }
  };

  const handleBulkDelete = async () => {
    if (selectedPreviews.length === 0) {
      showErrorToast(
        "No Selection",
        "Please select articles to delete using the checkboxes."
      );
      return;
    }
    
    try {
      console.log('🔴 BULK DELETE DEBUG: Starting deletion process');
      
      // Get authenticated user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      console.log('🔴 User:', user?.id, user?.email);
      console.log('🔴 User error:', userError);
      
      console.log('🔴 Selected previews:', selectedPreviews);
      console.log('🔴 Selected count:', selectedPreviews.length);
      
      // Add extra validation to ensure we're only deleting selected items
      if (!selectedPreviews || selectedPreviews.length === 0) {
        throw new Error('No previews selected for deletion');
      }

      // First, let's check if we can read the previews we're trying to delete
      const { data: previewsToDelete, error: readError } = await supabase
        .from('article_previews')
        .select('*')
        .in('id', selectedPreviews);

      console.log('🔴 Previews to delete:', previewsToDelete);
      console.log('🔴 Read error:', readError);

      if (readError) {
        console.error('🔴 Error reading previews before deletion:', readError);
        throw new Error(`Cannot read previews: ${readError.message}`);
      }

      if (!previewsToDelete || previewsToDelete.length === 0) {
        throw new Error('No previews found with the selected IDs');
      }

      // Now try to delete
      console.log('🔴 Attempting to delete previews...');
      const { error, count } = await supabase
        .from('article_previews')
        .delete({ count: 'exact' })
        .in('id', selectedPreviews);

      console.log('🔴 Delete result - error:', error, 'count:', count);

      if (error) {
        console.error('🔴 Error deleting selected previews:', error);
        throw error;
      }

      console.log(`🔴 Successfully deleted ${count} previews out of ${selectedPreviews.length} selected`);

      showSuccessToast(
        "Selected Previews Deleted",
        `Successfully deleted ${count || selectedPreviews.length} selected article preview${selectedPreviews.length > 1 ? 's' : ''}.`
      );

      // Clear selection and reload previews
      setSelectedPreviews([]);
      setIsSelectAllActive(false);
      await loadPreviews();
      
      // Refresh the rejected count in the SystemHealthIndicator
      await refreshRejectedCount();
      
    } catch (error) {
      console.error('🔴 Error deleting selected previews:', error);
      showCopyableError(error, "Bulk Delete Previews");
    }
  };

  const handleSelectPreview = (previewId: string) => {
    console.log('Toggling selection for preview:', previewId);
    setSelectedPreviews(prev => {
      const newSelection = prev.includes(previewId) 
        ? prev.filter(id => id !== previewId)
        : [...prev, previewId];
      console.log('Updated selection:', newSelection);
      return newSelection;
    });
  };

  const handleSelectAll = () => {
    const currentPreviews = getCurrentTabPreviews();
    console.log('Select all toggled for tab:', activeTab, 'previews count:', currentPreviews.length);
    
    if (isSelectAllActive) {
      console.log('Deselecting all');
      setSelectedPreviews([]);
      setIsSelectAllActive(false);
    } else {
      const allIds = currentPreviews.map(p => p.id);
      console.log('Selecting all IDs:', allIds);
      setSelectedPreviews(allIds);
      setIsSelectAllActive(true);
    }
  };

  const getCurrentTabPreviews = () => {
    switch (activeTab) {
      case 'processing': return processingPreviews;
      case 'pending': return pendingPreviews;
      case 'approved': return approvedPreviews;
      case 'publishing': return publishingPreviews;
      case 'published': return publishedPreviews;
      case 'rejected': return rejectedPreviews;
      default: return [];
    }
  };

  const handleGenerateFullArticle = async (preview: ArticlePreview) => {
    try {
      console.log('Generating full article for preview:', preview.id);
      
      // Get customer data for usage tracking
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id, user_id, strategy_settings')
        .eq('user_id', preview.user_id)
        .single();

      if (customerError) {
        console.error('Error fetching customer data:', customerError);
      }
      
      // Create the prompt for full article generation
      const prompt = `Generate a comprehensive article based on this preview:

TITLE: ${preview.suggested_title}
SUMMARY: ${preview.summary}
VIDEO: ${preview.video_title}
CHANNEL: Unknown Channel
STRATEGIC VALUE: ${preview.strategic_value}

Please create a full, detailed article that expands on this summary. The article should be at least 800 words and include:

TITLE: [SEO-optimized title]
EXCERPT: [2-3 sentence summary]
CONTENT: [Full article content with proper headings and structure]

Make the content valuable, engaging, and actionable for readers.`;

      // Call the unified-article-generation function
      const { data, error } = await supabase.functions.invoke('unified-article-generation', {
        body: {
          prompt: prompt,
          maxTokens: 3000,
          temperature: 0.7,
          language: (customer?.strategy_settings as any)?.language || 'English',
          isFullArticle: true,
          userId: preview.user_id,
          customerId: customer?.id,
          contentId: preview.id,
          videoData: {
            title: preview.video_title,
            url: preview.video_url,
            channel: 'Unknown Channel'
          }
        }
      });

      if (error) {
        console.error('Article generation error:', error);
        throw error;
      }

      console.log('Article generation response:', data);

      if (data?.success && data?.content) {
        // Parse the generated content to extract title, excerpt, and content
        const content = data.content;
        let title = preview.suggested_title;
        let excerpt = preview.summary;
        let articleContent = content;

        // Try to extract structured content if present
        const titleMatch = content.match(/TITLE:\s*(.+?)(?:\n|EXCERPT:|$)/i);
        const excerptMatch = content.match(/EXCERPT:\s*(.+?)(?:\n|CONTENT:|$)/i);
        const contentMatch = content.match(/CONTENT:\s*([\s\S]+?)$/i);

        if (titleMatch) title = titleMatch[1].trim();
        if (excerptMatch) excerpt = excerptMatch[1].trim();
        if (contentMatch) articleContent = contentMatch[1].trim();

        // Get customer ID for the user
        const { data: customer } = await supabase
          .from('customers')
          .select('id')
          .eq('user_id', userId)
          .single();

        if (!customer) {
          throw new Error('Customer not found');
        }

        // Create the full article in the articles table
        const { data: articleData, error: articleError } = await supabase
          .from('articles')
          .insert({
            customer_id: customer.id,
            title: title,
            excerpt: excerpt,
            content: articleContent,
            status: 'pending',
            // channel_name not supported in current schema
            video_id: preview.video_id,
            source_channel_id: null // We don't have this info from previews
          })
          .select()
          .single();

        if (articleError) {
          console.error('Error creating article:', articleError);
          throw articleError;
        }

        // Update the preview with the generation_article_id
        await supabase
          .from('article_previews')
          .update({ generation_article_id: articleData.id })
          .eq('id', preview.id);

        showSuccessToast(
          "Article Generated Successfully",
          `Full article "${title}" has been created.`
        );
      } else {
        throw new Error('Failed to generate article content');
      }

      // Reload previews to show updated status
      await loadPreviews();
      
    } catch (error) {
      console.error('Error generating full article:', error);
      showCopyableError(error, "Article Generation");
    }
  };

  // Filter function for search
  const filterPreviews = (previewList: ArticlePreview[]) => {
    if (!searchQuery.trim()) return previewList;
    
    const query = searchQuery.toLowerCase();
    return previewList.filter(preview => 
      preview.suggested_title.toLowerCase().includes(query) ||
      preview.summary.toLowerCase().includes(query) ||
      preview.video_title?.toLowerCase().includes(query) ||
      'unknown channel'.toLowerCase().includes(query) ||
      preview.strategic_value?.toLowerCase().includes(query)
    );
  };

  const processingPreviews = filterPreviews(previews.filter(p => p.status === 'generating'));
  const pendingPreviews = filterPreviews(previews.filter(p => p.status === 'pending'));
  const approvedPreviews = filterPreviews(previews.filter(p => p.status === 'approved'));
  const publishingPreviews = filterPreviews(previews.filter(p => p.status === 'completed'));
  const publishedPreviews = filterPreviews(previews.filter(p => p.status === 'published'));
  const rejectedPreviews = filterPreviews(previews.filter(p => p.status === 'rejected'));

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-6 h-6 animate-spin text-blue-400 mr-2" />
        <span className="text-gray-400">Loading previews...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Article Previews</h2>
          <p className="text-gray-300">
            Review and approve article previews before full generation
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* View Toggle */}
          <div className="flex items-center bg-white/5 rounded-lg p-1">
            <Button
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('list')}
              className={viewMode === 'list' 
                ? 'bg-blue-600 text-white' 
                : 'text-gray-400 hover:text-white hover:bg-white/10'
              }
            >
              <List className="w-4 h-4 mr-1" />
              List
            </Button>
            <Button
              variant={viewMode === 'grid' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('grid')}
              className={viewMode === 'grid' 
                ? 'bg-blue-600 text-white' 
                : 'text-gray-400 hover:text-white hover:bg-white/10'
              }
            >
              <Grid3X3 className="w-4 h-4 mr-1" />
              Grid
            </Button>
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={loadPreviews}
            disabled={loading}
            className="border-white/20 text-white hover:bg-white/10"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Statistics Cards - Now Clickable Tabs */}
      <div className="grid grid-cols-6 gap-4">
        <div 
          onClick={() => setActiveTab('processing')}
          className={`cursor-pointer transition-all duration-200 rounded-lg p-4 border ${
            activeTab === 'processing' 
              ? 'bg-slate-500/20 border-slate-500/40 shadow-lg transform scale-105' 
              : 'bg-slate-500/10 border-slate-500/20 hover:bg-slate-500/15 hover:border-slate-500/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Processing Queue</p>
              <p className="text-white text-2xl font-bold">{processingPreviews.length}</p>
            </div>
            <FileText className="w-8 h-8 text-slate-400" />
          </div>
        </div>
        <div 
          onClick={() => setActiveTab('pending')}
          className={`cursor-pointer transition-all duration-200 rounded-lg p-4 border ${
            activeTab === 'pending' 
              ? 'bg-yellow-500/20 border-yellow-500/40 shadow-lg transform scale-105' 
              : 'bg-yellow-500/10 border-yellow-500/20 hover:bg-yellow-500/15 hover:border-yellow-500/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-400 text-sm font-medium">Pending Review</p>
              <p className="text-white text-2xl font-bold">{pendingPreviews.length}</p>
            </div>
            <Clock className="w-8 h-8 text-yellow-400" />
          </div>
        </div>
        <div 
          onClick={() => setActiveTab('approved')}
          className={`cursor-pointer transition-all duration-200 rounded-lg p-4 border ${
            activeTab === 'approved' 
              ? 'bg-green-500/20 border-green-500/40 shadow-lg transform scale-105' 
              : 'bg-green-500/10 border-green-500/20 hover:bg-green-500/15 hover:border-green-500/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-400 text-sm font-medium">Approved</p>
              <p className="text-white text-2xl font-bold">{approvedPreviews.length}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-400" />
          </div>
        </div>
        <div 
          onClick={() => setActiveTab('publishing')}
          className={`cursor-pointer transition-all duration-200 rounded-lg p-4 border ${
            activeTab === 'publishing' 
              ? 'bg-indigo-500/20 border-indigo-500/40 shadow-lg transform scale-105' 
              : 'bg-indigo-500/10 border-indigo-500/20 hover:bg-indigo-500/15 hover:border-indigo-500/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-indigo-400 text-sm font-medium">Publishing Queue</p>
              <p className="text-white text-2xl font-bold">{publishingPreviews.length}</p>
            </div>
            <Rocket className="w-8 h-8 text-indigo-400" />
          </div>
        </div>
        <div 
          onClick={() => setActiveTab('published')}
          className={`cursor-pointer transition-all duration-200 rounded-lg p-4 border ${
            activeTab === 'published' 
              ? 'bg-emerald-500/20 border-emerald-500/40 shadow-lg transform scale-105' 
              : 'bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/15 hover:border-emerald-500/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-emerald-400 text-sm font-medium">Recently Published</p>
              <p className="text-white text-2xl font-bold">{publishedPreviews.length}</p>
            </div>
            <BookOpen className="w-8 h-8 text-emerald-400" />
          </div>
        </div>
        <div 
          onClick={() => setActiveTab('rejected')}
          className={`cursor-pointer transition-all duration-200 rounded-lg p-4 border relative ${
            activeTab === 'rejected' 
              ? 'bg-red-500/20 border-red-500/40 shadow-lg transform scale-105' 
              : 'bg-red-500/10 border-red-500/20 hover:bg-red-500/15 hover:border-red-500/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-400 text-sm font-medium">Rejected</p>
              <p className="text-white text-2xl font-bold">{rejectedPreviews.length}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-red-400 border-red-400">
                Saved Tokens
              </Badge>
              {rejectedPreviews.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteAllRejected();
                  }}
                  className="h-6 w-6 p-0 text-red-400 hover:text-red-300 hover:bg-red-600/20"
                  title="Delete all rejected previews"
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      {previews.length > 0 && (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            type="text"
            placeholder="Search article previews (title, summary, video, channel)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-white/5 border-white/20 text-white placeholder-gray-400 focus:bg-white/10 focus:border-blue-400"
          />
          {searchQuery && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
            >
              ✕
            </Button>
          )}
        </div>
      )}

      {/* Bulk Actions Bar */}
      {getCurrentTabPreviews().length > 0 && selectedPreviews.length > 0 && (
        <div className="flex items-center justify-between bg-white/5 border border-white/20 rounded-lg p-4">
          <div className="flex items-center gap-4">
            {viewMode === 'list' && (
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={isSelectAllActive}
                  onCheckedChange={handleSelectAll}
                  className="border-white/40 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                />
                <span className="text-white text-sm">
                  Select All ({getCurrentTabPreviews().length})
                </span>
              </div>
            )}
            {selectedPreviews.length > 0 && (
              <Badge variant="outline" className="text-blue-400 border-blue-400">
                {selectedPreviews.length} selected
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                console.log('Bulk delete clicked with selection:', selectedPreviews);
                if (selectedPreviews.length === 0) {
                  showErrorToast(
                    "No Selection",
                    "Please select articles using the checkboxes first."
                  );
                  return;
                }
                handleBulkDelete();
              }}
              className="border-red-400/50 text-red-400 hover:bg-red-600/20 hover:border-red-400"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete Selected ({selectedPreviews.length})
            </Button>
          </div>
        </div>
      )}

      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent>
          {previews.length === 0 ? (
            <div className="text-center py-12">
              <AlertCircle className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-white text-lg font-medium mb-2">No Article Previews Yet</h3>
              <p className="text-gray-400 mb-4">
                Generate some article previews from your YouTube content to get started.
              </p>
              <Button
                onClick={generatePreviewsFromVideos}
                disabled={generatingPreviews}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {generatingPreviews ? (
                  <>
                    <Clock className="w-4 h-4 mr-2 animate-spin" />
                    Analyzing channels... Results coming soon!
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 mr-2" />
                    Generate Your First Previews
                  </>
                )}
              </Button>
            </div>
          ) : (
            <div className="mt-6">
              {/* Content based on active tab */}
              {activeTab === 'processing' && (
                <div className="space-y-4">
                  {processingPreviews.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                      <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No processing previews</p>
                    </div>
                   ) : viewMode === 'list' ? (
                     <div className="space-y-3">
                       {processingPreviews.map((preview) => (
                         <div key={preview.id} className="flex items-center gap-3">
                           <Checkbox
                             checked={selectedPreviews.includes(preview.id)}
                             onCheckedChange={() => handleSelectPreview(preview.id)}
                             className="border-white/40 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                           />
                           <div className="flex-1">
                             <ArticlePreviewListItem
                               preview={preview}
                               onPreviewUpdate={loadPreviews}
                               onGenerateFullArticle={handleGenerateFullArticle}
                             />
                           </div>
                         </div>
                       ))}
                     </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 3xl:grid-cols-6 4xl:grid-cols-7 5xl:grid-cols-8 gap-4">
                      {processingPreviews.map((preview) => (
                        <ArticlePreviewCard
                          key={preview.id}
                          preview={preview}
                          onPreviewUpdate={loadPreviews}
                          onGenerateFullArticle={handleGenerateFullArticle}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'pending' && (
                <div className="space-y-4">
                  {/* Generate Previews Button - Only shown in Pending Review tab */}
                  <div className="flex justify-center">
                    <Button
                      onClick={generatePreviewsFromVideos}
                      disabled={generatingPreviews}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                      size="lg"
                    >
                      {generatingPreviews ? (
                        <>
                          <Clock className="w-4 h-4 mr-2 animate-spin" />
                          Analyzing channels... Results coming soon!
                        </>
                      ) : (
                        <>
                          <Zap className="w-4 h-4 mr-2" />
                          Generate Previews
                        </>
                      )}
                    </Button>
                    
                    {/* Pause Button - only visible during generation */}
                    {generatingPreviews && (
                      <Button
                        onClick={pausePreviewGeneration}
                        variant="destructive"
                        className="bg-red-600 hover:bg-red-700 text-white ml-3"
                        size="lg"
                      >
                        <Pause className="w-4 h-4 mr-2" />
                        Pause
                      </Button>
                    )}
                  </div>

                  {pendingPreviews.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                      <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No pending previews</p>
                    </div>
                   ) : viewMode === 'list' ? (
                     <div className="space-y-3">
                       {pendingPreviews.map((preview) => (
                         <div key={preview.id} className="flex items-center gap-3">
                           <Checkbox
                             checked={selectedPreviews.includes(preview.id)}
                             onCheckedChange={() => handleSelectPreview(preview.id)}
                             className="border-white/40 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                           />
                           <div className="flex-1">
                             <ArticlePreviewListItem
                               preview={preview}
                               onPreviewUpdate={loadPreviews}
                               onGenerateFullArticle={handleGenerateFullArticle}
                             />
                           </div>
                         </div>
                       ))}
                     </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 3xl:grid-cols-6 4xl:grid-cols-7 5xl:grid-cols-8 gap-4">
                      {pendingPreviews.map((preview) => (
                        <ArticlePreviewCard
                          key={preview.id}
                          preview={preview}
                          onPreviewUpdate={loadPreviews}
                          onGenerateFullArticle={handleGenerateFullArticle}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'approved' && (
                <div className="space-y-6">
                  
                  {approvedPreviews.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                      <CheckCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No approved previews</p>
                    </div>
                   ) : viewMode === 'list' ? (
                     <div className="space-y-3">
                       {approvedPreviews.map((preview) => (
                         <div key={preview.id} className="flex items-center gap-3">
                           <Checkbox
                             checked={selectedPreviews.includes(preview.id)}
                             onCheckedChange={() => handleSelectPreview(preview.id)}
                             className="border-white/40 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                           />
                           <div className="flex-1">
                             <ArticlePreviewListItem
                               preview={preview}
                               onPreviewUpdate={loadPreviews}
                               onGenerateFullArticle={handleGenerateFullArticle}
                             />
                           </div>
                         </div>
                       ))}
                     </div>
                   ) : (
                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                       {approvedPreviews.map((preview) => (
                         <div key={preview.id} className="relative">
                           <div className="absolute top-2 left-2 z-10">
                             <Checkbox
                               checked={selectedPreviews.includes(preview.id)}
                               onCheckedChange={() => handleSelectPreview(preview.id)}
                               className="border-white/40 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 bg-black/50 backdrop-blur-sm"
                             />
                           </div>
                           <ArticlePreviewCard
                             key={preview.id}
                             preview={preview}
                             onPreviewUpdate={loadPreviews}
                             onGenerateFullArticle={handleGenerateFullArticle}
                           />
                         </div>
                       ))}
                     </div>
                  )}
                </div>
              )}

              {activeTab === 'publishing' && (
                <div className="space-y-4">
                  {publishingPreviews.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                      <Rocket className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No publishing previews</p>
                    </div>
                   ) : viewMode === 'list' ? (
                     <div className="space-y-3">
                       {publishingPreviews.map((preview) => (
                         <div key={preview.id} className="flex items-center gap-3">
                           <Checkbox
                             checked={selectedPreviews.includes(preview.id)}
                             onCheckedChange={() => handleSelectPreview(preview.id)}
                             className="border-white/40 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                           />
                           <div className="flex-1">
                             <ArticlePreviewListItem
                               preview={preview}
                               onPreviewUpdate={loadPreviews}
                               onGenerateFullArticle={handleGenerateFullArticle}
                             />
                           </div>
                         </div>
                       ))}
                     </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {publishingPreviews.map((preview) => (
                        <ArticlePreviewCard
                          key={preview.id}
                          preview={preview}
                          onPreviewUpdate={loadPreviews}
                          onGenerateFullArticle={handleGenerateFullArticle}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'published' && (
                <div className="space-y-4">
                  {publishedPreviews.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                      <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No published previews</p>
                    </div>
                   ) : viewMode === 'list' ? (
                     <div className="space-y-3">
                       {publishedPreviews.map((preview) => (
                         <div key={preview.id} className="flex items-center gap-3">
                           <Checkbox
                             checked={selectedPreviews.includes(preview.id)}
                             onCheckedChange={() => handleSelectPreview(preview.id)}
                             className="border-white/40 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                           />
                           <div className="flex-1">
                             <ArticlePreviewListItem
                               preview={preview}
                               onPreviewUpdate={loadPreviews}
                               onGenerateFullArticle={handleGenerateFullArticle}
                             />
                           </div>
                         </div>
                       ))}
                     </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {publishedPreviews.map((preview) => (
                        <ArticlePreviewCard
                          key={preview.id}
                          preview={preview}
                          onPreviewUpdate={loadPreviews}
                          onGenerateFullArticle={handleGenerateFullArticle}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'rejected' && (
                <div className="space-y-4">
                  {rejectedPreviews.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                      <AlertCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No rejected previews</p>
                    </div>
                   ) : viewMode === 'list' ? (
                     <div className="space-y-3">
                       {rejectedPreviews.map((preview) => (
                         <div key={preview.id} className="flex items-center gap-3">
                           <Checkbox
                             checked={selectedPreviews.includes(preview.id)}
                             onCheckedChange={() => handleSelectPreview(preview.id)}
                             className="border-white/40 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                           />
                           <div className="flex-1">
                             <ArticlePreviewListItem
                               preview={preview}
                               onPreviewUpdate={loadPreviews}
                               onGenerateFullArticle={handleGenerateFullArticle}
                             />
                           </div>
                         </div>
                       ))}
                     </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {rejectedPreviews.map((preview) => (
                        <ArticlePreviewCard
                          key={preview.id}
                          preview={preview}
                          onPreviewUpdate={loadPreviews}
                          onGenerateFullArticle={handleGenerateFullArticle}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ArticlePreviewManager;