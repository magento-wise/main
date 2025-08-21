import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { 
  Clock, 
  Play, 
  Pause, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle, 
  XCircle,
  Zap,
  TrendingUp,
  TrendingDown
} from 'lucide-react';

interface QueueHealth {
  total_queued: number;
  pending_count: number;
  generating_count: number;
  failed_count: number;
  oldest_queued: string;
  newest_queued: string;
}

interface ProcessingEvent {
  id: string;
  event_type: string;
  created_at: string;
  progress_percentage: number;
}

const QueueProcessingMonitor = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastTriggerTime, setLastTriggerTime] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Fetch queue health data
  const { data: queueHealth, isLoading: healthLoading, refetch: refetchHealth } = useQuery({
    queryKey: ['queueHealth'],
    queryFn: async (): Promise<QueueHealth> => {
      const { data, error } = await supabase.rpc('check_queue_health');
      if (error) throw error;
      return data[0] || {
        total_queued: 0,
        pending_count: 0,
        generating_count: 0,
        failed_count: 0,
        oldest_queued: null,
        newest_queued: null
      };
    },
    refetchInterval: 30000 // Refresh every 30 seconds
  });

  // Fetch recent processing events
  const { data: processingEvents, isLoading: eventsLoading } = useQuery({
    queryKey: ['processingEvents'],
    queryFn: async (): Promise<ProcessingEvent[]> => {
      const { data, error } = await supabase
        .from('processing_events')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);
      
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 15000 // Refresh every 15 seconds
  });

  // Fetch detailed queue breakdown
  const { data: queueBreakdown, isLoading: breakdownLoading } = useQuery({
    queryKey: ['queueBreakdown'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('articles')
        .select(`
          id,
          title,
          status,
          created_at,
          user_id,
          customers!inner(full_name, user_id)
        `)
        .eq('workflow_stage', 'queued_for_generation')
        .order('created_at', { ascending: true })
        .limit(50);

      if (error) throw error;
      return data || [];
    },
    refetchInterval: 60000 // Refresh every minute
  });

  const triggerQueueProcessing = async () => {
    setIsProcessing(true);
    setLastTriggerTime(new Date().toISOString());
    
    try {
      const { data, error } = await supabase.functions.invoke('process-queued-articles', {
        body: { manual: true, trigger: 'dashboard' }
      });

      if (error) {
        console.error('Error triggering queue processing:', error);
        throw error;
      }

      console.log('Queue processing triggered:', data);
      
      // Refresh data after processing
      setTimeout(() => {
        refetchHealth();
        queryClient.invalidateQueries({ queryKey: ['processingEvents'] });
        queryClient.invalidateQueries({ queryKey: ['queueBreakdown'] });
      }, 2000);

    } catch (error) {
      console.error('Failed to trigger queue processing:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const resetStuckArticles = async () => {
    try {
      const { data, error } = await supabase.rpc('reset_stuck_articles');
      
      if (error) {
        console.error('Error resetting stuck articles:', error);
        throw error;
      }

      console.log(`Reset ${data} stuck articles`);
      refetchHealth();
      
    } catch (error) {
      console.error('Failed to reset stuck articles:', error);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case 'generating':
        return <Play className="w-4 h-4 text-blue-500 animate-pulse" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <AlertTriangle className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-400';
      case 'generating':
        return 'bg-blue-500/20 text-blue-400';
      case 'failed':
        return 'bg-red-500/20 text-red-400';
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  const calculateProcessingProgress = () => {
    if (!queueHealth) return 0;
    const total = queueHealth.total_queued;
    const processing = queueHealth.generating_count;
    return total > 0 ? (processing / total) * 100 : 0;
  };

  const getQueueAge = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (diffHours > 0) {
      return `${diffHours}h ${diffMinutes}m ago`;
    }
    return `${diffMinutes}m ago`;
  };

  return (
    <div className="space-y-6">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Zap className="w-5 h-5" />
            Queue Processing Monitor
          </CardTitle>
          <CardDescription className="text-gray-300">
            Monitor and manage the article generation queue
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {/* Total Queued */}
            <div className="bg-white/5 rounded-lg p-4 border border-white/10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Total Queued</p>
                  <p className="text-2xl font-bold text-white">
                    {healthLoading ? '...' : queueHealth?.total_queued || 0}
                  </p>
                </div>
                <Clock className="w-8 h-8 text-yellow-500" />
              </div>
            </div>

            {/* Pending */}
            <div className="bg-white/5 rounded-lg p-4 border border-white/10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Pending</p>
                  <p className="text-2xl font-bold text-yellow-400">
                    {healthLoading ? '...' : queueHealth?.pending_count || 0}
                  </p>
                </div>
                <Clock className="w-8 h-8 text-yellow-400" />
              </div>
            </div>

            {/* Generating */}
            <div className="bg-white/5 rounded-lg p-4 border border-white/10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Generating</p>
                  <p className="text-2xl font-bold text-blue-400">
                    {healthLoading ? '...' : queueHealth?.generating_count || 0}
                  </p>
                </div>
                <Play className="w-8 h-8 text-blue-400 animate-pulse" />
              </div>
            </div>

            {/* Failed */}
            <div className="bg-white/5 rounded-lg p-4 border border-white/10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Failed</p>
                  <p className="text-2xl font-bold text-red-400">
                    {healthLoading ? '...' : queueHealth?.failed_count || 0}
                  </p>
                </div>
                <XCircle className="w-8 h-8 text-red-400" />
              </div>
            </div>
          </div>

          {/* Processing Progress */}
          {queueHealth && queueHealth.total_queued > 0 && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-white font-medium">Processing Progress</span>
                <span className="text-gray-400 text-sm">
                  {queueHealth.generating_count} / {queueHealth.total_queued} processing
                </span>
              </div>
              <Progress value={calculateProcessingProgress()} className="h-2" />
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 mb-6">
            <Button 
              onClick={triggerQueueProcessing}
              disabled={isProcessing}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Trigger Processing
                </>
              )}
            </Button>

            <Button 
              onClick={resetStuckArticles}
              variant="outline"
              className="border-orange-500 text-orange-400 hover:bg-orange-500/20"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Reset Stuck Articles
            </Button>

            <Button 
              onClick={() => refetchHealth()}
              variant="outline"
              className="border-gray-500 text-gray-400 hover:bg-gray-500/20"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>

          {/* Last Trigger Time */}
          {lastTriggerTime && (
            <div className="text-sm text-gray-400 mb-4">
              Last triggered: {new Date(lastTriggerTime).toLocaleString()}
            </div>
          )}

          {/* Queue Age Info */}
          {queueHealth && queueHealth.oldest_queued && (
            <div className="text-sm text-gray-400">
              Oldest queued: {getQueueAge(queueHealth.oldest_queued)} | 
              Newest queued: {getQueueAge(queueHealth.newest_queued)}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Processing Events */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Recent Processing Events</CardTitle>
          <CardDescription className="text-gray-300">
            Latest activity in the queue processing system
          </CardDescription>
        </CardHeader>
        <CardContent>
          {eventsLoading ? (
            <div className="text-center py-8">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-gray-400" />
              <p className="text-gray-400">Loading events...</p>
            </div>
          ) : processingEvents && processingEvents.length > 0 ? (
            <div className="space-y-3">
              {processingEvents.map((event) => (
                <div key={event.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
                  <div className="flex items-center gap-3">
                    <Badge className={getStatusColor(event.event_type)}>
                      {event.event_type}
                    </Badge>
                    <span className="text-white text-sm">
                      {new Date(event.created_at).toLocaleString()}
                    </span>
                  </div>
                  {event.progress_percentage > 0 && (
                    <div className="text-right">
                      <span className="text-gray-400 text-sm">
                        {event.progress_percentage}%
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <AlertTriangle className="w-8 h-8 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-400">No recent processing events</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Queue Breakdown */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Queue Breakdown</CardTitle>
          <CardDescription className="text-gray-300">
            Detailed view of articles in the queue
          </CardDescription>
        </CardHeader>
        <CardContent>
          {breakdownLoading ? (
            <div className="text-center py-8">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-gray-400" />
              <p className="text-gray-400">Loading queue breakdown...</p>
            </div>
          ) : queueBreakdown && queueBreakdown.length > 0 ? (
            <div className="space-y-3">
              {queueBreakdown.map((article) => (
                <div key={article.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(article.status)}
                    <div>
                      <p className="text-white font-medium">{article.title}</p>
                      <p className="text-gray-400 text-sm">
                        {article.customers?.full_name} • {getQueueAge(article.created_at)}
                      </p>
                    </div>
                  </div>
                  <Badge className={getStatusColor(article.status)}>
                    {article.status}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <CheckCircle className="w-8 h-8 mx-auto mb-4 text-green-400" />
              <p className="text-gray-400">No articles in queue</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default QueueProcessingMonitor; 