import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, CheckCircle, Clock, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface JobStatus {
  stage: string;
  count: number;
  isProcessing: boolean;
  lastUpdated: Date;
}

export const BackgroundJobIndicator: React.FC = () => {
  const { user } = useAuth();
  const [jobStatuses, setJobStatuses] = useState<JobStatus[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastChecked, setLastChecked] = useState<Date>(new Date());

  const fetchJobStatuses = async () => {
    if (!user) return;

    try {
      setIsLoading(true);

      // Get customer ID
      const { data: customer } = await supabase
        .from('customers')
        .select('id, user_id')
        .eq('user_id', user.id)
        .single();

      if (!customer) return;

      // Check different processing stages
      const stages = [
        { name: 'Queued for Generation', workflow_stage: 'queued_for_generation' },
        { name: 'Generating Full Article', workflow_stage: 'generating_full_article' },
        { name: 'Generating Banner', workflow_stage: 'generating_banner' },
        { name: 'Awaiting Final Approval', workflow_stage: 'awaiting_final_approval' }
      ];

      const statuses: JobStatus[] = [];

      for (const stage of stages) {
        // Get count for this stage
        const { data: articles, error } = await supabase
          .from('articles')
          .select('id, workflow_stage, status, created_at')
          .eq('user_id', customer.user_id)
          .eq('workflow_stage', stage.workflow_stage)
          .is('content', null);

        if (!error && articles) {
          const isProcessing = articles.some(article => 
            article.status === 'generating' || 
            article.status === 'pending'
          );

          statuses.push({
            stage: stage.name,
            count: articles.length,
            isProcessing,
            lastUpdated: new Date()
          });
        }
      }

      setJobStatuses(statuses);
      setLastChecked(new Date());

    } catch (error) {
      console.error('Error fetching job statuses:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchJobStatuses();
    const interval = setInterval(fetchJobStatuses, 5000); // Check every 5 seconds
    return () => clearInterval(interval);
  }, [user]);

  const totalProcessingJobs = jobStatuses.reduce((sum, status) => sum + status.count, 0);
  const hasActiveProcessing = jobStatuses.some(status => status.isProcessing);

  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <span>Background Job Queue</span>
          <div className="flex items-center gap-2">
            {hasActiveProcessing && (
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                <span className="text-xs text-blue-400">Processing</span>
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
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-300">Total Processing Jobs:</span>
          <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
            {totalProcessingJobs}
          </Badge>
        </div>

        <div className="space-y-3">
          {jobStatuses.map((status) => (
            <div key={status.stage} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
              <div className="flex items-center gap-3">
                {status.isProcessing ? (
                  <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                ) : status.count > 0 ? (
                  <Clock className="w-4 h-4 text-amber-400" />
                ) : (
                  <CheckCircle className="w-4 h-4 text-green-400" />
                )}
                <span className="text-sm text-slate-300">{status.stage}</span>
              </div>
              <Badge 
                className={
                  status.isProcessing 
                    ? 'bg-blue-500/20 text-blue-400 border-blue-500/30'
                    : status.count > 0
                    ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                    : 'bg-green-500/20 text-green-400 border-green-500/30'
                }
              >
                {status.count}
              </Badge>
            </div>
          ))}
        </div>

        {totalProcessingJobs === 0 && (
          <div className="text-center py-4 text-slate-400 text-sm">
            No background jobs currently processing
          </div>
        )}

        <div className="text-xs text-slate-500 text-center">
          Updates every 5 seconds • Last checked: {lastChecked instanceof Date && !isNaN(lastChecked.getTime())
            ? lastChecked.toLocaleTimeString()
            : 'Unknown'
          }
        </div>
      </CardContent>
    </Card>
  );
}; 