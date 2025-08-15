import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RefreshCw, FileText, Clock, CheckCircle, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface PipelineDebugProps {
  className?: string;
}

interface StageData {
  stage: string;
  count: number;
  articles: any[];
  status: 'healthy' | 'warning' | 'error' | 'empty';
}

export const PipelineDebug: React.FC<PipelineDebugProps> = ({ className = '' }) => {
  const { user } = useAuth();
  const [stages, setStages] = useState<StageData[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastChecked, setLastChecked] = useState<Date>(new Date());

  const fetchPipelineData = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Get customer ID
      const { data: customer } = await supabase
        .from('customers')
        .select('id, user_id')
        .eq('user_id', user.id)
        .single();

      if (!customer) return;

      // Fetch all articles for this customer
      const { data: articles } = await supabase
        .from('articles')
        .select('id, title, workflow_stage, status, created_at, content, final_approval_at')
        .eq('user_id', customer.user_id)
        .order('created_at', { ascending: false });

      // Fetch article previews
      const { data: previews } = await supabase
        .from('article_previews')
        .select('id, suggested_title, status, created_at, approved_at, moved_to_generation_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      // Process stages
      const stageData: StageData[] = [
        {
          stage: 'New Suggestions (Previews)',
          count: previews?.filter(p => p.status === 'pending').length || 0,
          articles: previews?.filter(p => p.status === 'pending') || [],
          status: 'empty'
        },
        {
          stage: 'Queued for Generation',
          count: articles?.filter(a => a.workflow_stage === 'queued_for_generation').length || 0,
          articles: articles?.filter(a => a.workflow_stage === 'queued_for_generation') || [],
          status: 'empty'
        },
        {
          stage: 'Generating Full Article',
          count: articles?.filter(a => a.workflow_stage === 'generating_full_article').length || 0,
          articles: articles?.filter(a => a.workflow_stage === 'generating_full_article') || [],
          status: 'empty'
        },
        {
          stage: 'Awaiting Final Approval',
          count: articles?.filter(a => a.workflow_stage === 'awaiting_final_approval').length || 0,
          articles: articles?.filter(a => a.workflow_stage === 'awaiting_final_approval') || [],
          status: 'empty'
        },
        {
          stage: 'Generating Banner',
          count: articles?.filter(a => a.workflow_stage === 'generating_banner').length || 0,
          articles: articles?.filter(a => a.workflow_stage === 'generating_banner') || [],
          status: 'empty'
        },
        {
          stage: 'Publishing Queue',
          count: articles?.filter(a => a.workflow_stage === 'queued_for_publishing').length || 0,
          articles: articles?.filter(a => a.workflow_stage === 'queued_for_publishing') || [],
          status: 'empty'
        },
        {
          stage: 'Published',
          count: articles?.filter(a => a.status === 'published').length || 0,
          articles: articles?.filter(a => a.status === 'published') || [],
          status: 'empty'
        }
      ];

      // Determine status for each stage
      stageData.forEach(stage => {
        if (stage.count === 0) {
          stage.status = 'empty';
        } else if (stage.count > 10) {
          stage.status = 'warning';
        } else if (stage.count > 0) {
          stage.status = 'healthy';
        }
      });

      setStages(stageData);
      setLastChecked(new Date());

    } catch (error) {
      console.error('Error fetching pipeline data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPipelineData();
  }, [user]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-400" />;
      case 'error':
        return <AlertTriangle className="w-4 h-4 text-red-400" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'bg-green-500/10 border-green-500/30 text-green-400';
      case 'warning':
        return 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400';
      case 'error':
        return 'bg-red-500/10 border-red-500/30 text-red-400';
      default:
        return 'bg-gray-500/10 border-gray-500/30 text-gray-400';
    }
  };

  return (
    <Card className={`bg-slate-800 border-slate-700 ${className}`}>
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <span>Pipeline Debug</span>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={fetchPipelineData}
              disabled={loading}
              className="border-slate-600 text-slate-300 hover:bg-slate-700/50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            <span className="text-xs text-slate-400">
              {lastChecked instanceof Date && !isNaN(lastChecked.getTime())
                ? lastChecked.toLocaleTimeString()
                : 'Unknown'
              }
            </span>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {stages.map((stage) => (
            <div key={stage.stage} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {getStatusIcon(stage.status)}
                  <span className="text-sm font-medium text-white">
                    {stage.stage}
                  </span>
                </div>
                <Badge className={getStatusColor(stage.status)}>
                  {stage.count}
                </Badge>
              </div>
              
              {stage.count > 0 && (
                <div className="space-y-1">
                  {stage.articles.slice(0, 3).map((article, index) => (
                    <div key={article.id || index} className="text-xs text-slate-300 bg-slate-700/50 p-2 rounded">
                      <div className="font-medium">
                        {article.title || article.suggested_title || `Article ${article.id}`}
                      </div>
                      <div className="text-slate-400">
                        {article.workflow_stage || article.status} • {new Date(article.created_at).toLocaleDateString()}
                      </div>
                      {article.content && (
                        <div className="text-slate-400 text-xs">
                          Has content: {article.content.length > 50 ? 'Yes' : 'No'}
                        </div>
                      )}
                    </div>
                  ))}
                  {stage.articles.length > 3 && (
                    <div className="text-xs text-slate-400 text-center">
                      +{stage.articles.length - 3} more
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}; 