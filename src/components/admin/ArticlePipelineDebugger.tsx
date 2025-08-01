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
  Clock
} from 'lucide-react';

interface PipelineStage {
  id: string;
  name: string;
  description: string;
  functions: string[];
  status: 'pending' | 'processing' | 'completed' | 'failed';
  estimatedTime?: string;
}

const ArticlePipelineDebugger = () => {
  const [expandedStages, setExpandedStages] = useState<Set<string>>(new Set());

  // Define the article pipeline stages with their function calls
  const pipelineStages: PipelineStage[] = [
    {
      id: 'preview-generation',
      name: 'Article Preview Generation',
      description: 'Generate initial article previews from YouTube video content',
      functions: [
        'youtube-monitor',
        'content-processor',
        'article-generator (preview mode)',
        'generate-articles (isPreview: true)'
      ],
      status: 'completed'
    },
    {
      id: 'hierarchical-prompt',
      name: 'Hierarchical Prompt Generation',
      description: 'Generate structured prompts using user strategy settings',
      functions: [
        'generate-hierarchical-prompt',
        'validate-user-settings',
        'transform-to-hierarchical'
      ],
      status: 'completed'
    },
    {
      id: 'article-generation',
      name: 'Full Article Generation',
      description: 'Generate complete articles using AI models',
      functions: [
        'generate-articles (isFullArticle: true)',
        'openai-api-call',
        'claude-api-call',
        'content-parsing',
        'quality-validation'
      ],
      status: 'processing'
    },
    {
      id: 'content-enhancement',
      name: 'Content Enhancement',
      description: 'Enhance article content with additional features',
      functions: [
        'article-enhancement-service',
        'seo-optimization',
        'brand-integration',
        'content-validation'
      ],
      status: 'pending'
    },
    {
      id: 'banner-generation',
      name: 'Banner Generation',
      description: 'Generate article banners and visual assets',
      functions: [
        'generate-article-banner',
        'dalle-banner-service',
        'enhanced-dalle-banner-service',
        'banner-validation'
      ],
      status: 'pending'
    },
    {
      id: 'final-approval',
      name: 'Final Approval & Publishing',
      description: 'Final review and publishing workflow',
      functions: [
        'approve-preview-standalone',
        'update-article-status',
        'publish-article',
        'notification-service'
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
                              className="flex items-center space-x-2 p-2 bg-white/5 rounded border border-white/10"
                            >
                              <Code className="w-3 h-3 text-blue-400" />
                              <span className="text-sm font-mono text-gray-300">{func}</span>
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