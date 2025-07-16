import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { 
  Search, 
  Filter, 
  Eye, 
  Edit, 
  Trash2, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  XCircle, 
  Star, 
  Calendar, 
  Globe, 
  Users, 
  TrendingUp, 
  FileText, 
  RefreshCw, 
  Settings, 
  Zap, 
  Plus, 
  ChevronDown, 
  ChevronUp, 
  ArrowRight, 
  PlayCircle, 
  Pause,
  Send,
  Image,
  BookOpen,
  Target,
  Sparkles,
  GitBranch,
  Loader2,
  Activity,
  Calendar as CalendarIcon,
  BarChart3,
  MessageCircle,
  Hash,
  Clock3,
  Calendar as CalendarIcon2,
  Database,
  Cpu,
  Wifi,
  Shield,
  CheckCircle2,
  XCircle2,
  AlertTriangle,
  Info,
  Lightbulb,
  Wand2,
  Trophy,
  Gauge,
  ThumbsUp,
  ThumbsDown,
  Calendar as CalendarIcon3,
  Download,
  Upload,
  Archive,
  Bookmark,
  Tag,
  MapPin,
  Link,
  ExternalLink,
  Copy,
  Share,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Monitor,
  Smartphone,
  Tablet,
  PenTool,
  Palette,
  Type,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  Italic,
  Underline,
  List,
  Grid,
  Layout,
  Sidebar,
  Menu,
  X,
  Home,
  User,
  Mail,
  Phone,
  Lock,
  Unlock,
  Key,
  Shield as Shield2,
  Save,
  Folder,
  FolderOpen,
  File,
  FileText as FileText2,
  Image as Image2,
  Music,
  Video,
  Mic,
  Camera,
  Printer,
  Server,
  Cloud,
  CloudUpload,
  CloudDownload,
  Wifi as Wifi2,
  Bluetooth,
  Battery,
  Power,
  Plug,
  Cog,
  Tool,
  Wrench,
  Hammer,
  Scissors,
  Paperclip,
  Pin,
  Flag,
  Bell,
  BellOff,
  Heart,
  HeartHandshake,
  Smile,
  Frown,
  Meh,
  Thumbs
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useOwnerConfig } from "@/hooks/useOwnerConfig";
import { useCustomerData } from "@/hooks/useCustomerData";
import { useYouTubeAnalytics } from "@/hooks/useYouTubeAnalytics";
import { useArticleBannerGeneration } from "@/hooks/useArticleBannerGeneration";
import { useRealtimeData } from "@/hooks/useRealtimeData";
import { ArticleBannerPreview } from "@/components/articles/ArticleBannerPreview";
import { MonitoringStrip } from "@/components/dashboard/MonitoringStrip";
import { SystemHealthIndicator } from "@/components/dashboard/SystemHealthIndicator";
import { HeaderRegenerateBanner } from "@/components/dashboard/HeaderRegenerateBanner";
import { PublishingModal } from "@/components/dashboard/PublishingModal";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Article {
  id: string;
  title: string;
  url: string;
  banner_url: string;
  created_at: string;
  stage: string;
  owner_id: string;
  channel_id: string;
  scheduled_time: string;
  status: string;
  error_message: string | null;
  priority: number;
  tags: string[];
}

interface Channel {
  id: string;
  name: string;
  type: string;
  owner_id: string;
  created_at: string;
  config: any;
}

const stageColors: { [key: string]: { mainBg: string; cardBg: string; text: string } } = {
  "banner-approval": {
    mainBg: "bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900",
    cardBg: "bg-blue-800",
    text: "text-blue-100",
  },
  "publishing-queue": {
    mainBg: "bg-gradient-to-br from-green-900 via-green-800 to-green-900",
    cardBg: "bg-green-800",
    text: "text-green-100",
  },
  "published": {
    mainBg: "bg-gradient-to-br from-purple-900 via-purple-800 to-purple-900",
    cardBg: "bg-purple-800",
    text: "text-purple-100",
  },
  "failed": {
    mainBg: "bg-gradient-to-br from-red-900 via-red-800 to-red-900",
    cardBg: "bg-red-800",
    text: "text-red-100",
  },
};

