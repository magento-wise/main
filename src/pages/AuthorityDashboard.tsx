import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { 
  Search, 
  Eye, 
  Trash2, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Sparkles,
  RefreshCw, 
  Zap, 
  Send,
  Loader2
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { SystemHealthIndicator } from "@/components/dashboard/SystemHealthIndicator";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

// Using the actual database types from the schema
type ArticleRow = {
  id: string;
  title: string;
  content: string | null;
  excerpt: string | null;
  featured_image_url: string | null;
  created_at: string | null;
  status: string | null;
  workflow_stage: string | null;
  customer_id: string;
  published_at: string | null;
  scheduled_publish_at: string | null;
  final_approval_at: string | null;
};

type YoutubeChannelRow = {
  id: string;
  channel_name: string;
  channel_id: string;
  customer_id: string;
  created_at: string | null;
};

const stageColors: { [key: string]: { mainBg: string; cardBg: string; text: string } } = {
  "draft": {
    mainBg: "bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900",
    cardBg: "bg-blue-800",
    text: "text-blue-100",
  },
  "final": {
    mainBg: "bg-gradient-to-br from-green-900 via-green-800 to-green-900",
    cardBg: "bg-green-800",
    text: "text-green-100",
  },
  "queue": {
    mainBg: "bg-gradient-to-br from-yellow-900 via-yellow-800 to-yellow-900",
    cardBg: "bg-yellow-800",
    text: "text-yellow-100",
  },
  "published": {
    mainBg: "bg-gradient-to-br from-purple-900 via-purple-800 to-purple-900",
    cardBg: "bg-purple-800",
    text: "text-purple-100",
  },
};

const AuthorityDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [articles, setArticles] = useState<ArticleRow[]>([]);
  const [channels, setChannels] = useState<YoutubeChannelRow[]>([]);
  const [activeStage, setActiveStage] = useState<string>("draft");
  const [removeConfirmItem, setRemoveConfirmItem] = useState<ArticleRow | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const userName = user?.email || "User";

  useEffect(() => {
    const fetchData = async () => {
      if (!user?.id) return;

      try {
        setLoading(true);
        
        // Fetch articles from the actual database
        const { data: articlesData, error: articlesError } = await supabase
          .from('articles')
          .select('*')
          .order('created_at', { ascending: false });

        if (articlesError) {
          console.error("Error fetching articles:", articlesError);
          toast({
            title: "Error fetching articles",
            description: articlesError.message,
          });
        } else {
          setArticles(articlesData || []);
        }

        // Fetch YouTube channels from the actual database
        const { data: channelsData, error: channelsError } = await supabase
          .from('youtube_channels')
          .select('*')
          .order('created_at', { ascending: false });

        if (channelsError) {
          console.error("Error fetching channels:", channelsError);
          toast({
            title: "Error fetching channels", 
            description: channelsError.message,
          });
        } else {
          setChannels(channelsData || []);
        }
      } catch (error: any) {
        console.error("Error fetching data:", error.message);
        toast({
          title: "Error fetching data",
          description: error.message,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user?.id, toast]);

  const handleStageChange = (stage: string) => {
    setActiveStage(stage);
  };

  const filteredArticles = articles.filter(article =>
    article.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getArticlesByStage = (stage: string) => {
    return filteredArticles.filter(article => article.workflow_stage === stage);
  };

  const handleRemoveFromQueue = (article: ArticleRow) => {
    setRemoveConfirmItem(article);
  };

  const confirmRemoveFromQueue = async () => {
    if (!removeConfirmItem) return;

    try {
      const { error } = await supabase
        .from('articles')
        .update({ workflow_stage: 'draft' })
        .eq('id', removeConfirmItem.id);

      if (error) {
        console.error("Error removing from queue:", error);
        toast({
          title: "Error Removing from Queue",
          description: error.message,
        });
      } else {
        toast({
          title: "Article Removed",
          description: "The article has been moved back to draft stage.",
        });
        setArticles(articles.map(article =>
          article.id === removeConfirmItem.id 
            ? { ...article, workflow_stage: 'draft' } 
            : article
        ));
      }
    } catch (error: any) {
      console.error("Error removing from queue:", error.message);
      toast({
        title: "Error Removing from Queue",
        description: error.message,
      });
    } finally {
      setRemoveConfirmItem(null);
    }
  };

  if (loading) {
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
              <h1 className="text-4xl font-bold text-white mb-2">Authority Dashboard</h1>
              <p className="text-xl text-blue-100">Welcome back, {userName}</p>
            </div>
            <div className="flex items-center gap-4">
              <SystemHealthIndicator />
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

          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className={`${stageColors["draft"]?.cardBg} ${stageColors["draft"]?.text}`}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Draft Articles
                  <Sparkles className="w-5 h-5" />
                </CardTitle>
                <CardDescription>Articles in draft stage</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{getArticlesByStage("draft").length}</div>
              </CardContent>
            </Card>

            <Card className={`${stageColors["final"]?.cardBg} ${stageColors["final"]?.text}`}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Final Approval
                  <CheckCircle className="w-5 h-5" />
                </CardTitle>
                <CardDescription>Articles awaiting final approval</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{getArticlesByStage("final").length}</div>
              </CardContent>
            </Card>

            <Card className={`${stageColors["queue"]?.cardBg} ${stageColors["queue"]?.text}`}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Publishing Queue
                  <Clock className="w-5 h-5" />
                </CardTitle>
                <CardDescription>Articles scheduled for publishing</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{getArticlesByStage("queue").length}</div>
              </CardContent>
            </Card>

            <Card className={`${stageColors["published"]?.cardBg} ${stageColors["published"]?.text}`}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Published
                  <CheckCircle className="w-5 h-5" />
                </CardTitle>
                <CardDescription>Successfully published articles</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{getArticlesByStage("published").length}</div>
              </CardContent>
            </Card>
          </div>

          {/* Content Sections */}
          <Tabs defaultValue="draft" className="space-y-4" onValueChange={handleStageChange}>
            <TabsList className="bg-blue-900/20 rounded-lg p-1">
              <TabsTrigger value="draft" className="data-[state=active]:bg-blue-500 data-[state=active]:text-white">Draft</TabsTrigger>
              <TabsTrigger value="final" className="data-[state=active]:bg-green-500 data-[state=active]:text-white">Final Approval</TabsTrigger>
              <TabsTrigger value="queue" className="data-[state=active]:bg-yellow-500 data-[state=active]:text-white">Publishing Queue</TabsTrigger>
              <TabsTrigger value="published" className="data-[state=active]:bg-purple-500 data-[state=active]:text-white">Published</TabsTrigger>
            </TabsList>

            {/* Search */}
            <div className="flex items-center justify-between mb-4">
              <Input
                type="text"
                placeholder="Search articles..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-md"
              />
            </div>

            <TabsContent value="draft">
              <ScrollArea className="rounded-md border bg-popover text-popover-foreground w-full">
                {getArticlesByStage("draft").length === 0 ? (
                  <div className="p-4 text-center text-gray-500">No draft articles.</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
                    {getArticlesByStage("draft").map(article => (
                      <Card key={article.id} className="bg-blue-800 text-blue-100">
                        <CardHeader>
                          <CardTitle>{article.title}</CardTitle>
                          <CardDescription>
                            Created: {article.created_at ? new Date(article.created_at).toLocaleDateString() : 'Unknown'}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          {article.excerpt && <p className="text-sm">{article.excerpt}</p>}
                          <div className="flex items-center space-x-2">
                            <Button variant="outline" className="border-blue-400/50 text-blue-300 hover:bg-blue-500/20">
                              <Eye className="w-4 h-4 mr-2" />
                              Review
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </TabsContent>

            <TabsContent value="final">
              <ScrollArea className="rounded-md border bg-popover text-popover-foreground w-full">
                {getArticlesByStage("final").length === 0 ? (
                  <div className="p-4 text-center text-gray-500">No articles awaiting final approval.</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
                    {getArticlesByStage("final").map(article => (
                      <Card key={article.id} className="bg-green-800 text-green-100">
                        <CardHeader>
                          <CardTitle>{article.title}</CardTitle>
                          <CardDescription>
                            Created: {article.created_at ? new Date(article.created_at).toLocaleDateString() : 'Unknown'}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          {article.excerpt && <p className="text-sm">{article.excerpt}</p>}
                          <div className="flex items-center space-x-2">
                            <Button variant="outline" className="border-green-400/50 text-green-300 hover:bg-green-500/20">
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Approve
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </TabsContent>

            <TabsContent value="queue">
              <ScrollArea className="rounded-md border bg-popover text-popover-foreground w-full">
                {getArticlesByStage("queue").length === 0 ? (
                  <div className="p-4 text-center text-gray-500">No articles in publishing queue.</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
                    {getArticlesByStage("queue").map(article => (
                      <Card key={article.id} className="bg-yellow-800 text-yellow-100">
                        <CardHeader>
                          <CardTitle>{article.title}</CardTitle>
                          <CardDescription>
                            Scheduled: {article.scheduled_publish_at ? new Date(article.scheduled_publish_at).toLocaleString() : 'Not scheduled'}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          {article.excerpt && <p className="text-sm">{article.excerpt}</p>}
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
              <ScrollArea className="rounded-md border bg-popover text-popover-foreground w-full">
                {getArticlesByStage("published").length === 0 ? (
                  <div className="p-4 text-center text-gray-500">No published articles.</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
                    {getArticlesByStage("published").map(article => (
                      <Card key={article.id} className="bg-purple-800 text-purple-100">
                        <CardHeader>
                          <CardTitle>{article.title}</CardTitle>
                          <CardDescription>
                            Published: {article.published_at ? new Date(article.published_at).toLocaleString() : 'Unknown'}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          {article.excerpt && <p className="text-sm">{article.excerpt}</p>}
                          <div className="flex items-center space-x-2">
                            <Button variant="outline" className="border-purple-400/50 text-purple-300 hover:bg-purple-500/20">
                              <Eye className="w-4 h-4 mr-2" />
                              View Article
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </TabsContent>
          </Tabs>

          {/* Remove from Queue Confirmation Dialog */}
          <AlertDialog open={!!removeConfirmItem} onOpenChange={() => setRemoveConfirmItem(null)}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Remove from Publishing Queue</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to remove this article from the publishing queue? It will be moved back to the draft stage.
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