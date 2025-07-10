
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useCustomerData } from '@/hooks/strategy/useCustomerData';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  Send,
  Zap,
  ArrowRight
} from 'lucide-react';
import { PublishingControls } from '@/components/publishing/PublishingControls';
import ArticlePreviewManager from '@/components/articles/ArticlePreviewManager';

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

const Articles = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { data: customer, isLoading } = useCustomerData(user, loading);
  
  // Unified state management
  const [previews, setPreviews] = useState<ArticlePreview[]>([]);
  const [fullArticles, setFullArticles] = useState<FullArticle[]>([]);
  const [publishingQueueArticles, setPublishingQueueArticles] = useState<FullArticle[]>([]);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [activeTab, setActiveTab] = useState('pending');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Status mapping
  const statusMapping = {
    pending: "Review pending",
    approved: "Approved for generation", 
    rejected: "Rejected",
    processing: "AI generating article",
    generated: "Ready for review",
    published: "Published",
    publishing: "Publishing..."
  };

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user && customer) {
      loadData();
      
      // Auto-refresh every 15 seconds
      const interval = setInterval(() => {
        loadData();
      }, 15000);
      
      return () => clearInterval(interval);
    }
  }, [user, customer, refreshTrigger]);

  const loadData = async () => {
    if (!user || !customer) return;

    try {
      // Load article previews
      const { data: previewData, error: previewError } = await supabase
        .from('article_previews')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (previewError) throw previewError;

      // Load full articles
      const { data: articleData, error: articleError } = await supabase
        .from('articles')
        .select('*')
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false });

      if (articleError) throw articleError;

      setPreviews(previewData || []);
      setFullArticles((articleData || []).filter(a => a.status === 'pending'));
      setPublishingQueueArticles((articleData || []).filter(a => a.status === 'published'));
      setLastUpdated(new Date());
      
    } catch (error) {
      console.error('Error loading data:', error);
      toast({
        title: "Error",
        description: "Failed to load articles",
        variant: "destructive"
      });
    }
  };

  const handleApprovePreview = async (previewId: string) => {
    try {
      const { error } = await supabase
        .from('article_previews')
        .update({ 
          status: 'approved',
          approved_at: new Date().toISOString()
        })
        .eq('id', previewId);

      if (error) throw error;

      toast({
        title: "Preview Approved",
        description: "Article preview approved for generation"
      });

      setRefreshTrigger(prev => prev + 1);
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

      setRefreshTrigger(prev => prev + 1);
    } catch (error) {
      console.error('Error rejecting preview:', error);
      toast({
        title: "Error",
        description: "Failed to reject preview",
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
              status: 'approved',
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
      setRefreshTrigger(prev => prev + 1);
    } catch (error) {
      console.error('Error performing bulk action:', error);
      toast({
        title: "Error",
        description: "Failed to perform bulk action",
        variant: "destructive"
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

  const renderPreviewCard = (preview: ArticlePreview) => (
    <Card key={preview.id} className="bg-white/5 border-white/10 transition-all duration-200 hover:bg-white/10">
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

  if (loading || isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (!customer) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
        <div className="text-center py-12">
          <p className="text-white text-lg">Setting up your account...</p>
          <p className="text-gray-300 mt-2">Please complete your profile setup first.</p>
        </div>
      </div>
    );
  }

  const pendingPreviews = filterItems(previews.filter(p => p.status === 'pending'));
  const approvedPreviews = filterItems(previews.filter(p => p.status === 'approved'));
  const generatedArticles = filterItems(fullArticles);
  const publishedArticles = filterItems(publishingQueueArticles);

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        <main className="flex-1 p-6">
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-white">Article Management</h1>
                <p className="text-gray-300 mt-1">
                  Manage your content pipeline from preview to publication
                </p>
              </div>
              <div className="flex items-center gap-4">
                <Button
                  onClick={() => setRefreshTrigger(prev => prev + 1)}
                  variant="outline"
                  size="sm"
                  className="border-white/20 text-white"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Refresh
                </Button>
                <div className="text-sm text-white/60">
                  Updated: {lastUpdated.toLocaleTimeString()}
                </div>
              </div>
            </div>

            {/* Search and Bulk Actions */}
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardContent className="p-6">
                <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/40 w-4 h-4" />
                    <Input
                      placeholder="Search articles..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 bg-white/10 border-white/20 text-white placeholder:text-white/40"
                    />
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
                        Bulk Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleBulkAction('reject')}
                        className="border-red-500/50 text-red-400 hover:bg-red-500/20"
                      >
                        Bulk Reject
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleBulkAction('delete')}
                        className="border-gray-500/50 text-gray-400 hover:bg-gray-500/20"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Main Content Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              <TabsList className="grid w-full grid-cols-4 bg-white/5 backdrop-blur-md border border-white/10">
                <TabsTrigger value="pending" className="data-[state=active]:bg-orange-500/20 data-[state=active]:text-orange-400">
                  Pending Review ({pendingPreviews.length})
                </TabsTrigger>
                <TabsTrigger value="approved" className="data-[state=active]:bg-green-500/20 data-[state=active]:text-green-400">
                  Approved ({approvedPreviews.length})
                </TabsTrigger>
                <TabsTrigger value="generated" className="data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-400">
                  Generated ({generatedArticles.length})
                </TabsTrigger>
                <TabsTrigger value="published" className="data-[state=active]:bg-purple-500/20 data-[state=active]:text-purple-400">
                  Published ({publishedArticles.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="pending" className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-white">Article Previews Awaiting Review</h2>
                  <ArticlePreviewManager userId={user.id} />
                </div>
                {pendingPreviews.length === 0 ? (
                  <Card className="bg-white/5 border-white/10">
                    <CardContent className="p-8 text-center">
                      <Eye className="w-12 h-12 text-white/40 mx-auto mb-4" />
                      <p className="text-white/60">No pending article previews</p>
                      <p className="text-sm text-white/40 mt-1">Generate new article previews to get started</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {pendingPreviews.map(renderPreviewCard)}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="approved" className="space-y-4">
                <h2 className="text-xl font-semibold text-white">Approved Previews</h2>
                {approvedPreviews.length === 0 ? (
                  <Card className="bg-white/5 border-white/10">
                    <CardContent className="p-8 text-center">
                      <CheckCircle2 className="w-12 h-12 text-white/40 mx-auto mb-4" />
                      <p className="text-white/60">No approved previews</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {approvedPreviews.map(renderPreviewCard)}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="generated" className="space-y-4">
                <h2 className="text-xl font-semibold text-white">Generated Articles</h2>
                {generatedArticles.length === 0 ? (
                  <Card className="bg-white/5 border-white/10">
                    <CardContent className="p-8 text-center">
                      <FileText className="w-12 h-12 text-white/40 mx-auto mb-4" />
                      <p className="text-white/60">No generated articles</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {generatedArticles.map(article => (
                      <Card key={article.id} className="bg-white/5 border-white/10">
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div>
                              <h3 className="font-medium text-white">{article.title}</h3>
                              <p className="text-sm text-white/60 mt-1">{article.channel_name}</p>
                            </div>
                            <Badge variant="secondary">{statusMapping[article.status] || article.status}</Badge>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-white/80 mb-4 line-clamp-3">{article.excerpt}</p>
                          <div className="flex items-center justify-between">
                            <div className="text-xs text-white/60">
                              {new Date(article.created_at).toLocaleDateString()}
                            </div>
                            <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                              <Eye className="w-4 h-4 mr-1" />
                              Review Article
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="published" className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-white">Published Articles</h2>
                  <PublishingControls userId={user.id} />
                </div>
                {publishedArticles.length === 0 ? (
                  <Card className="bg-white/5 border-white/10">
                    <CardContent className="p-8 text-center">
                      <Send className="w-12 h-12 text-white/40 mx-auto mb-4" />
                      <p className="text-white/60">No published articles</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {publishedArticles.map(article => (
                      <Card key={article.id} className="bg-white/5 border-white/10">
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div>
                              <h3 className="font-medium text-white">{article.title}</h3>
                              <p className="text-sm text-white/60 mt-1">{article.channel_name}</p>
                            </div>
                            <Badge variant="secondary" className="bg-green-500/20 text-green-400">
                              Published
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-white/80 mb-4 line-clamp-3">{article.excerpt}</p>
                          <div className="text-xs text-white/60">
                            Published: {new Date(article.created_at).toLocaleDateString()}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
};

export default Articles;
