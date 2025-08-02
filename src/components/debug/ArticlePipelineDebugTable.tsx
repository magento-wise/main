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

export const ArticlePipelineDebugTable = () => {
  const [expandedStages, setExpandedStages] = useState<Set<string>>(new Set());
  const [showFunctionCalls, setShowFunctionCalls] = useState(false);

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
          lastUsed: '2025-01-30T10:18:20Z',
          status: 'success',
          responseTime: 1500
        }
      ],
      status: 'completed',
      estimatedTime: '3-5 minutes'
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
          responseTime: 900
        },
        {
          name: 'prompt-optimizer',
          lastUsed: '2025-01-30T10:21:30Z',
          status: 'failed',
          errorMessage: 'API rate limit exceeded',
          responseTime: 2500
        }
      ],
      status: 'failed',
      estimatedTime: '2-3 minutes'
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
          responseTime: 3000
        },
        {
          name: 'content-enhancer',
          lastUsed: '2025-01-30T10:28:10Z',
          status: 'success',
          responseTime: 1800
        }
      ],
      status: 'completed',
      estimatedTime: '5-8 minutes'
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
          responseTime: 1200
        },
        {
          name: 'dalle-banner-service',
          lastUsed: '2025-01-30T10:32:15Z',
          status: 'success',
          responseTime: 2000
        }
      ],
      status: 'completed',
      estimatedTime: '3-4 minutes'
    },
    {
      id: 'publishing',
      name: 'Publishing',
      description: 'Publish articles to WordPress and social platforms',
      functions: [
        {
          name: 'wordpress-publisher',
          lastUsed: '2025-01-30T10:35:45Z',
          status: 'success',
          responseTime: 1500
        },
        {
          name: 'social-media-publisher',
          lastUsed: '2025-01-30T10:37:20Z',
          status: 'unknown',
          responseTime: undefined
        }
      ],
      status: 'processing',
      estimatedTime: '2-3 minutes'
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
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />;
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
      default:
        return <AlertTriangle className="w-4 h-4 text-gray-500" />;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  return (
    <div className="space-y-6">
      {/* Function Calls Section */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <Collapsible open={showFunctionCalls} onOpenChange={setShowFunctionCalls}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between p-0 h-auto">
                <div className="flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  <span className="text-lg font-semibold">Function Calls</span>
                </div>
                {showFunctionCalls ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-4">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="text-left p-2">Pipeline Stage</th>
                      <th className="text-left p-2">Function Name</th>
                      <th className="text-left p-2">Last Used</th>
                      <th className="text-left p-2">Status</th>
                      <th className="text-left p-2">Response Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pipelineStages.map((stage) => (
                      stage.functions.map((func, funcIndex) => (
                        <tr key={`${stage.id}-${funcIndex}`} className="border-b border-white/5">
                          <td className="p-2">
                            {funcIndex === 0 ? (
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{stage.name}</span>
                                {getStatusIcon(stage.status)}
                              </div>
                            ) : null}
                          </td>
                          <td className="p-2 font-mono text-xs">{func.name}</td>
                          <td className="p-2">
                            {func.lastUsed ? (
                              <div className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                <span className="text-xs">{formatDate(func.lastUsed)}</span>
                              </div>
                            ) : (
                              <span className="text-gray-500 text-xs">Never</span>
                            )}
                          </td>
                          <td className="p-2">
                            <div className="flex items-center gap-1">
                              {getFunctionStatusIcon(func.status)}
                              <span className={`text-xs ${
                                func.status === 'success' ? 'text-green-500' :
                                func.status === 'failed' ? 'text-red-500' : 'text-gray-500'
                              }`}>
                                {func.status}
                              </span>
                            </div>
                          </td>
                          <td className="p-2">
                            {func.responseTime ? (
                              <span className="text-xs">{func.responseTime}ms</span>
                            ) : (
                              <span className="text-gray-500 text-xs">-</span>
                            )}
                          </td>
                        </tr>
                      ))
                    ))}
                  </tbody>
                </table>
              </div>
            </CollapsibleContent>
          </Collapsible>
        </CardHeader>
      </Card>

      {/* Pipeline Display Condition */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Code className="w-5 h-5" />
            Pipeline Display Condition
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {pipelineStages.map((stage) => (
              <Collapsible key={stage.id} open={expandedStages.has(stage.id)} onOpenChange={() => toggleStage(stage.id)}>
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" className="w-full justify-between p-4 h-auto bg-white/5 hover:bg-white/10">
                    <div className="flex items-center gap-3">
                      {getStatusIcon(stage.status)}
                      <div className="text-left">
                        <div className="font-semibold">{stage.name}</div>
                        <div className="text-sm text-gray-400">{stage.description}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={stage.status === 'completed' ? 'default' : stage.status === 'failed' ? 'destructive' : 'secondary'}>
                        {stage.status}
                      </Badge>
                      {expandedStages.has(stage.id) ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </div>
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-2">
                  <div className="pl-4 space-y-3">
                    <div className="text-sm text-gray-400">
                      Estimated time: {stage.estimatedTime}
                    </div>
                    <div className="space-y-2">
                      {stage.functions.map((func, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-white/5 rounded">
                          <div className="flex items-center gap-2">
                            {getFunctionStatusIcon(func.status)}
                            <span className="font-mono text-sm">{func.name}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            {func.lastUsed && (
                              <div className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                <span>{formatDate(func.lastUsed)}</span>
                              </div>
                            )}
                            {func.responseTime && (
                              <span>{func.responseTime}ms</span>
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