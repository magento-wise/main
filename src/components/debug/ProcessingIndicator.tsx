import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, FileText, Sparkles, CheckCircle, Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface ProcessingArticle {
  id: string;
  title: string;
  workflow_stage: string;
  status: string;
  created_at: string;
  timeInStage: string;
}

export const LiveProcessingIndicator: React.FC = () => {
  const { user } = useAuth();
  const [processingArticles, setProcessingArticles] = useState<ProcessingArticle[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastChecked, setLastChecked] = useState<Date>(new Date());

  const fetchProcessingArticles = async () => {
    if (!user) return;

    try {
      setIsLoading(true);

      // Get customer ID
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id, user_id')
        .eq('user_id', user.id)
        .single();

      if (customerError) {
        console.error('Error fetching customer record:', customerError);
        return;
      }

      if (!customer) {
        console.log('No customer record found for user:', user.id);
        return;
      }

      // Get articles that are actively processing (created in last 30 minutes)
      const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
      
      const { data: articles, error } = await supabase
        .from('articles')
        .select('id, title, workflow_stage, status, created_at')
        .eq('user_id', customer.id)
        .in('workflow_stage', ['queued_for_generation', 'generating_full_article', 'generating_banner'])
        .gte('created_at', thirtyMinutesAgo.toISOString())
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching processing articles:', error);
        return;
      }

      // Calculate time in stage for each article
      const articlesWithTime = (articles || []).map(article => {
        const createdAt = new Date(article.created_at);
        const now = new Date();
        const diffMs = now.getTime() - createdAt.getTime();
        const diffMinutes = Math.floor(diffMs / (1000 * 60));
        const diffSeconds = Math.floor((diffMs % (1000 * 60)) / 1000);
        
        let timeInStage = '';
        if (diffMinutes > 0) {
          timeInStage = `${diffMinutes}m ${diffSeconds}s`;
        } else {
          timeInStage = `${diffSeconds}s`;
        }

        return {
          ...article,
          timeInStage
        };
      });

      setProcessingArticles(articlesWithTime);
      setLastChecked(new Date());

    } catch (error) {
      console.error('Error in fetchProcessingArticles:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProcessingArticles();
    const interval = setInterval(fetchProcessingArticles, 3000); // Check every 3 seconds
    return () => clearInterval(interval);
  }, [user]);

  const getStageInfo = (stage: string) => {
    switch (stage) {
      case 'queued_for_generation':
        return {
          icon: Clock,
          text: 'Queued for Generation',
          description: 'Waiting to be picked up by the AI',
          color: 'text-blue-400',
          bgColor: 'bg-blue-500/10',
          borderColor: 'border-blue-400/30'
        };
      case 'generating_full_article':
        return {
          icon: FileText,
          text: 'Generating Full Article',
          description: 'AI is creating the full article content',
          color: 'text-indigo-400',
          bgColor: 'bg-indigo-500/10',
          borderColor: 'border-indigo-400/30'
        };
      case 'generating_banner':
        return {
          icon: Sparkles,
          text: 'Generating Banner',
          description: 'Creating the article banner image',
          color: 'text-purple-400',
          bgColor: 'bg-purple-500/10',
          borderColor: 'border-purple-400/30'
        };
      default:
        return {
          icon: Loader2,
          text: 'Processing',
          description: 'Article is being processed',
          color: 'text-blue-400',
          bgColor: 'bg-blue-500/10',
          borderColor: 'border-blue-400/30'
        };
    }
  };

  const hasActiveProcessing = processingArticles.length > 0;

  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <span>Live Processing Indicator</span>
          <div className="flex items-center gap-2">
            {hasActiveProcessing && (
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                <span className="text-xs text-blue-400">Active</span>
              </div>
            )}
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
        {hasActiveProcessing ? (
          <div className="space-y-3">
            <div className="text-sm text-slate-300 mb-3">
              {processingArticles.length} article{processingArticles.length > 1 ? 's' : ''} currently processing:
            </div>
            
            {processingArticles.map((article) => {
              const stageInfo = getStageInfo(article.workflow_stage);
              const Icon = stageInfo.icon;
              
              return (
                <div
                  key={article.id}
                  className={`p-4 rounded-lg border ${stageInfo.borderColor} ${stageInfo.bgColor}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3 flex-1">
                      <Icon className={`w-5 h-5 mt-0.5 ${stageInfo.color}`} />
                      <div className="flex-1">
                        <div className="font-medium text-white mb-1">
                          {article.title}
                        </div>
                        <div className={`text-sm ${stageInfo.color} mb-1`}>
                          {stageInfo.text}
                        </div>
                        <div className="text-xs text-slate-400">
                          {stageInfo.description}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge className="bg-slate-600/50 text-slate-300 border-slate-500/30">
                        {article.timeInStage}
                      </Badge>
                      <div className="text-xs text-slate-500">
                        {article.status}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8 text-slate-400">
            <CheckCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-sm">No articles currently processing</p>
            <p className="text-xs mt-1">Approved articles will appear here</p>
          </div>
        )}

        <div className="text-xs text-slate-500 text-center">
          Updates every 3 seconds • Shows articles from last 30 minutes
        </div>
      </CardContent>
    </Card>
  );
}; 