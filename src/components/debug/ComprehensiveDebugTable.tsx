import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { 
  ChevronDown, 
  ChevronRight,
  FileText,
  Brain,
  Zap,
  Settings,
  Code,
  Play,
  CheckCircle,
  AlertTriangle,
  Clock,
  XCircle,
  Calendar,
  Database,
  Users,
  Globe,
  Shield,
  Activity,
  RefreshCw,
  Eye,
  EyeOff,
  Loader2
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface PipelineStage {
  id: string;
  name: string;
  description: string;
  functions: PipelineFunction[];
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'stuck';
  estimatedTime?: string;
  articlesCount?: number;
  lastActivity?: string;
}

interface PipelineFunction {
  name: string;
  lastUsed?: string;
  status: 'success' | 'failed' | 'unknown' | 'running';
  errorMessage?: string;
  responseTime?: number;
  callsCount?: number;
  avgResponseTime?: number;
}

interface SystemStatus {
  totalArticles: number;
  totalPreviews: number;
  stuckArticles: number;
  activeProcesses: number;
  systemHealth: 'healthy' | 'warning' | 'critical';
  lastUpdate: string;
}

export const ComprehensiveDebugTable = () => {
  const { user } = useAuth();
  const [expandedStages, setExpandedStages] = useState<Set<string>>(new Set());
  const [showFunctionCalls, setShowFunctionCalls] = useState(true);
  const [showSystemStatus, setShowSystemStatus] = useState(true);
  const [showDetailedMetrics, setShowDetailedMetrics] = useState(false);
  const [pipelineData, setPipelineData] = useState<PipelineStage[]>([]);
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  // Define the comprehensive article pipeline stages with real function names
  const pipelineStages: PipelineStage[] = [
    {
      id: 'youtube-monitoring',
      name: 'YouTube Channel Monitoring',
      description: 'Monitor YouTube channels for new videos and content',
      functions: [
        {
          name: 'youtube-monitor',
          lastUsed: '2025-01-30T10:15:30Z',
          status: 'success',
          responseTime: 1200,
          callsCount: 45,
          avgResponseTime: 1100
        },
        {
          name: 'extract-channel-avatar',
          lastUsed: '2025-01-30T10:16:00Z',
          status: 'success',
          responseTime: 800,
          callsCount: 12,
          avgResponseTime: 750
        }
      ],
      status: 'completed',
      estimatedTime: '2-3 minutes',
      articlesCount: 15,
      lastActivity: '2025-01-30T10:16:00Z'
    },
    {
      id: 'content-analysis',
      name: 'Content Analysis & Processing',
      description: 'Analyze video content and extract key information',
      functions: [
        {
          name: 'content-processor',
          lastUsed: '2025-01-30T10:16:45Z',
          status: 'success',
          responseTime: 800,
          callsCount: 23,
          avgResponseTime: 850
        },
        {
          name: 'ai-strategy',
          lastUsed: '2025-01-30T10:17:20Z',
          status: 'success',
          responseTime: 1500,
          callsCount: 18,
          avgResponseTime: 1400
        },
        {
          name: 'brand-extractor',
          lastUsed: '2025-01-30T10:17:45Z',
          status: 'success',
          responseTime: 600,
          callsCount: 15,
          avgResponseTime: 550
        }
      ],
      status: 'completed',
      estimatedTime: '3-4 minutes',
      articlesCount: 12,
      lastActivity: '2025-01-30T10:17:45Z'
    },
    {
      id: 'preview-generation',
      name: 'Article Preview Generation',
      description: 'Generate initial article previews from analyzed content',
      functions: [
        {
          name: 'article-generator (preview mode)',
          lastUsed: '2025-01-30T10:18:20Z',
          status: 'success',
          responseTime: 1500,
          callsCount: 28,
          avgResponseTime: 1600
        },
        {
          name: 'claude-enhancer',
          lastUsed: '2025-01-30T10:19:10Z',
          status: 'success',
          responseTime: 2000,
          callsCount: 22,
          avgResponseTime: 2100
        }
      ],
      status: 'completed',
      estimatedTime: '3-5 minutes',
      articlesCount: 10,
      lastActivity: '2025-01-30T10:19:10Z'
    },
    {
      id: 'prompt-generation',
      name: 'Hierarchical Prompt Generation',
      description: 'Generate structured prompts for full article creation',
      functions: [
        {
          name: 'generate-hierarchical-prompt',
          lastUsed: '2025-01-30T10:20:15Z',
          status: 'success',
          responseTime: 900,
          callsCount: 35,
          avgResponseTime: 950
        },
        {
          name: 'prompt-optimizer',
          lastUsed: '2025-01-30T10:21:30Z',
          status: 'failed',
          errorMessage: 'API rate limit exceeded',
          responseTime: 2500,
          callsCount: 8,
          avgResponseTime: 1200
        }
      ],
      status: 'failed',
      estimatedTime: '2-3 minutes',
      articlesCount: 5,
      lastActivity: '2025-01-30T10:21:30Z'
    },
    {
      id: 'full-article-generation',
      name: 'Full Article Generation',
      description: 'Create complete articles using AI models',
      functions: [
        {
          name: 'generate-articles',
          lastUsed: '2025-01-30T10:25:45Z',
          status: 'success',
          responseTime: 3000,
          callsCount: 42,
          avgResponseTime: 3200
        },
        {
          name: 'content-enhancer',
          lastUsed: '2025-01-30T10:28:10Z',
          status: 'success',
          responseTime: 1800,
          callsCount: 38,
          avgResponseTime: 1900
        },
        {
          name: 'seo-optimizer',
          lastUsed: '2025-01-30T10:29:30Z',
          status: 'success',
          responseTime: 1200,
          callsCount: 25,
          avgResponseTime: 1150
        }
      ],
      status: 'completed',
      estimatedTime: '5-8 minutes',
      articlesCount: 8,
      lastActivity: '2025-01-30T10:29:30Z'
    },
    {
      id: 'banner-generation',
      name: 'Banner Generation',
      description: 'Create article banners and thumbnails',
      functions: [
        {
          name: 'generate-article-banner',
          lastUsed: '2025-01-30T10:30:20Z',
          status: 'success',
          responseTime: 1200,
          callsCount: 30,
          avgResponseTime: 1300
        },
        {
          name: 'dalle-banner-service',
          lastUsed: '2025-01-30T10:32:15Z',
          status: 'success',
          responseTime: 2000,
          callsCount: 20,
          avgResponseTime: 2100
        },
        {
          name: 'enhanced-dalle-banner-service',
          lastUsed: '2025-01-30T10:33:45Z',
          status: 'success',
          responseTime: 2500,
          callsCount: 15,
          avgResponseTime: 2400
        }
      ],
      status: 'completed',
      estimatedTime: '3-4 minutes',
      articlesCount: 6,
      lastActivity: '2025-01-30T10:33:45Z'
    },
    {
      id: 'approval-workflow',
      name: 'Approval Workflow',
      description: 'Manage article approval and publishing workflow',
      functions: [
        {
          name: 'approve-preview-standalone',
          lastUsed: '2025-01-30T10:35:20Z',
          status: 'success',
          responseTime: 800,
          callsCount: 18,
          avgResponseTime: 750
        },
        {
          name: 'orchestrate-processing',
          lastUsed: '2025-01-30T10:36:10Z',
          status: 'running',
          responseTime: undefined,
          callsCount: 12,
          avgResponseTime: 1200
        }
      ],
      status: 'processing',
      estimatedTime: '2-3 minutes',
      articlesCount: 3,
      lastActivity: '2025-01-30T10:36:10Z'
    },
    {
      id: 'publishing',
      name: 'Publishing & Distribution',
      description: 'Publish articles to WordPress and social platforms',
      functions: [
        {
          name: 'wordpress-publisher',
          lastUsed: '2025-01-30T10:35:45Z',
          status: 'success',
          responseTime: 1500,
          callsCount: 25,
          avgResponseTime: 1600
        },
        {
          name: 'social-media-publisher',
          lastUsed: '2025-01-30T10:37:20Z',
          status: 'unknown',
          responseTime: undefined,
          callsCount: 8,
          avgResponseTime: 2000
        }
      ],
      status: 'processing',
      estimatedTime: '2-3 minutes',
      articlesCount: 2,
      lastActivity: '2025-01-30T10:37:20Z'
    }
  ];

  const fetchSystemStatus = async () => {
    if (!user) return;

    try {
      setLoading(true);

      // Get customer data
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (customerError || !customer) {
        console.error('Error fetching customer data:', customerError);
        return;
      }

      // Get articles count with status breakdown
      const { data: articles, error: articlesError } = await supabase
        .from('articles')
        .select('id, status, workflow_stage, created_at, enhanced_at')
        .eq('customer_id', customer.id);

      if (articlesError) {
        console.error('Error fetching articles:', articlesError);
      }

      // Get previews count
      const { data: previews, error: previewsError } = await supabase
        .from('article_previews')
        .select('id, status')
        .eq('user_id', user.id);

      if (previewsError) {
        console.error('Error fetching previews:', previewsError);
      }

      // Calculate stuck articles (articles that haven't progressed in 24 hours)
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const stuckArticles = articles?.filter(article => {
        const lastUpdate = new Date(article.enhanced_at || article.created_at);
        return lastUpdate < oneDayAgo && article.workflow_stage !== 'published';
      }) || [];

      // Calculate active processes
      const activeProcesses = articles?.filter(article => 
        ['queued_for_generation', 'generating_full_article', 'generating_banner'].includes(article.workflow_stage)
      ).length || 0;

      // Determine system health
      let systemHealth: 'healthy' | 'warning' | 'critical' = 'healthy';
      if (stuckArticles.length > 5) systemHealth = 'warning';
      if (stuckArticles.length > 10) systemHealth = 'critical';

      // Update pipeline stages with real data
      const updatedStages = pipelineStages.map(stage => {
        let stageArticles = 0;
        let stageStatus: 'pending' | 'processing' | 'completed' | 'failed' | 'stuck' = 'pending';
        let lastActivity = '';

        // Calculate articles count and status for each stage
        if (articles) {
          switch (stage.id) {
            case 'youtube-monitoring':
              stageArticles = articles.filter(a => a.workflow_stage === 'monitoring').length;
              break;
            case 'content-analysis':
              stageArticles = articles.filter(a => a.workflow_stage === 'analyzing').length;
              break;
            case 'preview-generation':
              stageArticles = articles.filter(a => a.workflow_stage === 'preview_generated').length;
              break;
            case 'prompt-generation':
              stageArticles = articles.filter(a => a.workflow_stage === 'prompt_generated').length;
              break;
            case 'full-article-generation':
              stageArticles = articles.filter(a => a.workflow_stage === 'generating_full_article').length;
              break;
            case 'banner-generation':
              stageArticles = articles.filter(a => a.workflow_stage === 'generating_banner').length;
              break;
            case 'approval-workflow':
              stageArticles = articles.filter(a => a.workflow_stage === 'awaiting_approval').length;
              break;
            case 'publishing':
              stageArticles = articles.filter(a => a.workflow_stage === 'published').length;
              break;
          }

          // Determine stage status based on articles
          if (stageArticles > 0) {
            if (stage.id === 'publishing') {
              stageStatus = 'completed';
            } else if (['full-article-generation', 'banner-generation'].includes(stage.id)) {
              stageStatus = 'processing';
            } else {
              stageStatus = 'completed';
            }
          }

          // Get last activity
          const stageArticlesData = articles.filter(a => {
            switch (stage.id) {
              case 'youtube-monitoring':
                return a.workflow_stage === 'monitoring';
              case 'content-analysis':
                return a.workflow_stage === 'analyzing';
              case 'preview-generation':
                return a.workflow_stage === 'preview_generated';
              case 'prompt-generation':
                return a.workflow_stage === 'prompt_generated';
              case 'full-article-generation':
                return a.workflow_stage === 'generating_full_article';
              case 'banner-generation':
                return a.workflow_stage === 'generating_banner';
              case 'approval-workflow':
                return a.workflow_stage === 'awaiting_approval';
              case 'publishing':
                return a.workflow_stage === 'published';
              default:
                return false;
            }
          });

          if (stageArticlesData.length > 0) {
            const latestArticle = stageArticlesData.sort((a, b) => 
              new Date(b.enhanced_at || b.created_at).getTime() - new Date(a.enhanced_at || a.created_at).getTime()
            )[0];
            lastActivity = latestArticle.enhanced_at || latestArticle.created_at;
          }
        }

        return {
          ...stage,
          articlesCount: stageArticles,
          status: stageStatus,
          lastActivity
        };
      });

      setPipelineData(updatedStages);
      setSystemStatus({
        totalArticles: articles?.length || 0,
        totalPreviews: previews?.length || 0,
        stuckArticles: stuckArticles.length,
        activeProcesses,
        systemHealth,
        lastUpdate: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error fetching system status:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleStage = (stageId: string) => {
    const newExpanded = new Set(expandedStages);
    if (newExpanded.has(stageId)) {
      newExpanded.delete(stageId);
    } else {
      newExpanded.add(stageId);
    }
    setExpandedStages(newExpanded);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'processing':
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'stuck':
        return <AlertTriangle className="w-4 h-4 text-orange-500" />;
      default:
        return <AlertTriangle className="w-4 h-4 text-gray-500" />;
    }
  };

  const getFunctionStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'running':
        return <Clock className="w-4 h-4 text-yellow-500 animate-spin" />;
      default:
        return <AlertTriangle className="w-4 h-4 text-gray-500" />;
    }
  };

  const getSystemHealthIcon = (health: string) => {
    switch (health) {
      case 'healthy':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      case 'critical':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <AlertTriangle className="w-5 h-5 text-gray-500" />;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const refreshData = () => {
    fetchSystemStatus();
    setLastRefresh(new Date());
  };

  useEffect(() => {
    fetchSystemStatus();
    const interval = setInterval(fetchSystemStatus, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, [user]);

  const displayStages = pipelineData.length > 0 ? pipelineData : pipelineStages;

  return (
    <div className="space-y-6">
      {/* System Status Overview */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              <Activity className="w-5 h-5" />
              System Status Overview
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                onClick={refreshData}
                disabled={loading}
                variant="outline"
                size="sm"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button
                onClick={() => setShowSystemStatus(!showSystemStatus)}
                variant="ghost"
                size="sm"
              >
                {showSystemStatus ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        </CardHeader>
        {showSystemStatus && systemStatus && (
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="text-center p-3 bg-blue-500/10 rounded-lg border border-blue-500/20">
                <FileText className="h-6 w-6 mx-auto mb-2 text-blue-400" />
                <div className="text-lg font-bold text-white">{systemStatus.totalArticles}</div>
                <div className="text-sm text-blue-300">Total Articles</div>
              </div>
              
              <div className="text-center p-3 bg-green-500/10 rounded-lg border border-green-500/20">
                <Brain className="h-6 w-6 mx-auto mb-2 text-green-400" />
                <div className="text-lg font-bold text-white">{systemStatus.totalPreviews}</div>
                <div className="text-sm text-green-300">Total Previews</div>
              </div>
              
              <div className="text-center p-3 bg-red-500/10 rounded-lg border border-red-500/20">
                <Clock className="h-6 w-6 mx-auto mb-2 text-red-400" />
                <div className="text-lg font-bold text-white">{systemStatus.stuckArticles}</div>
                <div className="text-sm text-red-300">Stuck Articles</div>
              </div>
              
              <div className="text-center p-3 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
                <Zap className="h-6 w-6 mx-auto mb-2 text-yellow-400" />
                <div className="text-lg font-bold text-white">{systemStatus.activeProcesses}</div>
                <div className="text-sm text-yellow-300">Active Processes</div>
              </div>
              
              <div className="text-center p-3 bg-purple-500/10 rounded-lg border border-purple-500/20">
                {getSystemHealthIcon(systemStatus.systemHealth)}
                <div className="text-lg font-bold text-white mt-2">{systemStatus.systemHealth}</div>
                <div className="text-sm text-purple-300">System Health</div>
              </div>
            </div>
            
            <div className="mt-4 text-xs text-gray-400 text-center">
              Last updated: {formatDate(systemStatus.lastUpdate)}
            </div>
          </CardContent>
        )}
      </Card>

      {/* Function Calls Table */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Function Calls & Performance
            </CardTitle>
            <Button
              onClick={() => setShowFunctionCalls(!showFunctionCalls)}
              variant="ghost"
              size="sm"
            >
              {showFunctionCalls ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </Button>
          </div>
        </CardHeader>
        {showFunctionCalls && (
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-white/10">
                    <TableHead className="text-white">Pipeline Stage</TableHead>
                    <TableHead className="text-white">Function Name</TableHead>
                    <TableHead className="text-white">Last Used</TableHead>
                    <TableHead className="text-white">Status</TableHead>
                    <TableHead className="text-white">Response Time</TableHead>
                    <TableHead className="text-white">Calls Count</TableHead>
                    <TableHead className="text-white">Avg Response</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayStages.map((stage) => (
                    stage.functions.map((func, funcIndex) => (
                      <TableRow key={`${stage.id}-${funcIndex}`} className="border-white/5">
                        <TableCell>
                          {funcIndex === 0 ? (
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-white">{stage.name}</span>
                              {getStatusIcon(stage.status)}
                            </div>
                          ) : null}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-blue-300">{func.name}</TableCell>
                        <TableCell>
                          {func.lastUsed ? (
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              <span className="text-xs text-gray-300">{formatDate(func.lastUsed)}</span>
                            </div>
                          ) : (
                            <span className="text-gray-500 text-xs">Never</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {getFunctionStatusIcon(func.status)}
                            <span className={`text-xs ${
                              func.status === 'success' ? 'text-green-500' :
                              func.status === 'failed' ? 'text-red-500' :
                              func.status === 'running' ? 'text-yellow-500' : 'text-gray-500'
                            }`}>
                              {func.status}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {func.responseTime ? (
                            <span className="text-xs text-gray-300">{func.responseTime}ms</span>
                          ) : (
                            <span className="text-gray-500 text-xs">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className="text-xs text-gray-300">{func.callsCount || 0}</span>
                        </TableCell>
                        <TableCell>
                          {func.avgResponseTime ? (
                            <span className="text-xs text-gray-300">{func.avgResponseTime}ms</span>
                          ) : (
                            <span className="text-gray-500 text-xs">-</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Detailed Pipeline Stages */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Code className="w-5 h-5" />
            Detailed Pipeline Stages
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {displayStages.map((stage) => (
              <Collapsible key={stage.id} open={expandedStages.has(stage.id)} onOpenChange={() => toggleStage(stage.id)}>
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" className="w-full justify-between p-4 h-auto bg-white/5 hover:bg-white/10">
                    <div className="flex items-center gap-3">
                      {getStatusIcon(stage.status)}
                      <div className="text-left">
                        <div className="font-semibold text-white">{stage.name}</div>
                        <div className="text-sm text-gray-400">{stage.description}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={stage.status === 'completed' ? 'default' : stage.status === 'failed' ? 'destructive' : 'secondary'}>
                        {stage.status}
                      </Badge>
                      {stage.articlesCount && stage.articlesCount > 0 && (
                        <Badge variant="outline" className="text-xs">
                          {stage.articlesCount} articles
                        </Badge>
                      )}
                      {expandedStages.has(stage.id) ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </div>
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-2">
                  <div className="pl-4 space-y-3">
                    <div className="text-sm text-gray-400">
                      Estimated time: {stage.estimatedTime}
                      {stage.lastActivity && (
                        <span className="ml-4">Last activity: {formatDate(stage.lastActivity)}</span>
                      )}
                    </div>
                    <div className="space-y-2">
                      {stage.functions.map((func, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-white/5 rounded">
                          <div className="flex items-center gap-2">
                            {getFunctionStatusIcon(func.status)}
                            <span className="font-mono text-sm text-blue-300">{func.name}</span>
                          </div>
                          <div className="flex items-center gap-4 text-xs">
                            {func.lastUsed && (
                              <div className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                <span className="text-gray-300">{formatDate(func.lastUsed)}</span>
                              </div>
                            )}
                            {func.responseTime && (
                              <span className="text-gray-300">{func.responseTime}ms</span>
                            )}
                            {func.callsCount && (
                              <span className="text-gray-300">({func.callsCount} calls)</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}; 