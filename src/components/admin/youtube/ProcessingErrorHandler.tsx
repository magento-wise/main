import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { 
  AlertTriangle, 
  RefreshCw, 
  Play, 
  Clock, 
  CheckCircle, 
  XCircle,
  Info,
  Zap,
  Settings
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface ProcessingError {
  id: string;
  error_type: string;
  error_message: string;
  processing_step: string;
  created_at: string;
  retry_count: number;
  max_retries: number;
  call_id?: string;
  video_id?: string;
  channel_id?: string;
}

interface ProcessingErrorHandlerProps {
  onRetry?: (errorId: string) => void;
  onRefresh?: () => void;
  onFixIssues?: () => void;
}

const ProcessingErrorHandler: React.FC<ProcessingErrorHandlerProps> = ({
  onRetry,
  onRefresh,
  onFixIssues
}) => {
  const [errors, setErrors] = useState<ProcessingError[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [systemStatus, setSystemStatus] = useState({
    youtubeApiQuota: 0,
    openaiApiStatus: 'unknown',
    databaseConnection: 'unknown',
    lastProcessingAttempt: null as string | null
  });

  // Fetch recent processing errors
  const fetchErrors = async () => {
    try {
      setIsLoading(true);
      
      // Get failed processing jobs from the last 3 months
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
      
      const { data: failedJobs, error } = await supabase
        .from('processing_queue')
        .select('*')
        .eq('status', 'failed')
        .gte('created_at', threeMonthsAgo.toISOString())
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) {
        console.error('Error fetching failed jobs:', error);
        return;
      }

      // Transform to ProcessingError format
      const processingErrors: ProcessingError[] = (failedJobs || []).map(job => ({
        id: job.id,
        error_type: 'processing_failure',
        error_message: job.error_message || 'Unknown error',
        processing_step: job.processing_step || 'unknown',
        created_at: job.created_at,
        retry_count: job.attempts || 0,
        max_retries: job.max_attempts || 3,
        call_id: job.call_id,
        video_id: job.metadata?.video_id,
        channel_id: job.metadata?.channel_id
      }));

      setErrors(processingErrors);
    } catch (error) {
      console.error('Error fetching processing errors:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Check system status
  const checkSystemStatus = async () => {
    try {
      // Check YouTube API quota
      const { data: apiKeys } = await supabase
        .from('youtube_api_keys')
        .select('daily_quota_used, daily_quota_limit')
        .eq('is_active', true);

      const totalQuotaUsed = apiKeys?.reduce((sum, key) => sum + (key.daily_quota_used || 0), 0) || 0;
      const totalQuotaLimit = apiKeys?.reduce((sum, key) => sum + (key.daily_quota_limit || 10000), 0) || 1;
      const quotaPercentage = (totalQuotaUsed / totalQuotaLimit) * 100;

      // Check OpenAI API status (simplified)
      const { data: openaiKeys } = await supabase
        .from('user_api_keys')
        .select('is_active')
        .eq('api_provider', 'openai')
        .eq('is_active', true);

      // Check last processing attempt
      const { data: lastJob } = await supabase
        .from('processing_queue')
        .select('created_at')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      setSystemStatus({
        youtubeApiQuota: quotaPercentage,
        openaiApiStatus: openaiKeys && openaiKeys.length > 0 ? 'available' : 'unavailable',
        databaseConnection: 'connected',
        lastProcessingAttempt: lastJob?.created_at || null
      });
    } catch (error) {
      console.error('Error checking system status:', error);
    }
  };

  // Handle retry for specific error
  const handleRetry = async (errorId: string) => {
    try {
      // Update job status to retry
      const { error } = await supabase
        .from('processing_queue')
        .update({ 
          status: 'pending',
          attempts: 0,
          error_message: null
        })
        .eq('id', errorId);

      if (error) {
        console.error('Error retrying job:', error);
        return;
      }

      // Refresh errors list
      await fetchErrors();
      
      if (onRetry) {
        onRetry(errorId);
      }
    } catch (error) {
      console.error('Error handling retry:', error);
    }
  };

  // Get error severity
  const getErrorSeverity = (error: ProcessingError) => {
    if (error.retry_count >= error.max_retries) return 'critical';
    if (error.error_message.includes('quota') || error.error_message.includes('API')) return 'high';
    return 'medium';
  };

  // Get error icon
  const getErrorIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'high':
        return <AlertTriangle className="w-5 h-5 text-orange-500" />;
      default:
        return <Info className="w-5 h-5 text-yellow-500" />;
    }
  };

  // Get error badge color
  const getErrorBadgeColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'high':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      default:
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
    }
  };

  useEffect(() => {
    fetchErrors();
    checkSystemStatus();
  }, []);

  const criticalErrors = errors.filter(e => getErrorSeverity(e) === 'critical');
  const highPriorityErrors = errors.filter(e => getErrorSeverity(e) === 'high');
  const mediumPriorityErrors = errors.filter(e => getErrorSeverity(e) === 'medium');

  return (
    <div className="space-y-6">
      {/* System Status Overview */}
      <Card className="bg-gradient-to-r from-red-500/10 to-orange-500/10 border-red-500/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <AlertTriangle className="w-6 h-6 text-red-400" />
              <CardTitle className="text-white text-xl">
                Processing Error Analysis
              </CardTitle>
            </div>
            <div className="flex items-center space-x-2">
              <Badge variant="secondary" className="bg-red-500/20 text-red-400 border-red-500/30">
                {errors.length} Errors
              </Badge>
              <Button
                onClick={fetchErrors}
                variant="outline"
                size="sm"
                className="border-white/20 text-white hover:bg-white/10"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {/* System Status Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-400">{criticalErrors.length}</div>
              <div className="text-sm text-gray-400">Critical Errors</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-400">{highPriorityErrors.length}</div>
              <div className="text-sm text-gray-400">High Priority</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-400">{mediumPriorityErrors.length}</div>
              <div className="text-sm text-gray-400">Medium Priority</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-400">
                {systemStatus.youtubeApiQuota.toFixed(1)}%
              </div>
              <div className="text-sm text-gray-400">API Quota Used</div>
            </div>
          </div>

          {/* System Status Alerts */}
          <div className="space-y-2">
            {systemStatus.youtubeApiQuota > 80 && (
              <Alert className="border-orange-500/20 bg-orange-500/10">
                <AlertTriangle className="h-4 w-4 text-orange-400" />
                <AlertDescription className="text-orange-300">
                  YouTube API quota is {systemStatus.youtubeApiQuota.toFixed(1)}% used. Consider adding more API keys.
                </AlertDescription>
              </Alert>
            )}
            
            {systemStatus.openaiApiStatus === 'unavailable' && (
              <Alert className="border-red-500/20 bg-red-500/10">
                <XCircle className="h-4 w-4 text-red-400" />
                <AlertDescription className="text-red-300">
                  No active OpenAI API keys found. Article generation will fail.
                </AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Error List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">Recent Processing Errors</h3>
          <Button
            onClick={onFixIssues}
            variant="outline"
            className="border-blue-500/30 text-blue-400 hover:bg-blue-500/10"
          >
            <Settings className="w-4 h-4 mr-2" />
            Fix Issues
          </Button>
        </div>

        {isLoading ? (
          <div className="text-center py-8">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-gray-400" />
            <p className="text-gray-400 mt-2">Loading errors...</p>
          </div>
        ) : errors.length === 0 ? (
          <Card className="bg-green-500/10 border-green-500/20">
            <CardContent className="p-6 text-center">
              <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-green-400 mb-2">No Processing Errors</h3>
              <p className="text-gray-400">All processing jobs are running successfully.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {errors.map((error) => {
              const severity = getErrorSeverity(error);
              const IconComponent = getErrorIcon(severity);
              const badgeColor = getErrorBadgeColor(severity);
              
              return (
                <Card key={error.id} className="bg-white/5 backdrop-blur-md border-white/10">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-3 flex-1">
                        {IconComponent}
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <h4 className="font-semibold text-white">{error.processing_step}</h4>
                            <Badge variant="secondary" className={badgeColor}>
                              {severity}
                            </Badge>
                            {error.retry_count > 0 && (
                              <Badge variant="secondary" className="bg-gray-500/20 text-gray-400 border-gray-500/30">
                                Retry {error.retry_count}/{error.max_retries}
                              </Badge>
                            )}
                          </div>
                          <p className="text-gray-300 text-sm mb-2">{error.error_message}</p>
                          <div className="flex items-center space-x-4 text-xs text-gray-400">
                            <span>Created: {new Date(error.created_at).toLocaleString()}</span>
                            {error.call_id && <span>Call ID: {error.call_id}</span>}
                            {error.video_id && <span>Video ID: {error.video_id}</span>}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        {error.retry_count < error.max_retries && (
                          <Button
                            onClick={() => handleRetry(error.id)}
                            size="sm"
                            variant="outline"
                            className="border-green-500/30 text-green-400 hover:bg-green-500/10"
                          >
                            <Play className="w-3 h-3 mr-1" />
                            Retry
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProcessingErrorHandler; 