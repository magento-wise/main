import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { 
  Loader2, RefreshCw, AlertTriangle, CheckCircle, Clock, FileText, 
  Send, Play, Edit, Eye, ChevronDown, ChevronRight, AlertCircle, 
  Image, Upload, Download, XCircle, Database, Search, Youtube, 
  Users, Wifi, WifiOff, Zap, Activity, BarChart3, TrendingUp,
  Calendar, Filter, Settings, Target, Award, Timer, AlertOctagon
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

interface WorkflowStage {
  name: string;
  count: number;
  status: 'healthy' | 'warning' | 'error' | 'pending';
  avgDuration: number;
  successRate: number;
  articles: any[];
}

interface WorkflowAnalytics {
  totalArticles: number;
  totalPreviews: number;
  avgApprovalRate: number;
  avgGenerationTime: number;
  totalPublished: number;
  totalFailed: number;
  stageBreakdown: WorkflowStage[];
  recentActivity: any[];
  topPerformers: any[];
}

interface DashboardFilters {
  dateRange: string;
  status: string;
  user: string;
  priority: string;
}

export const ArticleWorkflowDashboard: React.FC = () => {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<WorkflowAnalytics | null>(null);
  const [filters, setFilters] = useState<DashboardFilters>({
    dateRange: '30d',
    status: 'all',
    user: 'all',
    priority: 'all'
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStage, setSelectedStage] = useState<string>('overview');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  // Fetch comprehensive workflow analytics
  const fetchWorkflowAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const { supabase } = await import('@/integrations/supabase/client');

      // Get user data
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (!currentUser) {
        throw new Error('User not authenticated');
      }

      // Fetch all relevant data
      const [
        { data: articlePreviews, error: previewsError },
        { data: articles, error: articlesError },
        { data: customers, error: customersError },
        { data: approvalLogs, error: approvalError },
        { data: aiUsage, error: aiError }
      ] = await Promise.all([
        supabase.from('article_previews').select('*').order('created_at', { ascending: false }),
        supabase.from('articles').select('*').order('created_at', { ascending: false }),
        supabase.from('customers').select('*').order('created_at', { ascending: false }),
        supabase.from('approval_audit_log').select('*').order('created_at', { ascending: false }),
        supabase.from('ai_service_usage').select('*').order('created_at', { ascending: false })
      ]);

      if (previewsError) throw new Error(`Error fetching previews: ${previewsError.message}`);
      if (articlesError) throw new Error(`Error fetching articles: ${articlesError.message}`);
      if (customersError) throw new Error(`Error fetching customers: ${customersError.message}`);

      // Calculate stage breakdown
      const stageBreakdown: WorkflowStage[] = [
        {
          name: 'New Suggestions',
          count: articlePreviews?.filter(p => p.status === 'pending').length || 0,
          status: 'healthy',
          avgDuration: calculateAvgDuration(articlePreviews?.filter(p => p.status === 'pending') || []),
          successRate: calculateSuccessRate(articlePreviews || [], 'pending'),
          articles: articlePreviews?.filter(p => p.status === 'pending') || []
        },
        {
          name: 'Queued for Generation',
          count: articles?.filter(a => a.workflow_stage === 'queued_for_generation').length || 0,
          status: 'warning',
          avgDuration: calculateAvgDuration(articles?.filter(a => a.workflow_stage === 'queued_for_generation') || []),
          successRate: calculateSuccessRate(articles || [], 'queued_for_generation'),
          articles: articles?.filter(a => a.workflow_stage === 'queued_for_generation') || []
        },
        {
          name: 'Generating Full Article',
          count: articles?.filter(a => a.workflow_stage === 'generating_full_article').length || 0,
          status: 'pending',
          avgDuration: calculateAvgDuration(articles?.filter(a => a.workflow_stage === 'generating_full_article') || []),
          successRate: calculateSuccessRate(articles || [], 'generating_full_article'),
          articles: articles?.filter(a => a.workflow_stage === 'generating_full_article') || []
        },
        {
          name: 'Awaiting Final Approval',
          count: articles?.filter(a => a.workflow_stage === 'awaiting_final_approval').length || 0,
          status: 'warning',
          avgDuration: calculateAvgDuration(articles?.filter(a => a.workflow_stage === 'awaiting_final_approval') || []),
          successRate: calculateSuccessRate(articles || [], 'awaiting_final_approval'),
          articles: articles?.filter(a => a.workflow_stage === 'awaiting_final_approval') || []
        },
        {
          name: 'Queued for Publishing',
          count: articles?.filter(a => a.workflow_stage === 'queued_for_publishing').length || 0,
          status: 'healthy',
          avgDuration: calculateAvgDuration(articles?.filter(a => a.workflow_stage === 'queued_for_publishing') || []),
          successRate: calculateSuccessRate(articles || [], 'queued_for_publishing'),
          articles: articles?.filter(a => a.workflow_stage === 'queued_for_publishing') || []
        },
        {
          name: 'Published',
          count: articles?.filter(a => a.workflow_stage === 'published').length || 0,
          status: 'healthy',
          avgDuration: calculateAvgDuration(articles?.filter(a => a.workflow_stage === 'published') || []),
          successRate: calculateSuccessRate(articles || [], 'published'),
          articles: articles?.filter(a => a.workflow_stage === 'published') || []
        },
        {
          name: 'Generation Failed',
          count: articles?.filter(a => a.workflow_stage === 'generation_failed').length || 0,
          status: 'error',
          avgDuration: calculateAvgDuration(articles?.filter(a => a.workflow_stage === 'generation_failed') || []),
          successRate: calculateSuccessRate(articles || [], 'generation_failed'),
          articles: articles?.filter(a => a.workflow_stage === 'generation_failed') || []
        }
      ];

      // Calculate overall analytics
      const totalArticles = articles?.length || 0;
      const totalPreviews = articlePreviews?.length || 0;
      const totalPublished = articles?.filter(a => a.workflow_stage === 'published').length || 0;
      const totalFailed = articles?.filter(a => a.workflow_stage === 'generation_failed').length || 0;
      
      const avgApprovalRate = totalPreviews > 0 
        ? ((articlePreviews?.filter(p => p.status === 'approved').length || 0) / totalPreviews) * 100 
        : 0;
      
      const avgGenerationTime = calculateAvgGenerationTime(articles || []);

      // Get recent activity
      const recentActivity = [
        ...(articles || []).slice(0, 10).map(a => ({
          type: 'article',
          action: a.workflow_stage,
          title: a.title,
          timestamp: a.created_at,
          status: a.status
        })),
        ...(articlePreviews || []).slice(0, 10).map(p => ({
          type: 'preview',
          action: p.status,
          title: p.suggested_title,
          timestamp: p.created_at,
          status: p.status
        }))
      ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      // Get top performers (customers with most articles)
      const topPerformers = (customers || []).map(customer => ({
        name: customer.company || customer.full_name,
        articles: (articles || []).filter(a => a.customer_id === customer.id).length,
        previews: (articlePreviews || []).filter(p => p.customer_id === customer.id).length,
        published: (articles || []).filter(a => a.customer_id === customer.id && a.workflow_stage === 'published').length
      })).sort((a, b) => b.articles - a.articles).slice(0, 5);

      setAnalytics({
        totalArticles,
        totalPreviews,
        avgApprovalRate,
        avgGenerationTime,
        totalPublished,
        totalFailed,
        stageBreakdown,
        recentActivity,
        topPerformers
      });

    } catch (error) {
      console.error('❌ Error fetching workflow analytics:', error);
      setError(error instanceof Error ? error.message : 'Unknown error occurred');
    } finally {
      setLoading(false);
    }
  }, []);

  // Helper functions
  const calculateAvgDuration = (items: any[]): number => {
    if (items.length === 0) return 0;
    const durations = items.map(item => {
      const created = new Date(item.created_at).getTime();
      const updated = item.updated_at ? new Date(item.updated_at).getTime() : Date.now();
      return (updated - created) / (1000 * 60 * 60); // hours
    });
    return durations.reduce((a, b) => a + b, 0) / durations.length;
  };

  const calculateSuccessRate = (items: any[], stage: string): number => {
    const stageItems = items.filter(item => 
      item.workflow_stage === stage || item.status === stage
    );
    if (stageItems.length === 0) return 0;
    
    const successful = stageItems.filter(item => 
      item.status === 'completed' || item.status === 'published' || item.workflow_stage === 'published'
    ).length;
    
    return (successful / stageItems.length) * 100;
  };

  const calculateAvgGenerationTime = (articles: any[]): number => {
    const generationArticles = articles.filter(a => 
      a.workflow_stage === 'generating_full_article' || a.workflow_stage === 'published'
    );
    
    if (generationArticles.length === 0) return 0;
    
    const times = generationArticles.map(article => {
      const queued = article.queued_for_generation_at ? new Date(article.queued_for_generation_at).getTime() : 0;
      const generated = article.full_article_generated_at ? new Date(article.full_article_generated_at).getTime() : Date.now();
      return queued > 0 ? (generated - queued) / (1000 * 60) : 0; // minutes
    }).filter(time => time > 0);
    
    return times.length > 0 ? times.reduce((a, b) => a + b, 0) / times.length : 0;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'warning': return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'error': return <AlertOctagon className="w-4 h-4 text-red-500" />;
      case 'pending': return <Clock className="w-4 h-4 text-blue-500" />;
      default: return <Activity className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'bg-green-100 text-green-800';
      case 'warning': return 'bg-yellow-100 text-yellow-800';
      case 'error': return 'bg-red-100 text-red-800';
      case 'pending': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const toggleExpanded = (stageName: string) => {
    setExpandedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(stageName)) {
        newSet.delete(stageName);
      } else {
        newSet.add(stageName);
      }
      return newSet;
    });
  };

  // Initial data fetch
  useEffect(() => {
    fetchWorkflowAnalytics();
  }, [fetchWorkflowAnalytics]);

  if (loading) {
    return (
      <div className="p-6">
        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin mr-3" />
              <div>
                <h2 className="text-lg font-semibold">Loading Workflow Dashboard...</h2>
                <p className="text-gray-600">Fetching comprehensive workflow analytics</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-red-800">
              <AlertTriangle className="w-5 h-5" />
              <h2 className="text-lg font-semibold">Error Loading Dashboard</h2>
            </div>
            <p className="text-red-700 mt-2">{error}</p>
            <Button 
              onClick={fetchWorkflowAnalytics} 
              variant="outline" 
              className="mt-4"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="p-6">
        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-center">
              <div className="text-center">
                <h2 className="text-lg font-semibold">No Analytics Data Available</h2>
                <p className="text-gray-600 mb-4">Click refresh to load workflow analytics</p>
                <Button 
                  onClick={fetchWorkflowAnalytics} 
                  variant="outline"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Load Analytics
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Dashboard Header */}
      <Card className="bg-white">
        <CardContent className="p-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold">Article Workflow Dashboard</h1>
              <p className="text-gray-600">
                Comprehensive analytics and status tracking for article pipeline
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <Button 
                onClick={fetchWorkflowAnalytics}
                variant="outline"
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <RefreshCw className="w-4 h-4 mr-2" />
                )}
                Refresh
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-white">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Articles</p>
                <p className="text-2xl font-bold">{analytics.totalArticles}</p>
              </div>
              <FileText className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">New Suggestions</p>
                <p className="text-2xl font-bold">{analytics.totalPreviews}</p>
              </div>
              <Target className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Published</p>
                <p className="text-2xl font-bold">{analytics.totalPublished}</p>
              </div>
              <Award className="w-8 h-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Success Rate</p>
                <p className="text-2xl font-bold">{analytics.avgApprovalRate.toFixed(1)}%</p>
              </div>
              <TrendingUp className="w-8 h-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Dashboard Tabs */}
      <Tabs value={selectedStage} onValueChange={setSelectedStage} className="space-y-4">
        <TabsList className="grid w-full grid-cols-8">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="new-suggestions">New Suggestions</TabsTrigger>
          <TabsTrigger value="queued-generation">Queued</TabsTrigger>
          <TabsTrigger value="generating">Generating</TabsTrigger>
          <TabsTrigger value="awaiting-approval">Approval</TabsTrigger>
          <TabsTrigger value="queued-publishing">Publishing</TabsTrigger>
          <TabsTrigger value="published">Published</TabsTrigger>
          <TabsTrigger value="failed">Failed</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Stage Breakdown */}
            <Card className="bg-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Workflow Stage Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analytics.stageBreakdown.map((stage) => (
                    <div key={stage.name} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        {getStatusIcon(stage.status)}
                        <div>
                          <p className="font-medium">{stage.name}</p>
                          <p className="text-sm text-gray-500">
                            Avg: {stage.avgDuration.toFixed(1)}h | Success: {stage.successRate.toFixed(1)}%
                          </p>
                        </div>
                      </div>
                      <Badge className={getStatusColor(stage.status)}>
                        {stage.count}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card className="bg-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {analytics.recentActivity.slice(0, 10).map((activity, index) => (
                    <div key={index} className="flex items-center gap-3 p-2 border rounded">
                      <div className={`w-2 h-2 rounded-full ${
                        activity.type === 'article' ? 'bg-blue-500' : 'bg-green-500'
                      }`} />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{activity.title}</p>
                        <p className="text-xs text-gray-500">
                          {activity.action} • {new Date(activity.timestamp).toLocaleString()}
                        </p>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {activity.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Top Performers */}
          <Card className="bg-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="w-5 h-5" />
                Top Performers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {analytics.topPerformers.map((performer, index) => (
                  <div key={index} className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-medium">{performer.name}</h3>
                      <Badge variant="outline">#{index + 1}</Badge>
                    </div>
                    <div className="space-y-1 text-sm">
                      <p>Articles: {performer.articles}</p>
                      <p>Previews: {performer.previews}</p>
                      <p>Published: {performer.published}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Individual Stage Tabs */}
        {analytics.stageBreakdown.map((stage) => (
          <TabsContent key={stage.name} value={stage.name.toLowerCase().replace(/\s+/g, '-')} className="space-y-4">
            <Card className="bg-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {getStatusIcon(stage.status)}
                  {stage.name}
                  <Badge className={getStatusColor(stage.status)}>
                    {stage.count} items
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Stage Metrics */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm font-medium text-gray-600">Average Duration</p>
                      <p className="text-2xl font-bold">{stage.avgDuration.toFixed(1)} hours</p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm font-medium text-gray-600">Success Rate</p>
                      <p className="text-2xl font-bold">{stage.successRate.toFixed(1)}%</p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm font-medium text-gray-600">Status</p>
                      <Badge className={getStatusColor(stage.status)}>
                        {stage.status}
                      </Badge>
                    </div>
                  </div>

                  {/* Articles List */}
                  {stage.articles.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-3">Articles in Stage</h3>
                      <div className="space-y-2 max-h-96 overflow-y-auto">
                        {stage.articles.map((article) => (
                          <div key={article.id} className="p-3 border rounded-lg">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium">{article.title || article.suggested_title}</p>
                                <p className="text-sm text-gray-500">
                                  ID: {article.id} • Created: {new Date(article.created_at).toLocaleString()}
                                </p>
                              </div>
                              <Badge variant="outline">{article.status || article.workflow_stage}</Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}; 