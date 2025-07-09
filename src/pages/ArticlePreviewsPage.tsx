import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  Clock, 
  Eye, 
  CheckCircle2, 
  XCircle, 
  FileText, 
  RefreshCw,
  CheckSquare,
  Square,
  Search,
  Edit3,
  Trash2,
  PlayCircle,
  User,
  Calendar,
  Send
} from 'lucide-react';
import { PublishingControls } from '@/components/publishing/PublishingControls';

interface ArticlePreview {
  id: string;
  user_id: string;
  video_id: string;
  channel_name?: string;
  video_title?: string;
  video_url?: string;
  suggested_title: string;
  summary: string;
  strategic_value: string;
  strategic_fit?: string;
  status: string;
  client_feedback?: string;
  created_at: string;
  updated_at: string;
  approved_at?: string;
  article_id?: string;
  video_duration?: string;
}

interface FullArticle {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  status: string;
  channel_name?: string;
  video_id?: string;
  created_at: string;
  updated_at?: string;
  customer_id: string;
}

const ArticlePreviewsPage = () => {
  const { user, loading: authLoading } = useAuth();
  const [previews, setPreviews] = useState<ArticlePreview[]>([]);
  const [fullArticles, setFullArticles] = useState<FullArticle[]>([]);
  const [publishingQueueArticles, setPublishingQueueArticles] = useState<FullArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [refreshInterval, setRefreshInterval] = useState<NodeJS.Timeout | null>(null);
  const [activeStage, setActiveStage] = useState<string>('pending');

  // Status mapping as requested
  const statusMapping = {
    pending_preview: "Preview pending review",
    approved_preview: "Approved preview", 
    rejected: "Rejected preview",
    awaiting_full_article_review: "Full article generated, waiting for user preview",
    ready_to_publish: "User approved full article",
    editing_required: "User requested edits"
  };

  // Stage color mapping
  const stageColors = {
    pending: { 
      bg: 'bg-gradient-to-br from-orange-800/5 to-amber-900/5', 
      border: 'border-orange-400', 
      text: 'text-orange-400',
      card: 'border-orange-400/50 bg-orange-500/10',
      active: 'bg-orange-500/20 border-orange-500'
    },
    approved: { 
      bg: 'bg-gradient-to-br from-green-800/5 to-emerald-900/5', 
      border: 'border-green-400', 
      text: 'text-green-400',
      card: 'border-green-400/50 bg-green-500/10',
      active: 'bg-green-500/20 border-green-500'
    },
    rejected: { 
      bg: 'bg-gradient-to-br from-red-800/5 to-rose-900/5', 
      border: 'border-red-400', 
      text: 'text-red-400',
      card: 'border-red-400/50 bg-red-500/10',
      active: 'bg-red-500/20 border-red-500'
    },
    awaiting: { 
      bg: 'bg-gradient-to-br from-purple-800/5 to-indigo-900/5', 
      border: 'border-purple-400', 
      text: 'text-purple-400',
      card: 'border-purple-400/50 bg-purple-500/10',
      active: 'bg-purple-500/20 border-purple-500'
    },
    ready: { 
      bg: 'bg-gradient-to-br from-cyan-800/5 to-blue-900/5', 
      border: 'border-cyan-400', 
      text: 'text-cyan-400',
      card: 'border-cyan-400/50 bg-cyan-500/10',
      active: 'bg-cyan-500/20 border-cyan-500'
    },
    publishing: { 
      bg: 'bg-gradient-to-br from-blue-800/5 to-indigo-900/5', 
      border: 'border-blue-400', 
      text: 'text-blue-400',
      card: 'border-blue-400/50 bg-blue-500/10',
      active: 'bg-blue-500/20 border-blue-500'
    }
  };

  const getSearchPlaceholder = () => {
    const placeholders = {
      pending: "Search pending articles...",
      approved: "Search approved articles...",
      rejected: "Search rejected articles...",
      awaiting: "Search awaiting articles...",
      ready: "Search ready articles...",
      publishing: "Search publishing articles..."
    };
    return placeholders[activeStage] || "Search articles...";
  };

  useEffect(() => {
    if (user) {
      loadData();
      
      // Set up auto-refresh every 15 seconds
      const interval = setInterval(() => {
        loadData();
      }, 15000);
      
      setRefreshInterval(interval);
      
      return () => {
        if (interval) clearInterval(interval);
      };
    }
  }, [user]);

  const loadData = async () => {
    if (!user) return;

    try {
      // Load article previews
      const { data: previewData, error: previewError } = await supabase
        .from('article_previews')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (previewError) throw previewError;

      // Load full articles awaiting review
      const { data: customerData } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (customerData) {
        const { data: articleData, error: articleError } = await supabase
          .from('articles')
          .select('*')
          .eq('customer_id', customerData.id)
          .eq('status', 'awaiting_full_article_review')
          .order('created_at', { ascending: false });

        if (articleError) throw articleError;
        setFullArticles((articleData || []).map(article => ({
          ...article,
          updated_at: (article as any).updated_at || article.created_at
        })));

        // Load publishing queue articles
        const { data: publishingData, error: publishingError } = await supabase
          .from('articles')
          .select('*')
          .eq('customer_id', customerData.id)
          .eq('status', 'ready_to_publish')
          .order('created_at', { ascending: false });

        if (publishingError) throw publishingError;
        setPublishingQueueArticles((publishingData || []).map(article => ({
          ...article,
          updated_at: (article as any).updated_at || article.created_at
        })));
      }

      setPreviews((previewData || []).map(preview => ({
        ...preview,
        updated_at: (preview as any).updated_at || preview.created_at
      })));
      setLastUpdated(new Date());
      
    } catch (error) {
      console.error('Error loading data:', error);
      toast({
        title: "Error",
        description: "Failed to load article previews",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApprovePreview = async (previewId: string) => {
    try {
      const { error } = await supabase
        .from('article_previews')
        .update({ 
          status: 'awaiting_full_article_review',
          approved_at: new Date().toISOString()
        })
        .eq('id', previewId);

      if (error) throw error;

      toast({
        title: "Preview Approved",
        description: "Article preview moved to full article generation queue"
      });

      loadData();
    } catch (error) {
      console.error('Error approving preview:', error);
      toast({
        title: "Error",
        description: "Failed to approve preview",
        variant: "destructive"
      });
    }
  };

  const handleRejectPreview = async (previewId: string) => {
    try {
      const { error } = await supabase
        .from('article_previews')
        .update({ status: 'rejected' })
        .eq('id', previewId);

      if (error) throw error;

      toast({
        title: "Preview Rejected",
        description: "Article preview has been rejected"
      });

      loadData();
    } catch (error) {
      console.error('Error rejecting preview:', error);
      toast({
        title: "Error",
        description: "Failed to reject preview",
        variant: "destructive"
      });
    }
  };

  const handleApproveFullArticle = async (articleId: string) => {
    try {
      const { error } = await supabase
        .from('articles')
        .update({ status: 'ready_to_publish' })
        .eq('id', articleId);

      if (error) throw error;

      toast({
        title: "Full Article Approved",
        description: "Article is now ready for publishing"
      });

      loadData();
    } catch (error) {
      console.error('Error approving full article:', error);
      toast({
        title: "Error",
        description: "Failed to approve full article",
        variant: "destructive"
      });
    }
  };

  const handleRequestChanges = async (articleId: string) => {
    try {
      const { error } = await supabase
        .from('articles')
        .update({ status: 'editing_required' })
        .eq('id', articleId);

      if (error) throw error;

      toast({
        title: "Changes Requested",
        description: "Article marked for editing"
      });

      loadData();
    } catch (error) {
      console.error('Error requesting changes:', error);
      toast({
        title: "Error",
        description: "Failed to request changes",
        variant: "destructive"
      });
    }
  };

  const handleBulkAction = async (action: 'approve' | 'reject' | 'delete') => {
    if (selectedItems.size === 0) {
      toast({
        title: "No Selection",
        description: "Please select items to perform bulk action",
        variant: "destructive"
      });
      return;
    }

    try {
      const selectedIds = Array.from(selectedItems);
      
      switch (action) {
        case 'approve':
          await supabase
            .from('article_previews')
            .update({ 
              status: 'ready_to_publish',
              approved_at: new Date().toISOString()
            })
            .in('id', selectedIds);
          break;
        case 'reject':
          await supabase
            .from('article_previews')
            .update({ status: 'rejected' })
            .in('id', selectedIds);
          break;
        case 'delete':
          await supabase
            .from('article_previews')
            .delete()
            .in('id', selectedIds);
          break;
      }

      toast({
        title: "Bulk Action Completed",
        description: `Successfully ${action}d ${selectedIds.length} items`
      });

      setSelectedItems(new Set());
      loadData();
    } catch (error) {
      console.error('Error performing bulk action:', error);
      toast({
        title: "Error",
        description: "Failed to perform bulk action",
        variant: "destructive"
      });
    }
  };

  const handleSelectAll = (sectionItems: any[]) => {
    const sectionIds = sectionItems.map(item => item.id);
    const allSelected = sectionIds.every(id => selectedItems.has(id));
    
    if (allSelected) {
      // Deselect all in this section
      setSelectedItems(prev => {
        const newSet = new Set(prev);
        sectionIds.forEach(id => newSet.delete(id));
        return newSet;
      });
    } else {
      // Select all in this section
      setSelectedItems(prev => {
        const newSet = new Set(prev);
        sectionIds.forEach(id => newSet.add(id));
        return newSet;
      });
    }
  };

  const handleSelectItem = (itemId: string) => {
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  };

  const filterItems = (items: any[]) => {
    if (!searchQuery.trim()) return items;
    
    const query = searchQuery.toLowerCase();
    return items.filter(item => 
      item.title?.toLowerCase().includes(query) ||
      item.suggested_title?.toLowerCase().includes(query) ||
      item.summary?.toLowerCase().includes(query) ||
      item.channel_name?.toLowerCase().includes(query) ||
      item.video_title?.toLowerCase().includes(query)
    );
  };

  const renderPreviewCard = (preview: ArticlePreview, stage?: string) => (
    <Card key={preview.id} className={`bg-white/5 border-white/10 transition-all duration-200 ${stage ? stageColors[stage]?.card : ''}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <Checkbox
              checked={selectedItems.has(preview.id)}
              onCheckedChange={() => handleSelectItem(preview.id)}
            />
            <div className="flex-1 min-w-0">
              <h3 className="font-medium text-white text-sm mb-1 line-clamp-2">
                {preview.suggested_title}
              </h3>
              <div className="flex items-center gap-2 text-xs text-white/60">
                <User className="w-3 h-3" />
                <span>{preview.channel_name}</span>
                {preview.video_duration && (
                  <>
                    <span>•</span>
                    <Clock className="w-3 h-3" />
                    <span>{preview.video_duration}</span>
                  </>
                )}
              </div>
            </div>
          </div>
          <Badge variant="secondary" className="text-xs">
            {statusMapping[preview.status] || preview.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <p className="text-sm text-white/80 mb-3 line-clamp-3">
          {preview.summary}
        </p>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {preview.status === 'pending' && (
              <>
                <Button
                  size="sm"
                  onClick={() => handleApprovePreview(preview.id)}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <CheckCircle2 className="w-4 h-4 mr-1" />
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleRejectPreview(preview.id)}
                  className="border-red-500/50 text-red-400 hover:bg-red-500/20"
                >
                  <XCircle className="w-4 h-4 mr-1" />
                  Reject
                </Button>
              </>
            )}
          </div>
          <div className="text-xs text-white/60">
            {new Date(preview.created_at).toLocaleDateString()}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderFullArticleCard = (article: FullArticle, stage?: string) => (
    <Card key={article.id} className={`bg-white/5 border-white/10 transition-all duration-200 ${stage ? stageColors[stage]?.card : ''}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <Checkbox
              checked={selectedItems.has(article.id)}
              onCheckedChange={() => handleSelectItem(article.id)}
            />
            <div className="flex-1 min-w-0">
              <h3 className="font-medium text-white text-sm mb-1 line-clamp-2">
                {article.title}
              </h3>
              <div className="flex items-center gap-2 text-xs text-white/60">
                <User className="w-3 h-3" />
                <span>{article.channel_name}</span>
                <span>•</span>
                <FileText className="w-3 h-3" />
                <span>Full Article</span>
              </div>
            </div>
          </div>
          <Badge variant="secondary" className="text-xs">
            {statusMapping[article.status] || article.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <p className="text-sm text-white/80 mb-3 line-clamp-3">
          {article.excerpt}
        </p>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => handleApproveFullArticle(article.id)}
              className="bg-green-600 hover:bg-green-700"
            >
              <CheckCircle2 className="w-4 h-4 mr-1" />
              Approve Full Article
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleRequestChanges(article.id)}
              className="border-orange-500/50 text-orange-400 hover:bg-orange-500/20"
            >
              <Edit3 className="w-4 h-4 mr-1" />
              Request Changes
            </Button>
          </div>
          <div className="text-xs text-white/60">
            {new Date(article.created_at).toLocaleDateString()}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderSection = (title: string, items: any[], icon: React.ReactNode, stage?: string) => {
    const filteredItems = filterItems(items);
    const sectionSelectedCount = filteredItems.filter(item => selectedItems.has(item.id)).length;
    const allSelected = filteredItems.length > 0 && sectionSelectedCount === filteredItems.length;

    return (
      <Card className={`bg-white/5 border-white/10 ${stage ? stageColors[stage]?.card : ''}`}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              {icon}
              {title}
              <Badge variant="secondary" className="ml-2">
                {filteredItems.length}
              </Badge>
            </CardTitle>
            <div className="flex items-center gap-2">
              <Checkbox
                checked={allSelected}
                onCheckedChange={() => handleSelectAll(filteredItems)}
              />
              <span className="text-sm text-white/60">Select All</span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredItems.length === 0 ? (
            <div className="text-center py-8 text-white/60">
              <p>No items in this section</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredItems.map(item => 
                item.suggested_title ? renderPreviewCard(item, stage) : renderFullArticleCard(item, stage)
              )}
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-800 to-blue-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-800 to-blue-900 flex items-center justify-center">
        <div className="text-white text-xl">Please log in to access article previews.</div>
      </div>
    );
  }

  // Filter and organize data
  const pendingPreviews = filterItems(previews.filter(p => p.status === 'pending'));
  const approvedPreviews = filterItems(previews.filter(p => p.status === 'approved'));
  const rejectedPreviews = filterItems(previews.filter(p => p.status === 'rejected'));
  const fullArticlesAwaitingReview = filterItems(fullArticles.filter(a => a.status === 'awaiting_full_article_review'));
  const finalApprovalArticles = filterItems(fullArticles.filter(a => a.status === 'ready_to_publish'));
  const publishingQueueFiltered = filterItems(publishingQueueArticles);

  return (
    <SidebarProvider>
      <div className={`min-h-screen flex w-full transition-all duration-300 ${stageColors[activeStage]?.bg || 'bg-gradient-to-br from-blue-800 to-blue-900'}`}>
        <AppSidebar />
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <header className="h-16 border-b border-white/20 bg-white/10 backdrop-blur-md flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-white" />
              <div>
                <h1 className="text-xl font-bold text-white">Article Previews</h1>
                <p className="text-sm text-white/70">Manage preview, approval, and full article generation</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-sm text-white/60">
                Last updated: {lastUpdated.toLocaleTimeString()}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={loadData}
                className="border-white/20 text-white hover:bg-white/10"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 p-6 space-y-6">
            {/* Stage Filter Boxes */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { key: 'pending', label: 'Pending Review', count: pendingPreviews.length, icon: Eye },
                { key: 'approved', label: 'Approved', count: approvedPreviews.length, icon: CheckCircle2 },
                { key: 'rejected', label: 'Rejected', count: rejectedPreviews.length, icon: XCircle },
                { key: 'awaiting', label: 'Awaiting Review', count: fullArticlesAwaitingReview.length, icon: FileText },
                { key: 'ready', label: 'Final Approval', count: finalApprovalArticles.length, icon: PlayCircle },
                { key: 'publishing', label: 'Publishing Queue', count: publishingQueueFiltered.length, icon: Send }
              ].map((stage) => {
                const IconComponent = stage.icon;
                const isActive = activeStage === stage.key;
                const colors = stageColors[stage.key];
                return (
                  <Card 
                    key={stage.key}
                    className={`cursor-pointer transition-all duration-200 hover:scale-105 ${
                      isActive 
                        ? `${colors.active} shadow-lg` 
                        : 'bg-white/5 border-white/10 hover:bg-white/10'
                    }`}
                    onClick={() => setActiveStage(stage.key)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <IconComponent className={`w-5 h-5 ${isActive ? colors.text : 'text-white/60'}`} />
                        <div>
                          <p className={`text-sm font-medium ${isActive ? colors.text : 'text-white/80'}`}>
                            {stage.label}
                          </p>
                          <p className={`text-2xl font-bold ${isActive ? colors.text : 'text-white'}`}>
                            {stage.count}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Search and Bulk Actions */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 max-w-md">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-4 h-4" />
                  <Input
                    placeholder={getSearchPlaceholder()}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-white/5 border-white/20 text-white placeholder-white/60"
                  />
                </div>
              </div>
              
              {selectedItems.size > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-white/60">
                    {selectedItems.size} selected
                  </span>
                  <Button
                    size="sm"
                    onClick={() => handleBulkAction('approve')}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <CheckCircle2 className="w-4 h-4 mr-1" />
                    Approve Selected
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleBulkAction('reject')}
                    className="border-orange-500/50 text-orange-400 hover:bg-orange-500/20"
                  >
                    <Edit3 className="w-4 h-4 mr-1" />
                    Request Edits
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleBulkAction('delete')}
                    className="border-red-500/50 text-red-400 hover:bg-red-500/20"
                  >
                    <Trash2 className="w-4 h-4 mr-1" />
                    Reject
                  </Button>
                </div>
              )}
            </div>

            {/* Active Stage Content */}
            <div className="opacity-100 transition-opacity duration-200">
              {activeStage === 'pending' && renderSection(
                "Pending Review",
                pendingPreviews,
                <Eye className="w-5 h-5 text-orange-400" />,
                'pending'
              )}
              
              {activeStage === 'approved' && renderSection(
                "Approved Previews", 
                approvedPreviews,
                <CheckCircle2 className="w-5 h-5 text-green-400" />,
                'approved'
              )}
              
              {activeStage === 'rejected' && renderSection(
                "Rejected",
                rejectedPreviews,
                <XCircle className="w-5 h-5 text-red-400" />,
                'rejected'
              )}
              
              {activeStage === 'awaiting' && renderSection(
                "Full Article – Waiting for Preview",
                fullArticlesAwaitingReview,
                <FileText className="w-5 h-5 text-purple-400" />,
                'awaiting'
              )}
              
              {activeStage === 'ready' && renderSection(
                "Final Approval",
                finalApprovalArticles,
                <PlayCircle className="w-5 h-5 text-cyan-400" />,
                'ready'
              )}
              
              {activeStage === 'publishing' && publishingQueueFiltered.length > 0 && (
                <Card className={`bg-white/5 border-white/10 ${stageColors.publishing.card}`}>
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Send className="w-5 h-5 text-blue-400" />
                      Publishing Queue
                      <Badge variant="secondary" className="ml-2">
                        {publishingQueueFiltered.length}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4 mb-6">
                      {publishingQueueFiltered.map(article => renderFullArticleCard(article, 'publishing'))}
                    </div>
                    
                    <div className="border-t border-white/10 pt-6">
                      <PublishingControls
                        userId={user.id}
                        onPublishingModeChange={loadData}
                      />
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default ArticlePreviewsPage;