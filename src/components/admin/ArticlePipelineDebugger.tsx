import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
  Calendar
} from 'lucide-react';

interface PipelineStage {
  id: string;
  name: string;
  description: string;
  functions: PipelineFunction[];
  status: 'pending' | 'processing' | 'completed' | 'failed';
  estimatedTime?: string;
}

interface PipelineFunction {
  name: string;
  lastUsed?: string;
  status: 'success' | 'failed' | 'unknown';
  errorMessage?: string;
  responseTime?: number;
}

const ArticlePipelineDebugger = () => {
  const [expandedStages, setExpandedStages] = useState<Set<string>>(new Set());

  // Define the article pipeline stages with their function calls and mock data
  const pipelineStages: PipelineStage[] = [
    {
      id: 'preview-generation',
      name: 'Article Preview Generation',
      description: 'Generate initial article previews from YouTube video content',
      functions: [
        {
          name: 'youtube-monitor',
          lastUsed: '2025-01-30T10:15:30Z',
          status: 'success',
          responseTime: 1200
        },
        {
          name: 'content-processor',
          lastUsed: '2025-01-30T10:16:45Z',
          status: 'success',
          responseTime: 800
        },
        {
          name: 'article-generator (preview mode)',
          lastUsed: '2025-01-30T10:17:20Z',
          status: 'success',
          responseTime: 1500
        },
        {
          name: 'generate-articles (isPreview: true)',
          lastUsed: '2025-01-30T10:18:10Z',
          status: 'success',
          responseTime: 2000
        }
      ],
      status: 'completed'
    },
    {
      id: 'hierarchical-prompt',
      name: 'Hierarchical Prompt Generation',
      description: 'Generate structured prompts using user strategy settings',
      functions: [
        {
          name: 'generate-hierarchical-prompt',
          lastUsed: '2025-01-30T10:19:30Z',
          status: 'success',
          responseTime: 900
        },
        {
          name: 'validate-user-settings',
          lastUsed: '2025-01-30T10:19:45Z',
          status: 'success',
          responseTime: 150
        },
        {
          name: 'transform-to-hierarchical',
          lastUsed: '2025-01-30T10:20:00Z',
          status: 'success',
          responseTime: 300
        }
      ],
      status: 'completed'
    },
    {
      id: 'article-generation',
      name: 'Full Article Generation',
      description: 'Generate complete articles using AI models',
      functions: [
        {
          name: 'generate-articles (isFullArticle: true)',
          lastUsed: '2025-01-30T10:21:15Z',
          status: 'failed',
          errorMessage: 'OpenAI API key not configured',
          responseTime: 5000
        },
        {
          name: 'openai-api-call',
          lastUsed: '2025-01-30T10:21:20Z',
          status: 'failed',
          errorMessage: 'Authentication failed',
          responseTime: 100
        },
        {
          name: 'claude-api-call',
          lastUsed: '2025-01-30T10:21:25Z',
          status: 'success',
          responseTime: 3500
        },
        {
          name: 'content-parsing',
          lastUsed: '2025-01-30T10:21:30Z',
          status: 'success',
          responseTime: 200
        },
        {
          name: 'quality-validation',
          lastUsed: '2025-01-30T10:21:35Z',
          status: 'success',
          responseTime: 400
        }
      ],
      status: 'processing'
    },
    {
      id: 'content-enhancement',
      name: 'Content Enhancement',
      description: 'Enhance article content with additional features',
      functions: [
        {
          name: 'article-enhancement-service',
          lastUsed: '2025-01-30T09:45:20Z',
          status: 'success',
          responseTime: 1200
        },
        {
          name: 'seo-optimization',
          lastUsed: '2025-01-30T09:46:10Z',
          status: 'success',
          responseTime: 800
        },
        {
          name: 'brand-integration',
          lastUsed: '2025-01-30T09:47:00Z',
          status: 'failed',
          errorMessage: 'Brand settings not found',
          responseTime: 1500
        },
        {
          name: 'content-validation',
          lastUsed: '2025-01-30T09:47:30Z',
          status: 'success',
          responseTime: 300
        }
      ],
      status: 'pending'
    },
    {
      id: 'banner-generation',
      name: 'Banner Generation',
      description: 'Generate article banners and visual assets',
      functions: [
        {
          name: 'generate-article-banner',
          lastUsed: '2025-01-30T08:30:15Z',
          status: 'success',
          responseTime: 2500
        },
        {
          name: 'dalle-banner-service',
          lastUsed: '2025-01-30T08:31:00Z',
          status: 'failed',
          errorMessage: 'DALL-E API quota exceeded',
          responseTime: 3000
        },
        {
          name: 'enhanced-dalle-banner-service',
          lastUsed: '2025-01-30T08:32:00Z',
          status: 'success',
          responseTime: 2800
        },
        {
          name: 'banner-validation',
          lastUsed: '2025-01-30T08:32:30Z',
          status: 'success',
          responseTime: 200
        }
      ],
      status: 'pending'
    },
    {
      id: 'final-approval',
      name: 'Final Approval & Publishing',
      description: 'Final review and publishing workflow',
      functions: [
        {
          name: 'approve-preview-standalone',
          lastUsed: '2025-01-30T07:15:45Z',
          status: 'success',
          responseTime: 1800
        },
        {
          name: 'update-article-status',
          lastUsed: '2025-01-30T07:16:10Z',
          status: 'success',
          responseTime: 150
        },
        {
          name: 'publish-article',
          lastUsed: '2025-01-30T07:16:30Z',
          status: 'failed',
          errorMessage: 'Database connection timeout',
          responseTime: 5000
        },
        {
          name: 'notification-service',
          lastUsed: '2025-01-30T07:17:00Z',
          status: 'success',
          responseTime: 300
        }
      ],
      status: 'pending'
    }
  ];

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
        return <Clock className="w-4 h-4 text-blue-500 animate-pulse" />;
      case 'failed':
        return <AlertTriangle className="w-4 h-4 text-red-500" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'processing':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'failed':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getFunctionStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-3 h-3 text-green-400" />;
      case 'failed':
        return <XCircle className="w-3 h-3 text-red-400" />;
      default:
        return <Clock className="w-3 h-3 text-gray-400" />;
    }
  };

  const getFunctionStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'bg-green-500/10 border-green-500/30';
      case 'failed':
        return 'bg-red-500/10 border-red-500/30';
      default:
        return 'bg-gray-500/10 border-gray-500/30';
    }
  };

  const formatDateTime = (dateTime: string) => {
    return new Date(dateTime).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="space-y-6">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="flex items-center text-white">
            <Code className="w-5 h-5 mr-2" />
            Article Pipeline Debug
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Pipeline Display Condition - Function Calls Table */}
          <div className="mb-6">
            <Collapsible>
              <CollapsibleTrigger asChild>
                <Button
                  variant="ghost"
                  className="w-full justify-between p-4 hover:bg-white/10 text-white border border-white/10 rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <Settings className="w-5 h-5" />
                    <div className="text-left">
                      <h3 className="font-medium">Pipeline Display Condition</h3>
                      <p className="text-sm text-gray-400">Function calls involved in each pipeline stage</p>
                    </div>
                  </div>
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </CollapsibleTrigger>
              
              <CollapsibleContent className="mt-4">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-white/10 rounded-lg">
                    <thead>
                      <tr className="bg-white/5">
                        <th className="border border-white/10 px-4 py-3 text-left text-sm font-medium text-white">
                          Pipeline Stage
                        </th>
                        <th className="border border-white/10 px-4 py-3 text-left text-sm font-medium text-white">
                          Function Calls
                        </th>
                        <th className="border border-white/10 px-4 py-3 text-left text-sm font-medium text-white">
                          Last Used
                        </th>
                        <th className="border border-white/10 px-4 py-3 text-left text-sm font-medium text-white">
                          Status
                        </th>
                        <th className="border border-white/10 px-4 py-3 text-left text-sm font-medium text-white">
                          Response Time
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {pipelineStages.map((stage) => (
                        <React.Fragment key={stage.id}>
                          {stage.functions.map((func, funcIndex) => (
                            <tr key={`${stage.id}-${funcIndex}`} className="border-b border-white/10 hover:bg-white/5">
                              <td className="border border-white/10 px-4 py-3 text-sm text-white">
                                {funcIndex === 0 && (
                                  <div className="font-medium">{stage.name}</div>
                                )}
                              </td>
                              <td className="border border-white/10 px-4 py-3 text-sm">
                                <div className="flex items-center space-x-2">
                                  {getFunctionStatusIcon(func.status)}
                                  <span className="font-mono text-gray-300">{func.name}</span>
                                  {func.status === 'failed' && (
                                    <Badge variant="destructive" className="text-xs">
                                      ERROR
                                    </Badge>
                                  )}
                                </div>
                              </td>
                              <td className="border border-white/10 px-4 py-3 text-sm text-gray-400">
                                {func.lastUsed ? formatDateTime(func.lastUsed) : 'Never'}
                              </td>
                              <td className="border border-white/10 px-4 py-3 text-sm">
                                <Badge 
                                  variant="outline" 
                                  className={func.status === 'failed' ? 'bg-red-500/20 text-red-400 border-red-500/30' : 'bg-green-500/20 text-green-400 border-green-500/30'}
                                >
                                  {func.status}
                                </Badge>
                              </td>
                              <td className="border border-white/10 px-4 py-3 text-sm text-gray-400">
                                {func.responseTime ? `${func.responseTime}ms` : 'N/A'}
                              </td>
                            </tr>
                          ))}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>
          
          <div className="space-y-4">
            {pipelineStages.map((stage) => (
              <Collapsible
                key={stage.id}
                open={expandedStages.has(stage.id)}
                onOpenChange={() => toggleStage(stage.id)}
              >
                <div className="border border-white/10 rounded-lg bg-white/5">
                  <CollapsibleTrigger asChild>
                    <Button
                      variant="ghost"
                      className="w-full justify-between p-4 hover:bg-white/10 text-white"
                    >
                      <div className="flex items-center space-x-3">
                        {getStatusIcon(stage.status)}
                        <div className="text-left">
                          <h3 className="font-medium">{stage.name}</h3>
                          <p className="text-sm text-gray-400">{stage.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge 
                          variant="outline" 
                          className={getStatusColor(stage.status)}
                        >
                          {stage.status}
                        </Badge>
                        {expandedStages.has(stage.id) ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </div>
                    </Button>
                  </CollapsibleTrigger>
                  
                  <CollapsibleContent className="px-4 pb-4">
                    <div className="space-y-3">
                      <div className="border-t border-white/10 pt-3">
                        <h4 className="text-sm font-medium text-white mb-2 flex items-center">
                          <Zap className="w-4 h-4 mr-2" />
                          Function Calls in this Stage
                        </h4>
                        <div className="space-y-2">
                          {stage.functions.map((func, index) => (
                            <div
                              key={index}
                              className={`flex items-center justify-between p-3 rounded border ${getFunctionStatusColor(func.status)}`}
                            >
                              <div className="flex items-center space-x-3">
                                {getFunctionStatusIcon(func.status)}
                                <div className="flex-1">
                                  <div className="flex items-center space-x-2">
                                    <span className="text-sm font-mono text-gray-300">{func.name}</span>
                                    {func.status === 'failed' && (
                                      <Badge variant="destructive" className="text-xs">
                                        ERROR
                                      </Badge>
                                    )}
                                  </div>
                                  {func.lastUsed && (
                                    <div className="flex items-center space-x-1 mt-1">
                                      <Calendar className="w-3 h-3 text-gray-400" />
                                      <span className="text-xs text-gray-400">
                                        Last used: {formatDateTime(func.lastUsed)}
                                      </span>
                                    </div>
                                  )}
                                  {func.status === 'failed' && func.errorMessage && (
                                    <div className="mt-1">
                                      <span className="text-xs text-red-400 font-medium">Error: </span>
                                      <span className="text-xs text-red-300">{func.errorMessage}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center space-x-2">
                                {func.responseTime && (
                                  <span className="text-xs text-gray-400">
                                    {func.responseTime}ms
                                  </span>
                                )}
                                <Badge 
                                  variant="outline" 
                                  className={func.status === 'failed' ? 'bg-red-500/20 text-red-400 border-red-500/30' : 'bg-green-500/20 text-green-400 border-green-500/30'}
                                >
                                  {func.status}
                                </Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      {stage.estimatedTime && (
                        <div className="text-xs text-gray-400">
                          Estimated time: {stage.estimatedTime}
                        </div>
                      )}
                    </div>
                  </CollapsibleContent>
                </div>
              </Collapsible>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Pipeline Overview */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Pipeline Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-white/5 rounded-lg">
              <div className="text-2xl font-bold text-green-400">2</div>
              <div className="text-sm text-gray-400">Completed Stages</div>
            </div>
            <div className="text-center p-4 bg-white/5 rounded-lg">
              <div className="text-2xl font-bold text-blue-400">1</div>
              <div className="text-sm text-gray-400">Processing</div>
            </div>
            <div className="text-center p-4 bg-white/5 rounded-lg">
              <div className="text-2xl font-bold text-gray-400">3</div>
              <div className="text-sm text-gray-400">Pending</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Function Call Summary */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Function Call Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex justify-between items-center p-2 bg-white/5 rounded">
              <span className="text-sm text-gray-300">Total Function Calls</span>
              <Badge variant="outline" className="bg-blue-500/20 text-blue-400">
                18 functions
              </Badge>
            </div>
            <div className="flex justify-between items-center p-2 bg-white/5 rounded">
              <span className="text-sm text-gray-300">Successful Calls</span>
              <Badge variant="outline" className="bg-green-500/20 text-green-400">
                15 functions
              </Badge>
            </div>
            <div className="flex justify-between items-center p-2 bg-red-500/10 rounded border border-red-500/30">
              <span className="text-sm text-red-300">Failed Calls</span>
              <Badge variant="outline" className="bg-red-500/20 text-red-400">
                3 functions
              </Badge>
            </div>
            <div className="flex justify-between items-center p-2 bg-white/5 rounded">
              <span className="text-sm text-gray-300">AI Service Calls</span>
              <Badge variant="outline" className="bg-green-500/20 text-green-400">
                OpenAI, Claude
              </Badge>
            </div>
            <div className="flex justify-between items-center p-2 bg-white/5 rounded">
              <span className="text-sm text-gray-300">Database Operations</span>
              <Badge variant="outline" className="bg-purple-500/20 text-purple-400">
                Supabase
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ArticlePipelineDebugger; 