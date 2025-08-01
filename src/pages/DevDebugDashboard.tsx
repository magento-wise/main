import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useOwnerAccess } from '@/hooks/useOwnerAccess';
import {
  Terminal,
  Activity,
  Database,
  Zap,
  AlertTriangle,
  CheckCircle,
  Clock,
  Users,
  BarChart3,
  RefreshCw,
  Play,
  Pause,
  Settings,
  Eye,
  FileText,
  Globe,
  Bot,
  Youtube,
  TrendingUp,
  Monitor,
  Cpu,
  Network,
  HardDrive,
  Server,
  Lightbulb,
  Calendar,
  User,
  BarChart
} from 'lucide-react';

interface ArticleFlowStage {
  id: string;
  name: 'YouTube Detection' | 'Preview Generation' | 'User Approval' | 'Full Generation' | 'Publishing';
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'stuck';
  startTime?: Date;
  endTime?: Date;
  processingTime?: number;
  errorMessage?: string;
  count: number;
}

interface SystemAlert {
  severity: 'critical' | 'warning' | 'info';
  component: string;
  message: string;
  timestamp: Date;
  affectedUsers?: string[];
  suggestedAction?: string;
}

interface ApiCallDebug {
  provider: 'openai' | 'anthropic' | 'youtube';
  endpoint: string;
  method: string;
  statusCode: number;
  responseTime: number;
  timestamp: Date;
  userId: string;
  articleId?: string;
  errorDetails?: string;
  tokenUsage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

interface ArticleDebugInfo {
  id: string;
  title: string;
  currentStage: string;
  workflow_stage: string;
  created_at: string;
  updated_at: string;
  customer_id: string;
  status: string;
  processingTime?: number;
  errors: any[];
}

const DevDebugDashboard = () => {
  const { user } = useAuth();
  const [realTimeData, setRealTimeData] = useState<any>({});
  const [systemAlerts, setSystemAlerts] = useState<SystemAlert[]>([]);
  const [isRealTimeEnabled, setIsRealTimeEnabled] = useState(true);

  // Check if user is authorized (developer only)
  const { isOwner: isDeveloper } = useOwnerAccess();

  // Fetch articles for pipeline monitoring
  const { data: articles, isLoading: articlesLoading, refetch: refetchArticles } = useQuery({
    queryKey: ['debug-articles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('articles')
        .select('id, title, workflow_stage, status, created_at, customer_id')
        .order('created_at', { ascending: false })
        .limit(100);
      
      if (error) throw error;
      return data;
    },
    enabled: isDeveloper,
    refetchInterval: isRealTimeEnabled ? 5000 : false
  });

  // Fetch processing events
  const { data: processingEvents, isLoading: eventsLoading } = useQuery({
    queryKey: ['debug-processing-events'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('processing_events')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      
      if (error) throw error;
      return data;
    },
    enabled: isDeveloper,
    refetchInterval: isRealTimeEnabled ? 3000 : false
  });

  // Fetch system health data
  const { data: systemHealth, isLoading: healthLoading } = useQuery({
    queryKey: ['debug-system-health'],
    queryFn: async () => {
      // Simulate system health data
      return {
        database: { status: 'healthy', responseTime: 45, connections: 23 },
        apis: {
          openai: { status: 'healthy', responseTime: 234, rateLimitRemaining: 8500 },
          anthropic: { status: 'healthy', responseTime: 187, rateLimitRemaining: 9200 },
          youtube: { status: 'warning', responseTime: 890, rateLimitRemaining: 150 }
        },
        queue: { pending: 12, processing: 3, failed: 2 },
        users: { active: 45, total: 234 }
      };
    },
    enabled: isDeveloper,
    refetchInterval: isRealTimeEnabled ? 10000 : false
  });

  // Calculate pipeline statistics
  const getPipelineStats = (): ArticleFlowStage[] => {
    if (!articles) return [];
    
    const stages: ArticleFlowStage[] = [
      { id: 'youtube', name: 'YouTube Detection', status: 'completed' as const, count: 0 },
      { id: 'preview', name: 'Preview Generation', status: 'processing' as const, count: 0 },
      { id: 'approval', name: 'User Approval', status: 'pending' as const, count: 0 },
      { id: 'generation', name: 'Full Generation', status: 'processing' as const, count: 0 },
      { id: 'publishing', name: 'Publishing', status: 'completed' as const, count: 0 }
    ];

    articles.forEach(article => {
      switch (article.workflow_stage) {
        case 'draft':
          stages[0].count++;
          break;
        case 'queued_for_generation':
          stages[1].count++;
          break;
        case 'awaiting_final_approval':
          stages[2].count++;
          break;
        case 'publishing':
          stages[4].count++;
          break;
      }
    });

    return stages;
  };

  const pipelineStats = getPipelineStats();

  // Generate mock system alerts
  useEffect(() => {
    const mockAlerts: SystemAlert[] = [
      {
        severity: 'warning',
        component: 'YouTube API',
        message: 'Rate limit approaching (150 requests remaining)',
        timestamp: new Date(Date.now() - 300000),
        suggestedAction: 'Consider implementing request throttling'
      },
      {
        severity: 'info',
        component: 'Database',
        message: 'Query performance optimal',
        timestamp: new Date(Date.now() - 600000)
      }
    ];
    setSystemAlerts(mockAlerts);
  }, []);

  if (!isDeveloper) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <Card className="w-96">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Terminal className="w-5 h-5 text-red-500" />
              Access Denied
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              This dashboard is restricted to authorized developers only.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'text-green-500';
      case 'warning': return 'text-yellow-500';
      case 'critical': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'warning': return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'critical': return <AlertTriangle className="w-4 h-4 text-red-500" />;
      default: return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Terminal className="w-8 h-8 text-purple-400" />
              Advanced Developer Debug Dashboard
            </h1>
            <p className="text-gray-300 mt-2">
              Real-time visibility into the entire AuthorityRank article generation pipeline
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              onClick={() => setIsRealTimeEnabled(!isRealTimeEnabled)}
              variant={isRealTimeEnabled ? "default" : "outline"}
              className="bg-purple-600 hover:bg-purple-700"
            >
              {isRealTimeEnabled ? <Pause className="w-4 h-4 mr-2" /> : <Play className="w-4 h-4 mr-2" />}
              {isRealTimeEnabled ? 'Pause Updates' : 'Resume Updates'}
            </Button>
            <Button 
              onClick={() => {
                refetchArticles();
              }}
              variant="outline"
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh All
            </Button>
          </div>
        </div>

        {/* System Alerts */}
        {systemAlerts.length > 0 && (
          <div className="space-y-2">
            {systemAlerts.map((alert, index) => (
              <Alert key={index} className={`border-l-4 ${
                alert.severity === 'critical' ? 'border-l-red-500 bg-red-500/10' :
                alert.severity === 'warning' ? 'border-l-yellow-500 bg-yellow-500/10' :
                'border-l-blue-500 bg-blue-500/10'
              }`}>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="text-white">
                  <strong>{alert.component}:</strong> {alert.message}
                  {alert.suggestedAction && (
                    <div className="mt-1 text-sm text-gray-300">
                      💡 {alert.suggestedAction}
                    </div>
                  )}
                </AlertDescription>
              </Alert>
            ))}
          </div>
        )}

        <Tabs defaultValue="pipeline" className="space-y-6">
          <TabsList className="grid w-full grid-cols-7 bg-white/10">
            <TabsTrigger value="pipeline" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white">
              Pipeline
            </TabsTrigger>
            <TabsTrigger value="health" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white">
              📊 System Health
            </TabsTrigger>
            <TabsTrigger value="database" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white">
              🗄️ Database
            </TabsTrigger>
            <TabsTrigger value="apis" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white">
              🤖 AI APIs
            </TabsTrigger>
            <TabsTrigger value="articles" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white">
              Articles
            </TabsTrigger>
            <TabsTrigger value="errors" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white">
              Errors
            </TabsTrigger>
            <TabsTrigger value="actions" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white">
              🛠️ Actions
            </TabsTrigger>
          </TabsList>

          {/* Real-Time Pipeline Monitor */}
          <TabsContent value="pipeline" className="space-y-6">
            <Card className="bg-white/10 border-white/20">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Activity className="w-5 h-5 text-purple-400" />
                  Real-Time Pipeline Monitor
                </CardTitle>
                <CardDescription className="text-gray-300">
                  Visual article flow through the 5-stage pipeline with real-time status
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-5 gap-4 mb-6">
                  {pipelineStats.map((stage, index) => (
                    <div key={stage.id} className="text-center">
                      <div className="relative">
                        <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center ${
                          stage.count > 0 ? 'bg-purple-600' : 'bg-gray-600'
                        } text-white font-bold text-lg`}>
                          {stage.count}
                        </div>
                        {index < pipelineStats.length - 1 && (
                          <div className="absolute top-8 left-16 w-full h-0.5 bg-gray-600"></div>
                        )}
                      </div>
                      <div className="mt-2">
                        <div className="text-white font-medium text-sm">{stage.name}</div>
                        <Badge variant={stage.count > 0 ? "default" : "outline"} className="mt-1">
                          {stage.count > 0 ? `${stage.count} Active` : 'Empty'}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Pipeline Details */}
                <div className="space-y-3">
                  <h4 className="text-white font-medium">Pipeline Flow Diagram:</h4>
                  <div className="bg-black/30 p-4 rounded-lg font-mono text-sm text-gray-300">
                    <div>YouTube → Preview → Approval → Generate → Publish</div>
                    <div className="mt-1">
                      {pipelineStats.map((stage, index) => (
                        <span key={stage.id}>
                          [{stage.count > 0 ? '🟢' : '⚫'} {stage.count}]
                          {index < pipelineStats.length - 1 ? '   ' : ''}
                        </span>
                      ))}
                    </div>
                    <div className="mt-1 text-xs">
                      🟢 Active   ⚫ Empty
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* System Health Dashboard */}
          <TabsContent value="health" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="bg-white/10 border-white/20">
                <CardHeader className="pb-2">
                  <CardTitle className="text-white flex items-center gap-2 text-sm">
                    <Database className="h-4 w-4 inline mr-1" />
                    Database
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-300 text-sm">Status</span>
                      {getStatusIcon(systemHealth?.database?.status || 'unknown')}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-300 text-sm">Response</span>
                      <span className="text-white text-sm">{systemHealth?.database?.responseTime}ms</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-300 text-sm">Connections</span>
                      <span className="text-white text-sm">{systemHealth?.database?.connections}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/10 border-white/20">
                <CardHeader className="pb-2">
                  <CardTitle className="text-white flex items-center gap-2 text-sm">
                    <Bot className="w-4 h-4 text-green-400" />
                    OpenAI API
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-300 text-sm">Status</span>
                      <span className="text-green-400">
                        <CheckCircle className="h-4 w-4 inline mr-1" />
                        Healthy
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Avg Response</span>
                      <span className="text-white">234ms</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Requests/min</span>
                      <span className="text-white">12</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Error Rate</span>
                      <span className="text-green-400">0.2%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/10 border-white/20">
                <CardHeader className="pb-2">
                  <CardTitle className="text-white flex items-center gap-2 text-sm">
                    <Youtube className="w-4 h-4 text-red-400" />
                    YouTube API
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-300 text-sm">Status</span>
                      <span className="text-yellow-400">⚠️ Warning</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Avg Response</span>
                      <span className="text-white">890ms</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Rate Limit</span>
                      <span className="text-yellow-400">150 left</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Error Rate</span>
                      <span className="text-yellow-400">2.1%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/10 border-white/20">
                <CardHeader className="pb-2">
                  <CardTitle className="text-white flex items-center gap-2 text-sm">
                    <Users className="w-4 h-4 text-purple-400" />
                    Users & Queue
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-300 text-sm">Active Users</span>
                      <span className="text-white text-sm">{systemHealth?.users?.active}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-300 text-sm">Queue Pending</span>
                      <span className="text-white text-sm">{systemHealth?.queue?.pending}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-300 text-sm">Processing</span>
                      <span className="text-green-400 text-sm">{systemHealth?.queue?.processing}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Database Operations Monitor */}
          <TabsContent value="database" className="space-y-6">
            <Card className="bg-white/10 border-white/20">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Database className="h-4 w-4 inline mr-1" />
                  Database Operations Monitor
                </CardTitle>
                <CardDescription className="text-gray-300">
                  Live query tracking and performance metrics
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-white">98.2%</div>
                      <div className="text-sm text-gray-300">Uptime</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-white">45ms</div>
                      <div className="text-sm text-gray-300">Avg Query Time</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-white">23/50</div>
                      <div className="text-sm text-gray-300">Active Connections</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-white">0</div>
                      <div className="text-sm text-gray-300">Slow Queries</div>
                    </div>
                  </div>
                  
                  <div className="bg-black/30 p-4 rounded-lg">
                    <h4 className="text-white font-medium mb-2">Recent Queries (Live)</h4>
                    <div className="space-y-1 font-mono text-sm text-gray-300">
                      <div>SELECT * FROM articles WHERE workflow_stage = 'awaiting_final_approval' - 23ms</div>
                      <div>UPDATE customers SET updated_at = NOW() WHERE id = '...' - 12ms</div>
                      <div>INSERT INTO processing_events (event_type, customer_id) VALUES (...) - 8ms</div>
                      <div>SELECT COUNT(*) FROM notifications WHERE read_at IS NULL - 15ms</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* AI API Status & Debugging */}
          <TabsContent value="apis" className="space-y-6">
            <Card className="bg-white/10 border-white/20">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Bot className="w-5 h-5 text-green-400" />
                  AI API Status & Debugging
                </CardTitle>
                <CardDescription className="text-gray-300">
                  Multi-provider API monitoring with detailed logging
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-black/30 p-4 rounded-lg">
                      <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                        <Bot className="w-4 h-4" />
                        OpenAI
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-300">Status</span>
                          <span className="text-green-400">
                            <CheckCircle className="h-4 w-4 inline mr-1" />
                            Healthy
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-300">Avg Response</span>
                          <span className="text-white">234ms</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-300">Requests/min</span>
                          <span className="text-white">12</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-300">Error Rate</span>
                          <span className="text-green-400">0.2%</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-black/30 p-4 rounded-lg">
                      <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                        <Bot className="w-4 h-4" />
                        Anthropic
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-300">Status</span>
                          <span className="text-green-400">
                            <CheckCircle className="h-4 w-4 inline mr-1" />
                            Healthy
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-300">Avg Response</span>
                          <span className="text-white">187ms</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-300">Requests/min</span>
                          <span className="text-white">8</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-300">Error Rate</span>
                          <span className="text-green-400">0.1%</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-black/30 p-4 rounded-lg">
                      <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                        <Youtube className="w-4 h-4" />
                        YouTube
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-300">Status</span>
                          <span className="text-yellow-400">⚠️ Warning</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-300">Avg Response</span>
                          <span className="text-white">890ms</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-300">Rate Limit</span>
                          <span className="text-yellow-400">150 left</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-300">Error Rate</span>
                          <span className="text-yellow-400">2.1%</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-black/30 p-4 rounded-lg">
                    <h4 className="text-white font-medium mb-2">Recent API Calls</h4>
                    <ScrollArea className="h-40">
                      <div className="space-y-1 font-mono text-sm text-gray-300">
                        <div>🤖 OpenAI - /v1/chat/completions - 200 - 245ms - Article Generation</div>
                        <div>🎥 YouTube - /v3/videos - 200 - 123ms - Video Info Fetch</div>
                        <div>🤖 Anthropic - /v1/messages - 200 - 189ms - Content Analysis</div>
                        <div>🤖 OpenAI - /v1/chat/completions - 429 - 1234ms - Rate Limited</div>
                        <div>🎥 YouTube - /v3/search - 200 - 456ms - Channel Search</div>
                      </div>
                    </ScrollArea>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Article Flow Tracker */}
          <TabsContent value="articles" className="space-y-6">
            <Card className="bg-white/10 border-white/20">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-400" />
                  Article Generation Flow Tracker
                </CardTitle>
                <CardDescription className="text-gray-300">
                  Detailed article timeline and processing history
                </CardDescription>
              </CardHeader>
              <CardContent>
                {articlesLoading ? (
                  <div className="text-center py-8">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-purple-400" />
                    <p className="text-gray-300 mt-2">Loading articles...</p>
                  </div>
                ) : (
                  <ScrollArea className="h-96">
                    <div className="space-y-3">
                      {articles?.slice(0, 10).map((article: any) => (
                        <div key={article.id} className="bg-black/30 p-4 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="text-white font-medium">{article.title}</h4>
                            <Badge 
                              variant={article.status === 'completed' ? 'default' : 'outline'}
                              className={article.status === 'completed' ? 'bg-green-600' : ''}
                            >
                              {article.workflow_stage}
                            </Badge>
                          </div>
                          <div className="text-sm text-gray-300 space-y-1">
                            <div>
                              <Calendar className="h-3 w-3 inline mr-1" />
                              Created: {new Date(article.created_at).toLocaleString()}
                            </div>
                            <div>
                              <User className="h-3 w-3 inline mr-1" />
                              Customer: {article.customer_id.slice(0, 8)}...
                            </div>
                            <div>
                              <BarChart className="h-3 w-3 inline mr-1" />
                              Status: {article.status}
                            </div>
                          </div>
                          
                          {/* Article Processing Timeline */}
                          <div className="mt-3 pt-3 border-t border-gray-600">
                            <div className="text-xs text-gray-400 font-mono">
                              Processing Timeline:
                              <div className="mt-1">
                                ✓ YouTube Detection → ✓ Preview Generated → 
                                {article.workflow_stage === 'awaiting_final_approval' ? ' Awaiting Approval' : ''}
                                {article.workflow_stage === 'publishing' ? ' Publishing' : ''}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Error Analysis Center */}
          <TabsContent value="errors" className="space-y-6">
            <Card className="bg-white/10 border-white/20">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-red-400" />
                  Error Analysis Center
                </CardTitle>
                <CardDescription className="text-gray-300">
                  Intelligent error categorization and pattern detection
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="text-white font-medium">Error Categories</h4>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between bg-black/30 p-3 rounded">
                        <span className="text-gray-300">Authentication</span>
                        <Badge variant="outline">2</Badge>
                      </div>
                      <div className="flex items-center justify-between bg-black/30 p-3 rounded">
                        <span className="text-gray-300">API Limits</span>
                        <Badge variant="destructive">5</Badge>
                      </div>
                      <div className="flex items-center justify-between bg-black/30 p-3 rounded">
                        <span className="text-gray-300">Data Integrity</span>
                        <Badge variant="outline">1</Badge>
                      </div>
                      <div className="flex items-center justify-between bg-black/30 p-3 rounded">
                        <span className="text-gray-300">System</span>
                        <Badge variant="outline">0</Badge>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <h4 className="text-white font-medium">Recent Errors</h4>
                    <div className="space-y-2 text-sm">
                      <div className="bg-red-500/10 border border-red-500/20 p-3 rounded">
                        <div className="text-red-400 font-medium">API Rate Limit Exceeded</div>
                        <div className="text-gray-300">YouTube API - 2 minutes ago</div>
                        <div className="text-xs text-gray-400 mt-1">
                          <Lightbulb className="h-4 w-4 inline mr-1" />
                          Suggested: Implement exponential backoff
                        </div>
                      </div>
                      <div className="bg-yellow-500/10 border border-yellow-500/20 p-3 rounded">
                        <div className="text-yellow-400 font-medium">Slow Query Detected</div>
                        <div className="text-gray-300">articles table - 5 minutes ago</div>
                        <div className="text-xs text-gray-400 mt-1">
                          <Lightbulb className="h-4 w-4 inline mr-1" />
                          Suggested: Add index on workflow_stage
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Quick Actions & System Overrides */}
          <TabsContent value="actions" className="space-y-6">
            <Card className="bg-white/10 border-white/20">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Settings className="w-5 h-5 text-gray-400" />
                  Quick Actions & System Overrides
                </CardTitle>
                <CardDescription className="text-gray-300">
                  Emergency controls and developer tools
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <Button variant="outline" className="bg-blue-600/20 border-blue-400 text-blue-400 hover:bg-blue-600/30">
                    <RefreshCw className="h-4 w-4 inline mr-1" />
                    Reset Pipeline
                  </Button>
                  <Button variant="outline" className="bg-yellow-600/20 border-yellow-400 text-yellow-400 hover:bg-yellow-600/30">
                    <Zap className="w-4 h-4 mr-2" />
                    Force Retry API
                  </Button>
                  <Button variant="outline" className="bg-red-600/20 border-red-400 text-red-400 hover:bg-red-600/30">
                    <AlertTriangle className="w-4 h-4 mr-2" />
                    Clear User Cache
                  </Button>
                  <Button variant="outline" className="bg-green-600/20 border-green-400 text-green-400 hover:bg-green-600/30">
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Bypass Approval
                  </Button>
                  <Button variant="outline" className="bg-purple-600/20 border-purple-400 text-purple-400 hover:bg-purple-600/30">
                    <Users className="w-4 h-4 mr-2" />
                    Simulate User Action
                  </Button>
                  <Button variant="outline" className="bg-gray-600/20 border-gray-400 text-gray-400 hover:bg-gray-600/30">
                    <Monitor className="w-4 h-4 mr-2" />
                    Toggle Features
                  </Button>
                </div>
                
                <div className="mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
                  <h4 className="text-red-400 font-medium mb-2">⚠️ Emergency Controls</h4>
                  <p className="text-gray-300 text-sm mb-3">
                    These actions affect all users and should only be used in emergency situations.
                  </p>
                  <div className="flex gap-2">
                    <Button variant="destructive" size="sm">
                      🚨 Emergency Stop
                    </Button>
                    <Button variant="destructive" size="sm">
                      <RefreshCw className="h-4 w-4 inline mr-1" />
                      System Reset
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default DevDebugDashboard;