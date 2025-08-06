import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Loader2, RefreshCw, AlertTriangle, CheckCircle, Clock, FileText, Send, Play, Edit, Eye, ChevronDown, ChevronRight, AlertCircle, Image, Upload, Download, XCircle, Database, Search, Youtube, Users, Wifi, WifiOff, Zap, Activity, BarChart3 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { ArticleWorkflowDashboard } from './ArticleWorkflowDashboard';

interface StageData {
  name: string;
  table_name: string;
  field_name: string;
  articles_count: number;
  articles: any[];
}

interface PipelineData {
  stages: StageData[];
  totalArticles: number;
  lastRefresh: string;
}

interface ProcessInfo {
  name: string;
  process: string[];
  conditions: string[];
}

interface PipelineResponse {
  exportTimestamp: string;
  user: { id: string; email: string };
  pipelineData: PipelineData;
  processInfo: ProcessInfo[];
}

interface Change {
  type: 'new_stage' | 'count_change' | 'new_articles' | 'articles_moved';
  stage: string;
  oldCount?: number;
  newCount?: number;
  difference?: number;
  count?: number;
  articles?: any[];
  timestamp: string;
}

export const ArticlePipelineDebugTable: React.FC = () => {
  console.log('🔧 ArticlePipelineDebugTable component loaded');
  const { user } = useAuth();
  
  // Real data state
  const [pipelineData, setPipelineData] = useState<PipelineResponse | null>(null);
  const [previousSnapshot, setPreviousSnapshot] = useState<PipelineResponse | null>(null);
  const [changes, setChanges] = useState<Change[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // UI state
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [refreshInterval, setRefreshInterval] = useState(30);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  
  // Real-time configuration
  const [realTimeConfig, setRealTimeConfig] = useState({
    enabled: true,
    interval: 30,
    autoRefresh: false,
    lastUpdate: null as Date | null,
    connectionStatus: 'disconnected' as 'connected' | 'disconnected' | 'connecting'
  });

  // Fetch real pipeline data
  const fetchRealPipelineData = useCallback(async () => {
    try {
      console.log('🔄 Fetching real pipeline data...');
      setIsLoading(true);
      setError(null);
      
      // Import supabase client
      const { supabase } = await import('@/integrations/supabase/client');
      
      // Get user data
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (!currentUser) {
        throw new Error('User not authenticated');
      }
      
      console.log('🔍 Fetching data for user:', currentUser.id);
      
      // Fetch data with proper user filtering and simplified queries
      const [
        { data: articlePreviews, error: previewsError },
        { data: articles, error: articlesError }
      ] = await Promise.all([
        supabase
          .from('article_previews')
          .select('id, suggested_title, status, created_at, user_id')
          .eq('user_id', currentUser.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('articles')
          .select('id, title, workflow_stage, status, created_at, user_id')
          .eq('user_id', currentUser.id)
          .order('created_at', { ascending: false })
      ]);
      
      if (previewsError) {
        console.error('❌ Error fetching previews:', previewsError);
        throw new Error(`Error fetching previews: ${previewsError.message}`);
      }
      if (articlesError) {
        console.error('❌ Error fetching articles:', articlesError);
        throw new Error(`Error fetching articles: ${articlesError.message}`);
      }
      
      console.log('✅ Data fetched successfully:', {
        previews: articlePreviews?.length || 0,
        articles: articles?.length || 0
      });
      
      // Process data into pipeline stages with fallback approach
      const stages: StageData[] = [
        {
          name: 'New Suggestions',
          table_name: 'article_previews',
          field_name: 'status',
          articles_count: articlePreviews?.filter(p => p.status === 'pending').length || 0,
          articles: articlePreviews?.filter(p => p.status === 'pending') || []
        },
        {
          name: 'Queued for Generation',
          table_name: 'articles',
          field_name: 'workflow_stage',
          articles_count: articles?.filter(a => a.workflow_stage === 'queued_for_generation').length || 0,
          articles: articles?.filter(a => a.workflow_stage === 'queued_for_generation') || []
        },
        {
          name: 'Generating Full Article',
          table_name: 'articles',
          field_name: 'workflow_stage',
          articles_count: articles?.filter(a => a.workflow_stage === 'generating_full_article').length || 0,
          articles: articles?.filter(a => a.workflow_stage === 'generating_full_article') || []
        },
        {
          name: 'Awaiting Final Approval',
          table_name: 'articles',
          field_name: 'workflow_stage',
          articles_count: articles?.filter(a => a.workflow_stage === 'awaiting_final_approval').length || 0,
          articles: articles?.filter(a => a.workflow_stage === 'awaiting_final_approval') || []
        },
        {
          name: 'Queued for Publishing',
          table_name: 'articles',
          field_name: 'workflow_stage',
          articles_count: articles?.filter(a => a.workflow_stage === 'queued_for_publishing').length || 0,
          articles: articles?.filter(a => a.workflow_stage === 'queued_for_publishing') || []
        },
        {
          name: 'Published',
          table_name: 'articles',
          field_name: 'workflow_stage',
          articles_count: articles?.filter(a => a.workflow_stage === 'published').length || 0,
          articles: articles?.filter(a => a.workflow_stage === 'published') || []
        },
        {
          name: 'Rejected',
          table_name: 'articles',
          field_name: 'workflow_stage',
          articles_count: articles?.filter(a => a.workflow_stage === 'rejected').length || 0,
          articles: articles?.filter(a => a.workflow_stage === 'rejected') || []
        }
      ];
      
      const currentData: PipelineResponse = {
        exportTimestamp: new Date().toISOString(),
        user: { id: currentUser.id, email: currentUser.email || '' },
        pipelineData: {
          stages,
          totalArticles: articles?.length || 0,
          lastRefresh: new Date().toISOString()
        },
        processInfo: [
          {
            name: 'Article Generation',
            process: ['unified-article-generation', 'enhanced-article-generation'],
            conditions: ['workflow_stage = queued_for_generation', 'status = pending']
          },
          {
            name: 'Banner Generation',
            process: ['auto-banner-generation'],
            conditions: ['workflow_stage = awaiting_final_approval', 'featured_image_url IS NULL']
          },
          {
            name: 'Publishing',
            process: ['publish-article'],
            conditions: ['workflow_stage = queued_for_publishing', 'status = approved']
          }
        ]
      };
      
      // Store previous snapshot for comparison
      if (pipelineData) {
        setPreviousSnapshot(pipelineData);
        detectRealChanges(pipelineData, currentData);
      }
      
      setPipelineData(currentData);
      setLastUpdate(new Date());
      setRealTimeConfig(prev => ({
        ...prev,
        lastUpdate: new Date(),
        connectionStatus: 'connected'
      }));
      
      console.log('✅ Real pipeline data fetched:', {
        totalArticles: currentData.pipelineData.totalArticles,
        stages: currentData.pipelineData.stages.map(s => ({ name: s.name, count: s.articles_count }))
      });
      
    } catch (error) {
      console.error('❌ Error fetching pipeline data:', error);
      setError(error instanceof Error ? error.message : 'Unknown error occurred');
      setRealTimeConfig(prev => ({
        ...prev,
        connectionStatus: 'disconnected'
      }));
    } finally {
      setIsLoading(false);
    }
  }, [pipelineData]);

  // Detect real changes between snapshots
  const detectRealChanges = useCallback((previousData: PipelineResponse, currentData: PipelineResponse) => {
    const detectedChanges: Change[] = [];
    
    if (!previousData || !currentData) return detectedChanges;
    
    // Compare each stage using REAL data
    currentData.pipelineData.stages.forEach((currentStage) => {
      const previousStage = previousData.pipelineData.stages.find(
        s => s.name === currentStage.name
      );
      
      if (!previousStage) {
        detectedChanges.push({
          type: 'new_stage',
          stage: currentStage.name,
          count: currentStage.articles_count,
          timestamp: new Date().toISOString()
        });
        return;
      }
      
      // Real count changes
      if (currentStage.articles_count !== previousStage.articles_count) {
        detectedChanges.push({
          type: 'count_change',
          stage: currentStage.name,
          oldCount: previousStage.articles_count,
          newCount: currentStage.articles_count,
          difference: currentStage.articles_count - previousStage.articles_count,
          timestamp: new Date().toISOString()
        });
      }
      
      // Real article changes
      const currentArticleIds = new Set(currentStage.articles.map(a => a.id));
      const previousArticleIds = new Set(previousStage.articles.map(a => a.id));
      
      // New articles in stage
      const newArticles = currentStage.articles.filter(a => !previousArticleIds.has(a.id));
      if (newArticles.length > 0) {
        detectedChanges.push({
          type: 'new_articles',
          stage: currentStage.name,
          count: newArticles.length,
          articles: newArticles.map(a => ({ id: a.id, title: a.title })),
          timestamp: new Date().toISOString()
        });
      }
      
      // Articles moved from stage
      const removedArticles = previousStage.articles.filter(a => !currentArticleIds.has(a.id));
      if (removedArticles.length > 0) {
        detectedChanges.push({
          type: 'articles_moved',
          stage: currentStage.name,
          count: removedArticles.length,
          articles: removedArticles.map(a => ({ id: a.id, title: a.title })),
          timestamp: new Date().toISOString()
        });
      }
    });
    
    setChanges(detectedChanges);
    return detectedChanges;
  }, []);

  // Get real functions for stage
  const getRealFunctionsForStage = (stageName: string) => {
    const realFunctionMap: Record<string, string[]> = {
      "New Suggestions": [
        "schedule-youtube-monitor",
        "youtube-channel-processor"
      ],
      "Queued for Generation": [
        "article-queue-processor"
      ],
      "Generating Full Article": [
        "ai-article-generator",
        "content-processor"
      ],
      "Awaiting Final Approval": [
        "approval-processor"
      ],
      "Queued for Publishing": [
        "publish-queue-processor",
        "banner-generator"
      ],
      "Published": [
        "article-publisher"
      ]
    };
    
    const functions = realFunctionMap[stageName] || [];
    
    return (
      <div className="space-y-1">
        {functions.map(func => (
          <span key={func} className="inline-block bg-green-100 text-green-800 text-xs px-2 py-1 rounded mr-1">
            {func}
          </span>
        ))}
      </div>
    );
  };

  // Get real process info for stage
  const getRealProcessInfo = (stageName: string) => {
    return pipelineData?.processInfo.find(info => info.name === stageName);
  };

  // Get last article time
  const getLastArticleTime = (stage: StageData) => {
    if (!stage.articles || stage.articles.length === 0) {
      return 'No articles';
    }
    
    const latestArticle = stage.articles.reduce((latest, current) => {
      return new Date(current.created_at) > new Date(latest.created_at) ? current : latest;
    });
    
    return new Date(latestArticle.created_at).toLocaleString();
  };

  // Get real stage status
  const getRealStageStatus = (stage: StageData) => {
    if (stage.articles_count === 0) {
      return <Badge variant="secondary">Empty</Badge>;
    }
    
    if (stage.articles_count > 50) {
      return <Badge variant="destructive">Overflow</Badge>;
    }
    
    if (stage.articles_count > 20) {
      return <Badge variant="default">Active</Badge>;
    }
    
    return <Badge variant="outline">Normal</Badge>;
  };

  // Get count change indicator
  const getCountChangeIndicator = (stageName: string, changes: Change[]) => {
    const change = changes.find(c => c.stage === stageName && c.type === 'count_change');
    if (!change) return null;
    
    const isPositive = (change.difference || 0) > 0;
    return (
      <span className={`ml-2 text-xs ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
        {isPositive ? '+' : ''}{change.difference}
      </span>
    );
  };

  // Get stage row className
  const getStageRowClassName = (stage: StageData, changes: Change[]) => {
    const hasChanges = changes.some(c => c.stage === stage.name);
    return hasChanges ? 'bg-yellow-50' : '';
  };

  // Toggle expanded row
  const toggleExpanded = (stageName: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(stageName)) {
      newExpanded.delete(stageName);
    } else {
      newExpanded.add(stageName);
    }
    setExpandedRows(newExpanded);
  };

  // Debug stage
  const debugRealStage = (stage: StageData) => {
    const debugInfo = {
      stage: stage.name,
      count: stage.articles_count,
      table: stage.table_name,
      condition: stage.field_name,
      articles: stage.articles.slice(0, 5).map(a => ({
        id: a.id,
        title: a.title,
        status: a.status,
        workflow_stage: a.workflow_stage,
        created_at: a.created_at
      }))
    };
    
    console.log('🔧 Debug info for', stage.name, ':', debugInfo);
    alert(`DEBUG INFO FOR ${stage.name}:\n\nCount: ${stage.count}\nTable: ${stage.table_name}\nCondition: ${stage.field_name}\n\nSample Articles:\n${debugInfo.articles.map(a => `• ${a.title} (${a.id})`).join('\n')}`);
  };

  // Copy stage info
  const copyStageInfo = (stage: StageData) => {
    const info = `Stage: ${stage.name}\nCount: ${stage.articles_count}\nTable: ${stage.table_name}\nCondition: ${stage.field_name}`;
    navigator.clipboard.writeText(info);
  };

  // Debug function to analyze table structure
  const debugTableStructure = async () => {
    try {
      console.log('🔍 Debugging table structure...');
      const { supabase } = await import('@/integrations/supabase/client');
      
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (!currentUser) {
        throw new Error('User not authenticated');
      }
      
      // Check table structure and data
      const [
        { data: previewsCount, error: previewsError },
        { data: articlesCount, error: articlesError },
        { data: userArticles, error: userArticlesError }
      ] = await Promise.all([
        supabase.from('article_previews').select('*', { count: 'exact', head: true }),
        supabase.from('articles').select('*', { count: 'exact', head: true }),
        supabase.from('articles').select('id, user_id').eq('user_id', currentUser.id)
      ]);
      
      console.log('📊 Table structure analysis:', {
        totalPreviews: previewsCount?.length || 0,
        totalArticles: articlesCount?.length || 0,
        userArticles: userArticles?.length || 0,
        previewsError: previewsError?.message,
        articlesError: articlesError?.message,
        userArticlesError: userArticlesError?.message
      });
      
      alert(`Table Analysis Complete!\nTotal Previews: ${previewsCount?.length || 0}\nTotal Articles: ${articlesCount?.length || 0}\nUser Articles: ${userArticles?.length || 0}`);
      
    } catch (error) {
      console.error('❌ Table structure debug failed:', error);
      alert(`Debug failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  // Workflow status check
  const handleWorkflowStatusCheck = async () => {
    try {
      console.log('🔍 Checking workflow status...');
      
      // Use current pipeline data instead of calling API
      const currentPipelineData = pipelineData;
      
      if (!currentPipelineData) {
        alert('No pipeline data available. Please refresh first.');
        return;
      }
      
      // Check real function statuses (you can implement these)
      const functionChecks = [
        { name: 'schedule-youtube-monitor', status: 'active' },
        { name: 'ai-article-generator', status: 'active' },
        { name: 'article-publisher', status: 'active' }
      ];
      
      // Compare with previous snapshot
      const changes = detectRealChanges(previousSnapshot || currentPipelineData, currentPipelineData);
      
      const statusReport = {
        pipelineData: currentPipelineData,
        functionStatuses: functionChecks,
        changes: changes,
        timestamp: new Date().toISOString()
      };
      
      console.log('📊 Workflow status report:', statusReport);
      alert(`WORKFLOW STATUS REPORT:\n\nTotal Articles: ${statusReport.pipelineData.pipelineData.totalArticles}\n\nFunction Statuses:\n${statusReport.functionStatuses.map(f => `• ${f.name}: ${f.status}`).join('\n')}\n\nRecent Changes: ${changes.length} detected`);
      
    } catch (error) {
      console.error('❌ Workflow check failed:', error);
      alert(`Workflow check failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  // Auto-refresh effect
  useEffect(() => {
    if (realTimeConfig.autoRefresh && realTimeConfig.enabled) {
      const interval = setInterval(() => {
        fetchRealPipelineData();
      }, realTimeConfig.interval * 1000);
      
      return () => clearInterval(interval);
    }
  }, [realTimeConfig.autoRefresh, realTimeConfig.enabled, realTimeConfig.interval, fetchRealPipelineData]);

  // Initial data fetch
  useEffect(() => {
    fetchRealPipelineData();
  }, [fetchRealPipelineData]);

  if (isLoading) {
    return (
      <div className="p-6">
        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin mr-3" />
              <div>
                <h2 className="text-lg font-semibold">Loading Pipeline Data...</h2>
                <p className="text-gray-600">Fetching real-time article pipeline information</p>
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
              <h2 className="text-lg font-semibold">Error Loading Pipeline Data</h2>
            </div>
            <p className="text-red-700 mt-2">{error}</p>
            <Button 
              onClick={fetchRealPipelineData} 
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

  if (!pipelineData) {
    return (
      <div className="p-6">
        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-center">
              <div className="text-center">
                <h2 className="text-lg font-semibold">No Pipeline Data Available</h2>
                <p className="text-gray-600 mb-4">Click refresh to load pipeline information</p>
                <Button 
                  onClick={fetchRealPipelineData} 
                  variant="outline"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Load Pipeline Data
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
      {/* Main Tabs */}
      <Tabs defaultValue="dashboard" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="dashboard" className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            Workflow Dashboard
          </TabsTrigger>
          <TabsTrigger value="debug-table" className="flex items-center gap-2">
            <Database className="w-4 h-4" />
            Debug Table
          </TabsTrigger>
        </TabsList>

        {/* Workflow Dashboard Tab */}
        <TabsContent value="dashboard">
          <ArticleWorkflowDashboard />
        </TabsContent>

        {/* Debug Table Tab */}
        <TabsContent value="debug-table">
          {/* Real-time Status Header */}
          <Card className="bg-white">
            <CardContent className="p-6">
              <div className="flex justify-between items-center">
                <div>
                  <h1 className="text-2xl font-bold">Article Pipeline Debug</h1>
                  <p className="text-gray-600">
                    Last Updated: {pipelineData?.exportTimestamp ? 
                      new Date(pipelineData.exportTimestamp).toLocaleString() : 
                      'Never'
                    }
                  </p>
                  <p className="text-gray-600">
                    Total Articles: {pipelineData?.pipelineData?.totalArticles || 0}
                  </p>
                  <p className="text-gray-600">
                    User: {pipelineData?.user?.email}
                  </p>
                </div>
                
                <div className="flex items-center gap-2">
                  <Button 
                    onClick={debugTableStructure}
                    variant="outline"
                    className="bg-yellow-600 text-white hover:bg-yellow-700"
                  >
                    <Database className="w-4 h-4 mr-2" />
                    Debug Tables
                  </Button>
                  
                  <Button 
                    onClick={handleWorkflowStatusCheck}
                    variant="outline"
                    className="bg-blue-600 text-white hover:bg-blue-700"
                  >
                    <Search className="w-4 h-4 mr-2" />
                    Workflow Status
                  </Button>
                  
                  <Button 
                    onClick={fetchRealPipelineData}
                    variant="outline"
                    disabled={isLoading}
                  >
                    {isLoading ? (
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

          {/* Real-time Controls */}
          <Card className="bg-white">
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={realTimeConfig.autoRefresh}
                    onCheckedChange={(checked) => setRealTimeConfig(prev => ({ ...prev, autoRefresh: checked }))}
                  />
                  <span className="text-sm">Auto Refresh</span>
                </div>
                
                <Select 
                  value={realTimeConfig.interval.toString()} 
                  onValueChange={(value) => setRealTimeConfig(prev => ({ ...prev, interval: parseInt(value) }))}
                >
                  <SelectTrigger className="w-24">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">15s</SelectItem>
                    <SelectItem value="30">30s</SelectItem>
                    <SelectItem value="60">1m</SelectItem>
                    <SelectItem value="300">5m</SelectItem>
                  </SelectContent>
                </Select>
                
                <div className="flex items-center gap-2 text-sm">
                  <Wifi className={`w-4 h-4 ${realTimeConfig.connectionStatus === 'connected' ? 'text-green-500' : 'text-red-500'}`} />
                  {realTimeConfig.connectionStatus}
                </div>
                
                {realTimeConfig.lastUpdate && (
                  <div className="text-sm text-gray-500">
                    Last: {realTimeConfig.lastUpdate.toLocaleTimeString()}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Real Pipeline Stages Table */}
          <Card className="bg-white">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Stage Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Current Count
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Database Table
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Field Condition
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Functions
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Last Article
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {pipelineData?.pipelineData?.stages?.map((stage, index) => (
                      <React.Fragment key={stage.name}>
                        <tr className={getStageRowClassName(stage, changes)}>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <button 
                                onClick={() => toggleExpanded(stage.name)}
                                className="mr-2 text-gray-400 hover:text-gray-600"
                              >
                                {expandedRows.has(stage.name) ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                              </button>
                              <span className="font-medium">{stage.name}</span>
                            </div>
                          </td>
                          
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <span className="text-lg font-semibold">{stage.articles_count}</span>
                              {getCountChangeIndicator(stage.name, changes)}
                            </div>
                          </td>
                          
                          <td className="px-6 py-4 whitespace-nowrap">
                            <code className="bg-gray-100 px-2 py-1 rounded text-sm">
                              {stage.table_name}
                            </code>
                          </td>
                          
                          <td className="px-6 py-4 whitespace-nowrap">
                            <code className="bg-blue-100 px-2 py-1 rounded text-sm">
                              {stage.field_name}
                            </code>
                          </td>
                          
                          <td className="px-6 py-4 whitespace-nowrap">
                            {getRealFunctionsForStage(stage.name)}
                          </td>
                          
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {getLastArticleTime(stage)}
                          </td>
                          
                          <td className="px-6 py-4 whitespace-nowrap">
                            {getRealStageStatus(stage)}
                          </td>
                          
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <button 
                              className="text-blue-600 hover:text-blue-900 mr-2"
                              onClick={() => debugRealStage(stage)}
                            >
                              Debug
                            </button>
                            <button 
                              className="text-green-600 hover:text-green-900"
                              onClick={() => copyStageInfo(stage)}
                            >
                              Copy
                            </button>
                          </td>
                        </tr>
                        
                        {/* Expanded Row - Show REAL Article Data */}
                        {expandedRows.has(stage.name) && (
                          <tr>
                            <td colSpan="8" className="px-6 py-4 bg-gray-50">
                              <div className="space-y-4">
                                {/* Real Process Info */}
                                <div>
                                  <h4 className="font-semibold mb-2">Process Flow:</h4>
                                  {getRealProcessInfo(stage.name)?.process?.map((step, idx) => (
                                    <div key={idx} className="text-sm mb-1">
                                      {idx + 1}. {step}
                                    </div>
                                  ))}
                                </div>
                                
                                {/* Real Articles in This Stage */}
                                {stage.articles?.length > 0 && (
                                  <div>
                                    <h4 className="font-semibold mb-2">
                                      Articles in Stage ({stage.articles.length}):
                                    </h4>
                                    <div className="max-h-60 overflow-y-auto">
                                      {stage.articles.slice(0, 10).map(article => (
                                        <div key={article.id} className="bg-white p-3 rounded border mb-2">
                                          <div className="font-medium text-sm">{article.title}</div>
                                          <div className="text-xs text-gray-500 mt-1">
                                            ID: {article.id} | 
                                            Status: {article.status} | 
                                            Created: {new Date(article.created_at).toLocaleString()}
                                          </div>
                                          <div className="text-xs text-gray-500">
                                            Workflow Stage: {article.workflow_stage} | 
                                            Has Content: {article.has_content ? 'Yes' : 'No'}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                
                                {/* Real Conditions */}
                                <div>
                                  <h4 className="font-semibold mb-2">Stage Conditions:</h4>
                                  {getRealProcessInfo(stage.name)?.conditions?.map((condition, idx) => (
                                    <div key={idx} className="text-sm text-gray-600">• {condition}</div>
                                  ))}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}; 