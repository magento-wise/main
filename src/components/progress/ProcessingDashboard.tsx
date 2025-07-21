
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import ProgressTracker from './ProgressTracker';
import { Clock, CheckCircle, AlertCircle, FileText, RefreshCw } from 'lucide-react';
import { useArticlePipeline } from '@/hooks/useArticlePipeline';
import { Button } from '@/components/ui/button';
import { ScriptSummarySection } from '@/components/content-dashboard/ScriptSummarySection';
import { toast } from '@/hooks/use-toast';

interface Article {
  id: string;
  title: string;
  status: string;
  created_at: string;
  customer_id: string;
  workflow_stage?: string;
  content?: string;
  summary?: string;
  strategic_value?: string;
  video_id?: string;
  video_title?: string;
  channel_name?: string;
  video_duration?: string;
  preview_id?: string;
}

interface ProcessingStats {
  pending: number;
  processing: number;
  completed: number;
  error: number;
}

const ProcessingDashboard: React.FC = () => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [stats, setStats] = useState<ProcessingStats>({
    pending: 0,
    processing: 0,
    completed: 0,
    error: 0
  });
  const [activeTab, setActiveTab] = useState('processing');
  const [isLoading, setIsLoading] = useState(true);
  const [processingActions, setProcessingActions] = useState<Set<string>>(new Set());
  const pipeline = useArticlePipeline(() => fetchArticles());

  const fetchArticles = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!customer) return;

      console.log('Processing items found:', 'Fetching...');

      // Fetch both articles and previews with proper joins
      const [{ data: articlesData, error: articlesError }, { data: previewsData, error: previewsError }] = await Promise.all([
        // Get articles with video info and preview data
        supabase
          .from('articles_with_video_info')
          .select(`
            id,
            title,
            status,
            workflow_stage,
            created_at,
            customer_id,
            content,
            video_id,
            video_title,
            video_url,
            preview_summary,
            strategic_value,
            preview_id
          `)
          .eq('customer_id', customer.id)
          .not('status', 'eq', 'rejected')
          .order('created_at', { ascending: false }),
        
        // Get pending previews not yet linked to articles  
        supabase
          .from('article_previews')
          .select(`
            id,
            suggested_title,
            status,
            video_id,
            channel_name,
            video_duration,
            summary,
            strategic_value,
            created_at,
            generation_article_id
          `)
          .eq('user_id', user.id)
          .eq('status', 'pending')
          .is('generation_article_id', null)
          .order('created_at', { ascending: false })
      ]);

      if (articlesError) throw articlesError;
      if (previewsError) throw previewsError;

      // Combine and transform data
      const allItems: Article[] = [];

      // Add pending previews to processing stage
      previewsData?.forEach(preview => {
        allItems.push({
          id: preview.id,
          title: preview.suggested_title,
          status: 'pending',
          workflow_stage: 'processing',
          created_at: preview.created_at,
          customer_id: customer.id,
          summary: preview.summary,
          strategic_value: preview.strategic_value,
          video_id: preview.video_id,
          video_title: preview.suggested_title, // Use suggested_title as video_title fallback
          channel_name: preview.channel_name,
          video_duration: preview.video_duration
        });
      });

      // Add articles in various stages
      articlesData?.forEach(article => {
        allItems.push({
          id: article.id,
          title: article.title,
          status: article.status,
          workflow_stage: article.workflow_stage,
          created_at: article.created_at,
          customer_id: article.customer_id,
          content: article.content,
          summary: article.preview_summary,
          strategic_value: article.strategic_value,
          video_id: article.video_id,
          video_title: article.video_title,
          channel_name: null, // Not available in articles_with_video_info
          preview_id: article.preview_id
        });
      });

      console.log('Processing items found:', allItems.length, allItems);

      setArticles(allItems);

      // Calculate stats based on workflow stages
      const newStats = {
        pending: 0,
        processing: 0,
        completed: 0,
        error: 0
      };

      allItems.forEach((article) => {
        switch (article.workflow_stage) {
          case 'queued_for_generation':
          case 'generating_full_article':
            newStats.processing++;
            break;
          case 'published':
            newStats.completed++;
            break;
          case 'rejected':
          case 'error':
            newStats.error++;
            break;
          default:
            if (article.status === 'pending') newStats.pending++;
            else newStats.processing++;
        }
      });

      setStats(newStats);
    } catch (error) {
      console.error('Error fetching articles:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchArticles();
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case 'processing':
        return <FileText className="w-4 h-4 text-blue-500" />;
      case 'published':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      default:
        return <AlertCircle className="w-4 h-4 text-red-500" />;
    }
  };

  // Action handlers for buttons
  const handleAction = async (action: string, itemId: string) => {
    setProcessingActions(prev => new Set([...prev, itemId]));
    
    try {
      const item = articles.find(a => a.id === itemId);
      
      if (!item) {
        throw new Error('Item not found');
      }

      switch (action) {
        case 'approve':
          if (item.summary && !item.content) {
            // This is a preview - approve for generation
            await pipeline.approveForGeneration(itemId);
            toast({
              title: 'Preview Approved',
              description: 'Article generation started.',
              duration: 3000
            });
          } else {
            // This is an article - approve for next stage
            await pipeline.approveArticle(itemId);
            toast({
              title: 'Article Approved',
              description: 'Article moved to next stage.',
              duration: 3000
            });
          }
          break;
          
        case 'reject':
          await pipeline.rejectArticle(itemId);
          toast({
            title: 'Item Rejected',
            description: 'Item removed from workflow.',
            duration: 3000
          });
          break;
          
        case 'approve_banner':
          await pipeline.approveBanner(itemId);
          break;
          
        case 'publish':
          await pipeline.publishArticle(itemId);
          break;
          
        default:
          console.log('Action not implemented:', action);
      }
    } catch (error) {
      console.error('Action failed:', error);
      toast({
        title: 'Action Failed',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'destructive'
      });
    } finally {
      setProcessingActions(prev => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    }
  };

  const filterArticlesByStatus = (status: string) => {
    switch (status) {
      case 'processing':
        return articles.filter(a => 
          a.status === 'pending' || 
          a.workflow_stage === 'queued_for_generation' ||
          a.workflow_stage === 'generating_full_article' ||
          (a.summary && !a.content) // Previews
        );
      case 'completed':
        return articles.filter(a => a.status === 'published' || a.workflow_stage === 'published');
      case 'all':
      default:
        return articles;
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Clock className="w-5 h-5 text-yellow-500" />
              <div>
                <p className="text-sm font-medium text-gray-600">In Queue</p>
                <p className="text-2xl font-bold">{stats.pending}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <FileText className="w-5 h-5 text-blue-500" />
              <div>
                <p className="text-sm font-medium text-gray-600">Processing</p>
                <p className="text-2xl font-bold">{stats.processing}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <div>
                <p className="text-sm font-medium text-gray-600">Completed</p>
                <p className="text-2xl font-bold">{stats.completed}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 text-red-500" />
              <div>
                <p className="text-sm font-medium text-gray-600">Errors</p>
                <p className="text-2xl font-bold">{stats.error}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Article Progress Tracking */}
      <Card>
        <CardHeader>
          <CardTitle>Article Progress</CardTitle>
          <CardDescription>
            Track your articles through the production pipeline
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="processing">Processing ({stats.pending + stats.processing})</TabsTrigger>
              <TabsTrigger value="completed">Completed ({stats.completed})</TabsTrigger>
              <TabsTrigger value="all">All Articles ({articles.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="processing" className="mt-6">
              <div className="space-y-4">
                {filterArticlesByStatus('processing').length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No articles currently processing
                  </div>
                ) : (
                  filterArticlesByStatus('processing').map((article) => (
                    <Card key={article.id} className="border border-white/10">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <h4 className="font-semibold text-lg mb-2">{article.title}</h4>
                            
                            {/* Video metadata */}
                            {(article.channel_name || article.video_duration) && (
                              <div className="text-sm text-gray-400 mb-3 flex flex-wrap gap-3">
                                {article.channel_name && (
                                  <span className="flex items-center gap-1">
                                    📺 {article.channel_name}
                                  </span>
                                )}
                                {article.video_duration && (
                                  <span className="flex items-center gap-1">
                                    ⏱️ {article.video_duration}
                                  </span>
                                )}
                                <span className="flex items-center gap-1">
                                  🔍 {new Date(article.created_at).toLocaleDateString()}
                                </span>
                              </div>
                            )}

                            {/* Strategic value */}
                            {article.strategic_value && (
                              <div className="mb-3">
                                <p className="text-sm font-medium text-blue-400 mb-1">Strategic Value:</p>
                                <p className="text-sm text-gray-300">{article.strategic_value}</p>
                              </div>
                            )}

                            {/* Script Summary Section */}
                            <ScriptSummarySection summary={article.summary} />
                          </div>
                          
                          <div className="flex items-center gap-2 ml-4">
                            {processingActions.has(article.id) && (
                              <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-400/30 text-xs">
                                🟡 Processing
                              </Badge>
                            )}
                            <Badge variant="outline" className="border-white/20 text-white text-xs">
                              {getStatusIcon(article.status || article.workflow_stage || 'pending')}
                            </Badge>
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex gap-2 flex-wrap">
                          {article.summary && !article.content ? (
                            // Preview actions
                            <>
                              <Button 
                                size="sm" 
                                onClick={() => handleAction('approve', article.id)} 
                                disabled={processingActions.has(article.id)}
                                className="bg-green-600 hover:bg-green-700 text-white"
                              >
                                {processingActions.has(article.id) ? (
                                  <>
                                    <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                                    Generating...
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle className="w-4 h-4 mr-1" />
                                    Approve & Generate
                                  </>
                                )}
                              </Button>
                              <Button 
                                size="sm" 
                                variant="outline" 
                                onClick={() => handleAction('reject', article.id)}
                                disabled={processingActions.has(article.id)}
                                className="text-red-400 border-red-400/30 hover:bg-red-500/10"
                              >
                                Reject
                              </Button>
                            </>
                          ) : (
                            // Article in generation queue
                            <Badge variant="secondary" className="bg-blue-100 text-blue-800 border-blue-200 px-3 py-1">
                              🤖 Generating Article...
                            </Badge>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>

            <TabsContent value="completed" className="mt-6">
              <div className="space-y-4">
                {filterArticlesByStatus('completed').length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No completed articles yet
                  </div>
                ) : (
                  filterArticlesByStatus('completed').map((article) => (
                    <div key={article.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        {getStatusIcon(article.status)}
                        <div>
                          <h4 className="font-medium">{article.title}</h4>
                          <p className="text-sm text-gray-500">
                            Completed {new Date(article.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <Badge variant="default">Published</Badge>
                    </div>
                  ))
                )}
              </div>
            </TabsContent>

            <TabsContent value="all" className="mt-6">
              <div className="space-y-4">
                {articles.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No articles found
                  </div>
                ) : (
                  articles.map((article) => (
                    <div key={article.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        {getStatusIcon(article.status)}
                        <div>
                          <h4 className="font-medium">{article.title}</h4>
                          <p className="text-sm text-gray-500">
                            Created {new Date(article.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <Badge variant={article.status === 'published' ? 'default' : 'secondary'}>
                        {article.status}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProcessingDashboard;
