import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Play, 
  RotateCcw, 
  List, 
  Hash, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  Youtube,
  FileText,
  Image,
  Send,
  Monitor,
  Settings
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface PipelineStage {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  table: string;
  condition: string;
  color: string;
}

const PIPELINE_STAGES: PipelineStage[] = [
  {
    id: 'new_suggestions',
    name: 'New Suggestions',
    description: 'Process pending article previews for approval',
    icon: <FileText className="h-4 w-4" />,
    table: 'article_previews',
    condition: "status = 'pending'",
    color: 'bg-blue-500'
  },
  {
    id: 'queued_generation',
    name: 'Queued for Generation',
    description: 'Process articles queued for AI generation',
    icon: <Clock className="h-4 w-4" />,
    table: 'articles',
    condition: "workflow_stage = 'queued_for_generation'",
    color: 'bg-yellow-500'
  },
  {
    id: 'generating_article',
    name: 'Generating Full Article',
    description: 'Monitor article generation progress',
    icon: <Settings className="h-4 w-4" />,
    table: 'articles',
    condition: "workflow_stage = 'generating_full_article'",
    color: 'bg-orange-500'
  },
  {
    id: 'awaiting_approval',
    name: 'Awaiting Final Approval',
    description: 'Process articles awaiting final approval',
    icon: <CheckCircle className="h-4 w-4" />,
    table: 'articles',
    condition: "workflow_stage = 'awaiting_final_approval'",
    color: 'bg-purple-500'
  },
  {
    id: 'generating_banner',
    name: 'Generating Banner',
    description: 'Generate banner images for approved articles',
    icon: <Image className="h-4 w-4" />,
    table: 'articles',
    condition: "workflow_stage = 'generating_banner'",
    color: 'bg-indigo-500'
  },
  {
    id: 'queued_publishing',
    name: 'Queued for Publishing',
    description: 'Process articles queued for publishing',
    icon: <Send className="h-4 w-4" />,
    table: 'articles',
    condition: "workflow_stage = 'queued_for_publishing'",
    color: 'bg-green-500'
  },
  {
    id: 'published',
    name: 'Published',
    description: 'Monitor published articles',
    icon: <CheckCircle className="h-4 w-4" />,
    table: 'articles',
    condition: "status = 'published'",
    color: 'bg-emerald-500'
  },
  {
    id: 'youtube_monitor',
    name: 'YouTube Monitor',
    description: 'Monitor YouTube channels for new videos',
    icon: <Youtube className="h-4 w-4" />,
    table: 'youtube_channels',
    condition: "monitoring_enabled = true AND active_status = true",
    color: 'bg-red-500'
  },
  {
    id: 'content_queue',
    name: 'Content Queue',
    description: 'Process pending content queue items',
    icon: <List className="h-4 w-4" />,
    table: 'content_queue',
    condition: "status = 'pending'",
    color: 'bg-gray-500'
  },
  {
    id: 'stuck_articles',
    name: 'Stuck Articles',
    description: 'Fix articles stuck in processing for over 1 hour',
    icon: <AlertTriangle className="h-4 w-4" />,
    table: 'articles',
    condition: "workflow_stage IN ('generating_full_article', 'generating_banner') AND updated_at < NOW() - INTERVAL '1 hour'",
    color: 'bg-red-600'
  }
];

interface StageStatus {
  stage: string;
  count: number;
  lastChecked: string;
  status: 'idle' | 'processing' | 'success' | 'error';
  message?: string;
}