const AuthorityDashboard = () => {
  const {
    user
  } = useAuth();
  const navigate = useNavigate();
  
  // Banner generation hook
  const { generateBannerForArticle, generatingArticles } = useArticleBannerGeneration({
    onSuccess: (articleId, bannerUrl) => {
      toast({
        title: "Banner Generated Successfully",
        description: "The banner has been generated and is ready for review.",
        variant: "default"
      });
    },
    onError: (error) => {
      toast({
        title: "Banner Generation Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const [articles, setArticles] = useState<Article[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [activeStage, setActiveStage] = useState<string>("banner-approval");
  const [isPublishingModalOpen, setIsPublishingModalOpen] = useState<boolean>(false);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [removeConfirmItem, setRemoveConfirmItem] = useState<Article | null>(null);
  const [isRegenerating, setIsRegenerating] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [sortBy, setSortBy] = useState<'priority' | 'scheduled_time'>('priority');

  const { ownerConfig, isLoading: isOwnerConfigLoading, error: ownerConfigError } = useOwnerConfig();
  const { customerData, isLoading: isCustomerDataLoading, error: customerDataError } = useCustomerData();
  const { youtubeAnalytics, isLoading: isYouTubeAnalyticsLoading, error: youTubeAnalyticsError } = useYouTubeAnalytics();
  const { realtimeData, isLoading: isRealtimeDataLoading, error: realtimeDataError } = useRealtimeData();

  const userName = customerData?.name || user?.email || "User";

  useEffect(() => {
    const fetchArticles = async () => {
      if (!user?.id) return;

      try {
        let query = supabase
          .from('articles')
          .select('*')
          .eq('owner_id', user.id);

        if (activeStage) {
          query = query.eq('stage', activeStage);
        }

        if (sortBy === 'priority') {
          query = query.order('priority', { ascending: sortOrder === 'asc' });
        } else if (sortBy === 'scheduled_time') {
          query = query.order('scheduled_time', { ascending: sortOrder === 'asc' });
        }

        const { data, error } = await query;

        if (error) {
          console.error("Error fetching articles:", error);
          toast({
            title: "Error fetching articles",
            description: error.message,
            variant: "destructive"
          });
        }

        if (data) {
          setArticles(data);
        }
      } catch (error: any) {
        console.error("Error fetching articles:", error.message);
        toast({
          title: "Error fetching articles",
          description: error.message,
          variant: "destructive"
        });
      }
    };

    fetchArticles();
  }, [user?.id, activeStage, sortOrder, sortBy]);

  useEffect(() => {
    const fetchChannels = async () => {
      if (!user?.id) return;

      try {
        const { data, error } = await supabase
          .from('channels')
          .select('*')
          .eq('owner_id', user.id);

        if (error) {
          console.error("Error fetching channels:", error);
          toast({
            title: "Error fetching channels",
            description: error.message,
            variant: "destructive"
          });
        }

        if (data) {
          setChannels(data);
        }
      } catch (error: any) {
        console.error("Error fetching channels:", error.message);
        toast({
          title: "Error fetching channels",
          description: error.message,
          variant: "destructive"
        });
      }
    };

    fetchChannels();
  }, [user?.id]);

  const handlePublishArticle = (article: Article) => {
    setSelectedArticle(article);
    setIsPublishingModalOpen(true);
  };

  const handleClosePublishingModal = () => {
    setSelectedArticle(null);
    setIsPublishingModalOpen(false);
  };

  const handleStageChange = (stage: string) => {
    setActiveStage(stage);
  };

  const filteredArticles = articles.filter(article =>
    article.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleRegenerateBanner = async (articleId: string) => {
    setIsRegenerating(true);
    try {
      await generateBannerForArticle(articleId);
    } catch (error: any) {
      console.error("Error regenerating banner:", error);
      toast({
        title: "Error Regenerating Banner",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleRemoveFromQueue = (article: Article) => {
    setRemoveConfirmItem(article);
  };

  const confirmRemoveFromQueue = async () => {
    if (!removeConfirmItem) return;

    try {
      const { error } = await supabase
        .from('articles')
        .update({ stage: 'banner-approval' })
        .eq('id', removeConfirmItem.id);

      if (error) {
        console.error("Error removing from queue:", error);
        toast({
          title: "Error Removing from Queue",
          description: error.message,
          variant: "destructive"
        });
      } else {
        toast({
          title: "Article Removed",
          description: "The article has been moved back to the banner approval stage.",
          variant: "default"
        });
        setArticles(articles.map(article =>
          article.id === removeConfirmItem.id ? { ...article, stage: 'banner-approval' } : article
        ));
      }
    } catch (error: any) {
      console.error("Error removing from queue:", error.message);
      toast({
        title: "Error Removing from Queue",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setRemoveConfirmItem(null);
    }
  };

  
  const loading = isOwnerConfigLoading || isCustomerDataLoading || isYouTubeAnalyticsLoading;
  const realtimeLoading = isRealtimeDataLoading;

  if (loading || realtimeLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-400 border-t-transparent mx-auto mb-4"></div>
          <p className="text-xl text-white font-semibold">Loading Dashboard...</p>
        </div>
      </div>
    );
  }
  
  return (
    <TooltipProvider>
      <div className={`min-h-screen transition-all duration-300 p-6 ${stageColors[activeStage]?.mainBg || 'bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900'}`}>
        <div className="max-w-[1440px] mx-auto space-y-6">
          
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">Content Dashboard</h1>
              <p className="text-xl text-blue-100">Welcome back, {userName}</p>
            </div>
            <div className="flex items-center gap-4">
              <SystemHealthIndicator />
              <HeaderRegenerateBanner onRegenerate={() => window.location.reload()} />
              <Button onClick={() => navigate('/dashboard')} className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold">
                <Eye className="w-5 h-5 mr-2" />
                Review Articles
              </Button>
              <Button onClick={() => navigate('/channels')} variant="outline" className="border-blue-400/50 text-blue-300 hover:bg-blue-500/20">
                <Zap className="w-5 h-5 mr-2" />
                Manage Channels
              </Button>
            </div>
          </div>

          {/* Stats Overview - Pipeline Status Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className={`${stageColors["banner-approval"]?.cardBg} ${stageColors["banner-approval"]?.text}`}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Banner Approval
                  <Sparkles className="w-5 h-5" />
                </CardTitle>
                <CardDescription>Articles awaiting banner approval</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{articles.filter(article => article.stage === "banner-approval").length}</div>
              </CardContent>
            </Card>

            <Card className={`${stageColors["publishing-queue"]?.cardBg} ${stageColors["publishing-queue"]?.text}`}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Publishing Queue
                  <Clock className="w-5 h-5" />
                </CardTitle>
                <CardDescription>Articles scheduled for publishing</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{articles.filter(article => article.stage === "publishing-queue").length}</div>
              </CardContent>
            </Card>

            <Card className={`${stageColors["published"]?.cardBg} ${stageColors["published"]?.text}`}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Published
                  <CheckCircle className="w-5 h-5" />
                </CardTitle>
                <CardDescription>Articles successfully published</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{articles.filter(article => article.stage === "published").length}</div>
              </CardContent>
            </Card>

            <Card className={`${stageColors["failed"]?.cardBg} ${stageColors["failed"]?.text}`}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Failed
                  <AlertCircle className="w-5 h-5" />
                </CardTitle>
                <CardDescription>Articles that failed to publish</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{articles.filter(article => article.stage === "failed").length}</div>
              </CardContent>
            </Card>
          </div>
          
          {/* System Monitoring Strip */}
          <MonitoringStrip />

          {/* Content Sections */}
          <Tabs defaultValue="banner-approval" className="space-y-4" onValueChange={handleStageChange}>
            <TabsList className="bg-blue-900/20 rounded-lg p-1">
              <TabsTrigger value="banner-approval" className="data-[state=active]:bg-blue-500 data-[state=active]:text-white">Banner Approval</TabsTrigger>
              <TabsTrigger value="publishing-queue" className="data-[state=active]:bg-green-500 data-[state=active]:text-white">Publishing Queue</TabsTrigger>
              <TabsTrigger value="published" className="data-[state=active]:bg-purple-500 data-[state=active]:text-white">Published</TabsTrigger>
              <TabsTrigger value="failed" className="data-[state=active]:bg-red-500 data-[state=active]:text-white">Failed</TabsTrigger>
            </TabsList>
            <TabsContent value="banner-approval">
              <div className="flex items-center justify-between mb-4">
                <Input
                  type="text"
                  placeholder="Search articles..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="max-w-md"
                />
                <div className="flex items-center space-x-2">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'priority' | 'scheduled_time')}
                    className="bg-blue-900/50 text-white rounded-md p-2"
                  >
                    <option value="priority">Priority</option>
                    <option value="scheduled_time">Scheduled Time</option>
                  </select>
                  <select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
                    className="bg-blue-900/50 text-white rounded-md p-2"
                  >
                    <option value="asc">Ascending</option>
                    <option value="desc">Descending</option>
                  </select>
                </div>
              </div>
              <ScrollArea className="rounded-md border bg-popover text-popover-foreground w-full">
                {filteredArticles.filter(article => article.stage === "banner-approval").length === 0 ? (
                  <div className="p-4 text-center text-gray-500">No articles awaiting banner approval.</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
                    {filteredArticles.filter(article => article.stage === "banner-approval").map(article => (
                      <Card key={article.id} className="bg-blue-800 text-blue-100">
                        <CardHeader>
                          <CardTitle>{article.title}</CardTitle>
                          <CardDescription>Created at: {new Date(article.created_at).toLocaleDateString()}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <ArticleBannerPreview bannerUrl={article.banner_url} articleTitle={article.title} />
                          <div className="flex items-center space-x-2">
                            <Button onClick={() => handleRegenerateBanner(article.id)} disabled={generatingArticles.includes(article.id)} variant="outline" className="border-blue-400/50 text-blue-300 hover:bg-blue-500/20">
                              {generatingArticles.includes(article.id) ? (
                                <>
                                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  Regenerating...
                                </>
                              ) : (
                                <>
                                  <RefreshCw className="w-4 h-4 mr-2" />
                                  Regenerate Banner
                                </>
                              )}
                            </Button>
                            <Button onClick={() => handlePublishArticle(article)} className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold">
                              <Send className="w-4 h-4 mr-2" />
                              Publish
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </TabsContent>

            <TabsContent value="publishing-queue">
              <div className="flex items-center justify-between mb-4">
                <Input
                  type="text"
                  placeholder="Search articles..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="max-w-md"
                />
                <div className="flex items-center space-x-2">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'priority' | 'scheduled_time')}
                    className="bg-green-900/50 text-white rounded-md p-2"
                  >
                    <option value="priority">Priority</option>
                    <option value="scheduled_time">Scheduled Time</option>
                  </select>
                  <select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
                    className="bg-green-900/50 text-white rounded-md p-2"
                  >
                    <option value="asc">Ascending</option>
                    <option value="desc">Descending</option>
                  </select>
                </div>
              </div>
              <ScrollArea className="rounded-md border bg-popover text-popover-foreground w-full">
                {filteredArticles.filter(article => article.stage === "publishing-queue").length === 0 ? (
                  <div className="p-4 text-center text-gray-500">No articles in the publishing queue.</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
                    {filteredArticles.filter(article => article.stage === "publishing-queue").map(article => (
                      <Card key={article.id} className="bg-green-800 text-green-100">
                        <CardHeader>
                          <CardTitle>{article.title}</CardTitle>
                          <CardDescription>Scheduled for: {new Date(article.scheduled_time).toLocaleString()}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <p>Priority: {article.priority}</p>
                          <div className="flex items-center space-x-2">
                            <Button onClick={() => handleRemoveFromQueue(article)} variant="outline" className="border-red-400/50 text-red-300 hover:bg-red-500/20">
                              <Trash2 className="w-4 h-4 mr-2" />
                              Remove from Queue
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </TabsContent>

            <TabsContent value="published">
              <div className="flex items-center justify-between mb-4">
                <Input
                  type="text"
                  placeholder="Search articles..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="max-w-md"
                />
                <div className="flex items-center space-x-2">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'priority' | 'scheduled_time')}
                    className="bg-purple-900/50 text-white rounded-md p-2"
                  >
                    <option value="priority">Priority</option>
                    <option value="scheduled_time">Scheduled Time</option>
                  </select>
                  <select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
                    className="bg-purple-900/50 text-white rounded-md p-2"
                  >
                    <option value="asc">Ascending</option>
                    <option value="desc">Descending</option>
                  </select>
                </div>
              </div>
              <ScrollArea className="rounded-md border bg-popover text-popover-foreground w-full">
                {filteredArticles.filter(article => article.stage === "published").length === 0 ? (
                  <div className="p-4 text-center text-gray-500">No published articles.</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
                    {filteredArticles.filter(article => article.stage === "published").map(article => (
                      <Card key={article.id} className="bg-purple-800 text-purple-100">
                        <CardHeader>
                          <CardTitle>{article.title}</CardTitle>
                          <CardDescription>Published on: {new Date(article.scheduled_time).toLocaleString()}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <a href={article.url} target="_blank" rel="noopener noreferrer" className="text-blue-300 hover:underline">
                            View Article
                          </a>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </TabsContent>

            <TabsContent value="failed">
              <div className="flex items-center justify-between mb-4">
                <Input
                  type="text"
                  placeholder="Search articles..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="max-w-md"
                />
                <div className="flex items-center space-x-2">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'priority' | 'scheduled_time')}
                    className="bg-red-900/50 text-white rounded-md p-2"
                  >
                    <option value="priority">Priority</option>
                    <option value="scheduled_time">Scheduled Time</option>
                  </select>
                  <select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
                    className="bg-red-900/50 text-white rounded-md p-2"
                  >
                    <option value="asc">Ascending</option>
                    <option value="desc">Descending</option>
                  </select>
                </div>
              </div>
              <ScrollArea className="rounded-md border bg-popover text-popover-foreground w-full">
                {filteredArticles.filter(article => article.stage === "failed").length === 0 ? (
                  <div className="p-4 text-center text-gray-500">No failed articles.</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
                    {filteredArticles.filter(article => article.stage === "failed").map(article => (
                      <Card key={article.id} className="bg-red-800 text-red-100">
                        <CardHeader>
                          <CardTitle>{article.title}</CardTitle>
                          <CardDescription>Failed on: {new Date(article.scheduled_time).toLocaleString()}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <p>Error: {article.error_message || "Unknown"}</p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </TabsContent>
          </Tabs>

          {/* Publishing Modal */}
          <PublishingModal
            isOpen={isPublishingModalOpen}
            onClose={handleClosePublishingModal}
            article={selectedArticle}
            channels={channels}
            onPublish={() => {
              // Refresh articles after publishing
              handleClosePublishingModal();
            }}
          />

          {/* Remove from Queue Confirmation Dialog */}
          <AlertDialog open={!!removeConfirmItem} onOpenChange={() => setRemoveConfirmItem(null)}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Remove from Publishing Queue</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to remove this article from the publishing queue? It will be moved back to the banner approval stage.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={confirmRemoveFromQueue}>
                  Remove
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </TooltipProvider>
  );
};

export default AuthorityDashboard;
