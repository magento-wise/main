import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, AlertTriangle, CheckCircle, Clock, FileText } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface ArticleStatus {
  id: string;
  title: string;
  workflow_stage: string;
  status: string;
  created_at: string;
  has_content: boolean;
  content_length: number | null;
  timeInStage: string;
}

export const ArticleStatusDebugger: React.FC = () => {
  const { user } = useAuth();
  const [recentArticles, setRecentArticles] = useState<ArticleStatus[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastChecked, setLastChecked] = useState<Date>(new Date());

  const fetchRecentArticles = async () => {
    if (!user) return;

    try {
      setIsLoading(true);

      // Get customer ID
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!customer) return;

      // Get articles created in the last 2 hours
      const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
      
      const { data: articles, error } = await supabase
        .from('articles')
        .select('id, title, workflow_stage, status, created_at, content')
        .eq('user_id', customer.id)
        .gte('created_at', twoHoursAgo.toISOString())
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching recent articles:', error);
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

        const has_content = !!article.content;
        const content_length = article.content ? article.content.length : null;

        return {
          ...article,
          has_content,
          content_length,
          timeInStage
        };
      });

      setRecentArticles(articlesWithTime);
      setLastChecked(new Date());

      console.log('Recent articles found:', articlesWithTime.length);
      articlesWithTime.forEach(article => {
        console.log(`Article: ${article.title} - Stage: ${article.workflow_stage} - Status: ${article.status} - Has Content: ${article.has_content}`);
      });

    } catch (error) {
      console.error('Error in fetchRecentArticles:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecentArticles();
    const interval = setInterval(fetchRecentArticles, 10000); // Check every 10 seconds
    return () => clearInterval(interval);
  }, [user]);

  const getStageInfo = (stage: string) => {
    switch (stage) {
      case 'queued_for_generation':
        return {
          icon: Clock,
          text: 'Queued for Generation',
          color: 'text-blue-400',
          bgColor: 'bg-blue-500/10',
          borderColor: 'border-blue-400/30'
        };
      case 'generating_full_article':
        return {
          icon: FileText,
          text: 'Generating Full Article',
          color: 'text-indigo-400',
          bgColor: 'bg-indigo-500/10',
          borderColor: 'border-indigo-400/30'
        };
      case 'generating_banner':
        return {
          icon: FileText,
          text: 'Generating Banner',
          color: 'text-purple-400',
          bgColor: 'bg-purple-500/10',
          borderColor: 'border-purple-400/30'
        };
      case 'awaiting_final_approval':
        return {
          icon: CheckCircle,
          text: 'Awaiting Final Approval',
          color: 'text-green-400',
          bgColor: 'bg-green-500/10',
          borderColor: 'border-green-400/30'
        };
      default:
        return {
          icon: AlertTriangle,
          text: stage,
          color: 'text-yellow-400',
          bgColor: 'bg-yellow-500/10',
          borderColor: 'border-yellow-400/30'
        };
    }
  };

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'pending':
        return { color: 'text-yellow-400', text: 'Pending' };
      case 'generating':
        return { color: 'text-blue-400', text: 'Generating' };
      case 'completed':
        return { color: 'text-green-400', text: 'Completed' };
      case 'failed':
        return { color: 'text-red-400', text: 'Failed' };
      default:
        return { color: 'text-gray-400', text: status };
    }
  };

  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <span>Recent Articles Status Debugger</span>
          <div className="flex items-center gap-2">
            {isLoading && <Loader2 className="w-4 h-4 animate-spin text-blue-400" />}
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
        {recentArticles.length > 0 ? (
          <div className="space-y-3">
            <div className="text-sm text-slate-300 mb-3">
              {recentArticles.length} article{recentArticles.length > 1 ? 's' : ''} created in last 2 hours:
            </div>
            
            {recentArticles.map((article) => {
              const stageInfo = getStageInfo(article.workflow_stage);
              const statusInfo = getStatusInfo(article.status);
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
                          Status: <span className={statusInfo.color}>{statusInfo.text}</span>
                          {article.has_content ? ' • Has Content' : ' • No Content'}
                          {article.content_length && ` • ${article.content_length} chars`}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge className="bg-slate-600/50 text-slate-300 border-slate-500/30">
                        {article.timeInStage}
                      </Badge>
                      <div className="text-xs text-slate-500">
                        {article.workflow_stage}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8 text-slate-400">
            <AlertTriangle className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-sm">No articles created in last 2 hours</p>
            <p className="text-xs mt-1">Check if articles were actually created</p>
          </div>
        )}

        <div className="text-xs text-slate-500 text-center">
          Updates every 10 seconds • Shows articles from last 2 hours
        </div>
      </CardContent>
    </Card>
  );
}; 