export function PipelineTriggerManager() {
  const { user } = useAuth();
  const [stageStatuses, setStageStatuses] = useState<StageStatus[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedAction, setSelectedAction] = useState<'trigger' | 'count' | 'list' | 'reset'>('trigger');
  const [results, setResults] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // Load initial counts
  useEffect(() => {
    loadStageCounts();
  }, []);

  const loadStageCounts = async () => {
    setLoading(true);
    const statuses: StageStatus[] = [];

    for (const stage of PIPELINE_STAGES) {
      try {
        // Use type assertion for dynamic table access
        const { data, error } = await (supabase as any)
          .from(stage.table)
          .select('id', { count: 'exact' })
          .or(stage.condition);

        if (error) {
          statuses.push({
            stage: stage.id,
            count: 0,
            lastChecked: new Date().toISOString(),
            status: 'error',
            message: error.message
          });
        } else {
          statuses.push({
            stage: stage.id,
            count: data?.length || 0,
            lastChecked: new Date().toISOString(),
            status: 'idle'
          });
        }
      } catch (error) {
        statuses.push({
          stage: stage.id,
          count: 0,
          lastChecked: new Date().toISOString(),
          status: 'error',
          message: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    setStageStatuses(statuses);
    setLoading(false);
  };

  const triggerStage = async (stageId: string) => {
    if (!user) return;

    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const { data, error } = await supabase.functions.invoke('manual-pipeline-trigger', {
        body: {
          stage: stageId,
          user_id: user.id,
          customer_id: user.id, // You might want to get this from user context
          action: selectedAction,
          limit: 10
        }
      });

      if (error) throw error;

      setResults(data);
      
      // Update the stage status
      setStageStatuses(prev => prev.map(status => 
        status.stage === stageId 
          ? { ...status, status: 'success', lastChecked: new Date().toISOString() }
          : status
      ));

    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unknown error');
      
      // Update the stage status
      setStageStatuses(prev => prev.map(status => 
        status.stage === stageId 
          ? { ...status, status: 'error', message: error instanceof Error ? error.message : 'Unknown error' }
          : status
      ));
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'idle': return 'bg-gray-100 text-gray-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      case 'success': return 'bg-green-100 text-green-800';
      case 'error': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'idle': return <Clock className="h-4 w-4" />;
      case 'processing': return <Settings className="h-4 w-4 animate-spin" />;
      case 'success': return <CheckCircle className="h-4 w-4" />;
      case 'error': return <AlertTriangle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Monitor className="h-5 w-5" />
            Pipeline Trigger Manager
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Action Selector */}
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium">Action:</span>
              <div className="flex gap-2">
                <Button
                  variant={selectedAction === 'trigger' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedAction('trigger')}
                >
                  <Play className="h-4 w-4 mr-1" />
                  Trigger
                </Button>
                <Button
                  variant={selectedAction === 'count' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedAction('count')}
                >
                  <Hash className="h-4 w-4 mr-1" />
                  Count
                </Button>
                <Button
                  variant={selectedAction === 'list' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedAction('list')}
                >
                  <List className="h-4 w-4 mr-1" />
                  List
                </Button>
                <Button
                  variant={selectedAction === 'reset' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedAction('reset')}
                >
                  <RotateCcw className="h-4 w-4 mr-1" />
                  Reset
                </Button>
              </div>
            </div>

            {/* Refresh Button */}
            <Button onClick={loadStageCounts} disabled={loading}>
              <RotateCcw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh Counts
            </Button>

            {/* Error Display */}
            {error && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Results Display */}
            {results && (
              <Card>
                <CardHeader>
                  <CardTitle>Results</CardTitle>
                </CardHeader>
                <CardContent>
                  <pre className="text-sm bg-gray-100 p-4 rounded overflow-auto">
                    {JSON.stringify(results, null, 2)}
                  </pre>
                </CardContent>
              </Card>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Pipeline Stages */}
      <Tabs defaultValue="pipeline" className="w-full">
        <TabsList>
          <TabsTrigger value="pipeline">Pipeline Stages</TabsTrigger>
          <TabsTrigger value="monitoring">Monitoring</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
        </TabsList>

        <TabsContent value="pipeline" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {PIPELINE_STAGES.slice(0, 7).map((stage) => {
              const status = stageStatuses.find(s => s.stage === stage.id);
              return (
                <Card key={stage.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`p-2 rounded ${stage.color} text-white`}>
                          {stage.icon}
                        </div>
                        <div>
                          <CardTitle className="text-sm">{stage.name}</CardTitle>
                          <p className="text-xs text-muted-foreground">{stage.description}</p>
                        </div>
                      </div>
                      <Badge variant="secondary" className={getStatusColor(status?.status || 'idle')}>
                        {getStatusIcon(status?.status || 'idle')}
                        {status?.count || 0}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Button
                      onClick={() => triggerStage(stage.id)}
                      disabled={loading}
                      className="w-full"
                      size="sm"
                    >
                      {selectedAction === 'trigger' && <Play className="h-4 w-4 mr-2" />}
                      {selectedAction === 'count' && <Hash className="h-4 w-4 mr-2" />}
                      {selectedAction === 'list' && <List className="h-4 w-4 mr-2" />}
                      {selectedAction === 'reset' && <RotateCcw className="h-4 w-4 mr-2" />}
                      {selectedAction.charAt(0).toUpperCase() + selectedAction.slice(1)} {stage.name}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="monitoring" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PIPELINE_STAGES.slice(7, 9).map((stage) => {
              const status = stageStatuses.find(s => s.stage === stage.id);
              return (
                <Card key={stage.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`p-2 rounded ${stage.color} text-white`}>
                          {stage.icon}
                        </div>
                        <div>
                          <CardTitle className="text-sm">{stage.name}</CardTitle>
                          <p className="text-xs text-muted-foreground">{stage.description}</p>
                        </div>
                      </div>
                      <Badge variant="secondary" className={getStatusColor(status?.status || 'idle')}>
                        {getStatusIcon(status?.status || 'idle')}
                        {status?.count || 0}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Button
                      onClick={() => triggerStage(stage.id)}
                      disabled={loading}
                      className="w-full"
                      size="sm"
                    >
                      {selectedAction === 'trigger' && <Play className="h-4 w-4 mr-2" />}
                      {selectedAction === 'count' && <Hash className="h-4 w-4 mr-2" />}
                      {selectedAction === 'list' && <List className="h-4 w-4 mr-2" />}
                      {selectedAction === 'reset' && <RotateCcw className="h-4 w-4 mr-2" />}
                      {selectedAction.charAt(0).toUpperCase() + selectedAction.slice(1)} {stage.name}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="maintenance" className="space-y-4">
          <div className="grid grid-cols-1 gap-4">
            {PIPELINE_STAGES.slice(9).map((stage) => {
              const status = stageStatuses.find(s => s.stage === stage.id);
              return (
                <Card key={stage.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`p-2 rounded ${stage.color} text-white`}>
                          {stage.icon}
                        </div>
                        <div>
                          <CardTitle className="text-sm">{stage.name}</CardTitle>
                          <p className="text-xs text-muted-foreground">{stage.description}</p>
                        </div>
                      </div>
                      <Badge variant="secondary" className={getStatusColor(status?.status || 'idle')}>
                        {getStatusIcon(status?.status || 'idle')}
                        {status?.count || 0}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Button
                      onClick={() => triggerStage(stage.id)}
                      disabled={loading}
                      className="w-full"
                      size="sm"
                    >
                      {selectedAction === 'trigger' && <Play className="h-4 w-4 mr-2" />}
                      {selectedAction === 'count' && <Hash className="h-4 w-4 mr-2" />}
                      {selectedAction === 'list' && <List className="h-4 w-4 mr-2" />}
                      {selectedAction === 'reset' && <RotateCcw className="h-4 w-4 mr-2" />}
                      {selectedAction.charAt(0).toUpperCase() + selectedAction.slice(1)} {stage.name}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
} 