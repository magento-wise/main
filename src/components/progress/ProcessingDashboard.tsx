
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import ProgressTracker from './ProgressTracker';
import { Clock, CheckCircle, AlertCircle, FileText, RefreshCw } from 'lucide-react';
import { useArticlePipeline } from '@/hooks/useArticlePipeline';
import { useProcessingContext } from '@/contexts/ProcessingContext';
import { Button } from '@/components/ui/button';
import { ScriptSummarySection } from '@/components/content-dashboard/ScriptSummarySection';
import { toast } from '@/hooks/use-toast';
import LoadingIndicator from '@/components/ui/loading-indicator';
import ProcessingOverlay from '@/components/ui/processing-overlay';
import ActionButton from '@/components/ui/action-button';
import ProcessingErrorHandler from '@/components/admin/youtube/ProcessingErrorHandler';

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
  approved_at?: string;
  rejected_at?: string;
}

interface ProcessingStats {
  pending: number;
  processing: number;
  completed: number;
  rejected: number;
}

const ProcessingDashboard: React.FC = () => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [stats, setStats] = useState<ProcessingStats>({
    pending: 0,
    processing: 0,
    completed: 0,
    rejected: 0
  });
  const [activeTab, setActiveTab] = useState('processing');
  const [isLoading, setIsLoading] = useState(true);
  const [tabLoading, setTabLoading] = useState(false);
  const [processingActions, setProcessingActions] = useState<Set<string>>(new Set());
  
  const { addProcessingArticle } = useProcessingContext();
  
  const handleProcessingStart = (id: string, title: string, previewId: string, customerId: string) => {
    addProcessingArticle(id, title, previewId, customerId);
  };
  
  const pipeline = useArticlePipeline(() => fetchArticles(), handleProcessingStart);

  // Handle tab switching with loading state
  const handleTabChange = async (newTab: string) => {
    if (newTab === activeTab) return;
    
    setTabLoading(true);
    setActiveTab(newTab);
    
    // Simulate slight delay for smooth UX
    setTimeout(() => {
      setTabLoading(false);
    }, 400);
  };

  // Function to check if article already exists to prevent re-suggestion
  const checkExistingArticle = async (sourceVideoId: string): Promise<boolean> => {
    if (!sourceVideoId) return false;
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;

      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!customer) return false;

      // Check if article exists with same source_video_id and is approved or rejected
      const { data: existingArticles, error } = await supabase
        .from('articles')
        .select('id, status, source_video_id')
        .eq('customer_id', customer.id)
        .eq('source_video_id', sourceVideoId)
        .in('status', ['approved', 'rejected']);

      if (error) {
        console.error('Error checking existing articles:', error);
        return false;
      }

      // Return true if any existing article found (prevents re-suggestion)
      return existingArticles && existingArticles.length > 0;
    } catch (error) {
      console.error('Error in checkExistingArticle:', error);
      return false;
    }
  };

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

      // Fetch all articles and previews
      const [
        { data: articlesData, error: articlesError }, 
        { data: previewsData, error: previewsError },
        { data: rejectedPreviewsData, error: rejectedPreviewsError }
      ] = await Promise.all([
        // Get all articles with video info and preview data
        supabase
          .from('articles')
          .select(`
            id,
            title,
            status,
            workflow_stage,
            created_at,
            customer_id,
            content,
            video_id,
            preview_id
          `)
          .eq('customer_id', customer.id)
          .order('created_at', { ascending: false }),
        
        // Get only pending previews for processing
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
            approved_at,
            rejected_at,
            generation_article_id
          `)
          .eq('user_id', user.id)
          .eq('status', 'pending')
          .is('generation_article_id', null)
          .order('created_at', { ascending: false }),
          
        // Get rejected previews for statistics only
        supabase
          .from('article_previews')
          .select('id, status, rejected_at')
          .eq('user_id', user.id)
          .eq('status', 'rejected')
      ]);

      if (articlesError) throw articlesError;
      if (previewsError) throw previewsError;
      if (rejectedPreviewsError) throw rejectedPreviewsError;

      // Combine and transform data
      const allItems: Article[] = [];

      // Add previews (only pending ones - exclude rejected/approved that are not linked)
      previewsData?.forEach(preview => {
        // Only add pending previews that haven't been processed yet
        if (preview.status === 'pending' && !preview.generation_article_id) {
          allItems.push({
            id: preview.id,
            title: preview.suggested_title,
            status: preview.status,
            workflow_stage: 'processing', // Always show as processing for pending previews
            created_at: preview.created_at,
            customer_id: customer.id,
            summary: preview.summary,
            strategic_value: preview.strategic_value,
            video_id: preview.video_id,
            video_title: preview.suggested_title,
            channel_name: preview.channel_name,
            video_duration: preview.video_duration,
            approved_at: preview.approved_at,
            rejected_at: preview.rejected_at
          });
        }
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
          summary: '', // Will need to fetch from preview if needed
          strategic_value: '', // Will need to fetch from preview if needed
          video_id: article.video_id,
          video_title: '', // Will need to fetch from videos table if needed
          channel_name: null,
          preview_id: article.preview_id
        });
      });

      // Filter out articles that have already been processed from same source to prevent re-suggestion
      const filteredItems = [];
      for (const item of allItems) {
        if (item.video_id && item.status === 'pending') {
          // This is a pending article - check if we already processed this video
          const hasDuplicate = await checkExistingArticle(item.video_id);
          if (!hasDuplicate) {
            // No duplicate exists - safe to show this pending article
            filteredItems.push(item);
          }
          // If duplicate exists, skip this pending article (prevents re-suggestion)
        } else {
          // This is not a pending article, or doesn't have video_id - include it
          filteredItems.push(item);
        }
      }

      console.log('Processing items found:', filteredItems.length, filteredItems);

      setArticles(filteredItems);

      // Calculate stats based on exact status values
      const newStats = {
        pending: 0,
        processing: 0, // This will represent 'approved' articles 
        completed: 0,
        rejected: 0
      };

      // Count from filtered articles
      filteredItems.forEach((article) => {
        switch (article.status) {
          case 'pending':
            newStats.pending++;
            break;
          case 'approved':
            newStats.processing++; // Using 'processing' field for approved count
            break;
          case 'published':
          case 'completed':
            newStats.completed++;
            break;
          case 'rejected':
            newStats.rejected++;
            break;
          default:
            // Handle edge cases - articles in generation workflow
            if (article.workflow_stage === 'queued_for_generation' || 
                article.workflow_stage === 'generating_full_article') {
              newStats.processing++;
            } else if (article.workflow_stage === 'published') {
              newStats.completed++;
            } else {
              newStats.pending++;
            }
        }
      });
      
      // Add rejected previews to rejected count
      if (rejectedPreviewsData) {
        newStats.rejected += rejectedPreviewsData.length;
      }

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
    console.log('🔍 handleAction called:', { action, itemId });
    
    if (!itemId) {
      console.error('❌ Invalid itemId:', itemId);
      return;
    }
    setProcessingActions(prev => new Set([...prev, itemId]));
    
    try {
      const item = articles.find(a => a.id === itemId);
      
      if (!item) {
        throw new Error('Item not found');
      }

      switch (action) {
        case 'approve':
          if (item.summary && !item.content) {
            // This is a preview - set status to approved with timestamp
            await supabase
              .from('article_previews')
              .update({ 
                status: 'approved',
                approved_at: new Date().toISOString()
              })
              .eq('id', itemId);
            
            // Also update or create corresponding article with source_video_id
            if (item.video_id) {
              await supabase
                .from('articles')
                .update({ 
                  source_video_id: item.video_id,
                  approved_at: new Date().toISOString()
                })
                .eq('preview_id', itemId);
            }
            
            // Then trigger generation through pipeline
            await pipeline.approveForGeneration(itemId);
            
            toast({
              title: 'Preview Approved',
              description: 'Article generation started.',
              duration: 3000
            });
          } else {
            // This is an article - set status to approved with timestamp and ensure source_video_id
            await supabase
              .from('articles')
              .update({ 
                status: 'approved',
                approved_at: new Date().toISOString(),
                source_video_id: item.video_id || null // Ensure source_video_id is populated
              })
              .eq('id', itemId);
            
            toast({
              title: 'Article Approved',
              description: 'Article has been approved.',
              duration: 3000
            });
          }
          break;
          
        case 'reject':
          // Properly identify articles vs previews based on workflow_stage
          // Articles have workflow_stage values like 'queued_for_generation', 'awaiting_final_approval', etc.
          // Previews don't have workflow_stage 
          const isArticle = item.workflow_stage && ['queued_for_generation', 'awaiting_final_approval', 'generating_banner', 'publishing'].includes(item.workflow_stage);
          
          if (isArticle) {
            // This is an article - update articles table with both status and workflow_stage
            console.log('🔄 Rejecting article:', itemId, 'Current workflow_stage:', item.workflow_stage);
            await supabase
              .from('articles')
              .update({ 
                status: 'rejected',
                workflow_stage: 'rejected',
                rejected_at: new Date().toISOString()
              })
              .eq('id', itemId);
            
            toast({
              title: 'Article Rejected',
              description: 'Article removed from queue',
              duration: 3000
            });
            
            // Refresh the articles to update the UI
            fetchArticles();
          } else {
            // This is a preview - update article_previews table
            console.log('🔄 Rejecting preview:', itemId, 'Current status:', item.status);
            await supabase
              .from('article_previews')
              .update({ 
                status: 'rejected',
                rejected_at: new Date().toISOString()
              })
              .eq('id', itemId);
            
            toast({
              title: 'Preview Rejected',
              description: 'Preview removed from queue',
              duration: 3000
            });
            
            // Refresh the articles to update the UI
            fetchArticles();
          }
          break;
          
        case 'publish':
          await pipeline.publishArticle(itemId);
          break;
          
        default:
          console.log('Action not implemented:', action);
      }
      
      // Refresh articles list after successful action
      await fetchArticles();
      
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
        // Show pending articles and articles in generation workflow, BUT exclude rejected ones
        return articles.filter(a => 
          (a.status === 'pending' || a.workflow_stage === 'queued_for_generation') && 
          a.status !== 'rejected' && 
          a.workflow_stage !== 'rejected'
        );
      case 'completed':
        return articles.filter(a => 
          a.status === 'published' || 
          a.status === 'completed' || 
          a.workflow_stage === 'published'
        );
      case 'rejected':
        // Only show rejected articles in Rejected Articles tab
        return articles.filter(a => a.status === 'rejected' || a.workflow_stage === 'rejected');
      case 'approved':
        // Future: Approved articles tab
        return articles.filter(a => a.status === 'approved');
      case 'all':
      default:
        return articles;
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        {/* Loading skeleton for stats */}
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
        
        {/* Loading indicator for main content */}
        <div className="flex items-center justify-center min-h-[400px]">
          <LoadingIndicator 
            variant="default" 
            size="lg" 
            message="Loading articles and processing data..." 
          />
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
                <p className="text-sm font-medium text-gray-600">Rejected</p>
                <p className="text-2xl font-bold">{stats.rejected}</p>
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
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="processing">Processing & Generation ({stats.pending})</TabsTrigger>
              <TabsTrigger value="approved">Approved Articles ({stats.processing})</TabsTrigger>
              <TabsTrigger value="rejected">Rejected Articles ({stats.rejected})</TabsTrigger>
              <TabsTrigger value="completed">Completed ({stats.completed})</TabsTrigger>
              <TabsTrigger value="errors">Error Handling</TabsTrigger>
            </TabsList>

            <TabsContent value="processing" className="mt-6">
              <div className="space-y-4">
                {filterArticlesByStatus('processing').length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No articles currently pending review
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

                        {/* Action buttons - only for pending articles */}
                        <div className="flex gap-2 flex-wrap">
                          {article.status === 'pending' && (
                            article.summary && !article.content ? (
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
                                      Approving...
                                    </>
                                  ) : (
                                    <>
                                      <CheckCircle className="w-4 h-4 mr-1" />
                                      ✅ Approve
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
                                  ❌ Reject
                                </Button>
                              </>
                            ) : (
                              // Article in generation queue
                              <Badge variant="secondary" className="bg-blue-100 text-blue-800 border-blue-200 px-3 py-1">
                                🤖 Generating Article...
                              </Badge>
                            )
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>

            <TabsContent value="approved" className="mt-6">
              <div className="space-y-4">
                {filterArticlesByStatus('approved').length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No approved articles yet
                  </div>
                ) : (
                  filterArticlesByStatus('approved').map((article) => (
                    <Card key={article.id} className="border border-green-200 bg-green-50/50">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <h4 className="font-semibold text-lg mb-2 text-green-900">{article.title}</h4>
                            
                            {/* Video metadata */}
                            {(article.channel_name || article.video_duration) && (
                              <div className="text-sm text-green-600 mb-3 flex flex-wrap gap-3">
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
                                  ✅ Approved on {article.approved_at ? new Date(article.approved_at).toLocaleDateString() : new Date(article.created_at).toLocaleDateString()}
                                </span>
                              </div>
                            )}

                            {/* Strategic value */}
                            {article.strategic_value && (
                              <div className="mb-3">
                                <p className="text-sm font-medium text-green-700 mb-1">Strategic Value:</p>
                                <p className="text-sm text-green-600">{article.strategic_value}</p>
                              </div>
                            )}

                            {/* Script Summary Section */}
                            <div className="text-green-800">
                              <ScriptSummarySection summary={article.summary} />
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2 ml-4">
                            <Badge className="bg-green-100 text-green-800 border-green-200 text-xs">
                              <CheckCircle className="w-3 h-3 mr-1" />
                              Approved
                            </Badge>
                          </div>
                        </div>

                        {/* Approval confirmation - no action buttons for approved articles */}
                        <div className="mt-4 p-3 bg-green-100 rounded-lg">
                          <p className="text-sm text-green-700">
                            <strong>Status:</strong> This article has been approved and is ready for publication.
                            {article.approved_at && (
                              <span className="block mt-1">
                                <strong>Approved on:</strong> {new Date(article.approved_at).toLocaleDateString()} at {new Date(article.approved_at).toLocaleTimeString()}
                              </span>
                            )}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>

            <TabsContent value="rejected" className="mt-6">
              <div className="space-y-4">
                {filterArticlesByStatus('rejected').length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No rejected articles
                  </div>
                ) : (
                  filterArticlesByStatus('rejected').map((article) => (
                    <Card key={article.id} className="border border-red-200 bg-red-50/50">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <h4 className="font-semibold text-lg mb-2 text-red-900">{article.title}</h4>
                            
                            {/* Video metadata */}
                            {(article.channel_name || article.video_duration) && (
                              <div className="text-sm text-red-600 mb-3 flex flex-wrap gap-3">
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
                                  🚫 Rejected on {article.rejected_at ? new Date(article.rejected_at).toLocaleDateString() : new Date(article.created_at).toLocaleDateString()}
                                </span>
                              </div>
                            )}

                            {/* Strategic value */}
                            {article.strategic_value && (
                              <div className="mb-3">
                                <p className="text-sm font-medium text-red-700 mb-1">Strategic Value:</p>
                                <p className="text-sm text-red-600">{article.strategic_value}</p>
                              </div>
                            )}

                            {/* Script Summary Section */}
                            <div className="text-red-800">
                              <ScriptSummarySection summary={article.summary} />
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2 ml-4">
                            <Badge className="bg-red-100 text-red-800 border-red-200 text-xs">
                              <AlertCircle className="w-3 h-3 mr-1" />
                              Rejected
                            </Badge>
                          </div>
                        </div>

                        {/* Rejection reason - no action buttons for rejected articles */}
                        <div className="mt-4 p-3 bg-red-100 rounded-lg">
                          <p className="text-sm text-red-700">
                            <strong>Status:</strong> This article suggestion was rejected and will not be processed.
                            {article.rejected_at && (
                              <span className="block mt-1">
                                <strong>Rejected on:</strong> {new Date(article.rejected_at).toLocaleDateString()} at {new Date(article.rejected_at).toLocaleTimeString()}
                              </span>
                            )}
                          </p>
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

            <TabsContent value="errors" className="mt-6">
              <ProcessingErrorHandler 
                onRetry={(errorId) => {
                  toast({
                    title: "Retry Initiated",
                    description: `Retrying job ${errorId}...`,
                  });
                }}
                onRefresh={() => {
                  fetchArticles();
                  toast({
                    title: "Refreshed",
                    description: "Error data refreshed successfully.",
                  });
                }}
                onFixIssues={() => {
                  toast({
                    title: "Fix Issues",
                    description: "Opening system configuration...",
                  });
                }}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProcessingDashboard;
