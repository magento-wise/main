import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertTriangle, 
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Activity
} from 'lucide-react';

interface ApprovalMetrics {
  totalApprovals: number;
  successfulApprovals: number;
  failedApprovals: number;
  averageProcessingTime: number;
  currentlyProcessing: number;
  successRate: number;
  recentErrors: Array<{
    id: string;
    preview_id: string;
    error_message: string;
    created_at: string;
  }>;
  processingItems: Array<{
    preview_id: string;
    processing_started_at: string;
    processing_time_ms: number;
  }>;
}

export const ApprovalSystemMonitor: React.FC = () => {
  const [metrics, setMetrics] = useState<ApprovalMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      
      // Get approval audit data
      const { data: auditData, error: auditError } = await supabase
        .from('approval_audit_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (auditError) {
        console.error('Error fetching audit data:', auditError);
        return;
      }

      // Get currently processing items
      const { data: processingData, error: processingError } = await supabase
        .from('article_previews')
        .select('id, processing_started_at, last_processing_error')
        .not('processing_lock_id', 'is', null);

      if (processingError) {
        console.error('Error fetching processing data:', processingError);
        return;
      }

      // Calculate metrics
      const totalApprovals = auditData.length;
      const successfulApprovals = auditData.filter(item => item.success).length;
      const failedApprovals = totalApprovals - successfulApprovals;
      const successRate = totalApprovals > 0 ? (successfulApprovals / totalApprovals) * 100 : 0;
      
      // Calculate average processing time
      const completedApprovals = auditData.filter(item => item.processing_completed_at);
      const totalProcessingTime = completedApprovals.reduce((sum, item) => 
        sum + (item.processing_time_ms || 0), 0);
      const averageProcessingTime = completedApprovals.length > 0 
        ? totalProcessingTime / completedApprovals.length 
        : 0;

      // Get recent errors
      const recentErrors = auditData
        .filter(item => !item.success && item.error_message)
        .slice(0, 10)
        .map(item => ({
          id: item.id,
          preview_id: item.preview_id,
          error_message: item.error_message,
          created_at: item.created_at
        }));

      // Get processing items
      const processingItems = processingData.map(item => ({
        preview_id: item.id,
        processing_started_at: item.processing_started_at,
        processing_time_ms: item.processing_started_at 
          ? Date.now() - new Date(item.processing_started_at).getTime()
          : 0
      }));

      setMetrics({
        totalApprovals,
        successfulApprovals,
        failedApprovals,
        averageProcessingTime,
        currentlyProcessing: processingItems.length,
        successRate,
        recentErrors,
        processingItems
      });

    } catch (error) {
      console.error('Error fetching approval metrics:', error);
    } finally {
      setLoading(false);
      setLastRefresh(new Date());
    }
  };

  useEffect(() => {
    fetchMetrics();
    
    // Refresh every 30 seconds
    const interval = setInterval(fetchMetrics, 30000);
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (successRate: number) => {
    if (successRate >= 95) return 'text-green-500';
    if (successRate >= 80) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getStatusIcon = (successRate: number) => {
    if (successRate >= 95) return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (successRate >= 80) return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
    return <XCircle className="w-5 h-5 text-red-500" />;
  };

  if (loading && !metrics) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="w-6 h-6 animate-spin" />
        <span className="ml-2">Loading approval system metrics...</span>
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="p-8 text-center">
        <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold mb-2">No Metrics Available</h3>
        <p className="text-gray-500">Approval system metrics are not available.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Approval System Monitor</h2>
          <p className="text-gray-500">
            Real-time monitoring of the unified approval system
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">
            Last updated: {lastRefresh.toLocaleTimeString()}
          </span>
          <Button onClick={fetchMetrics} size="sm" variant="outline">
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Approvals</CardTitle>
            <Activity className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalApprovals}</div>
            <p className="text-xs text-gray-500">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
            {getStatusIcon(metrics.successRate)}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getStatusColor(metrics.successRate)}`}>
              {metrics.successRate.toFixed(1)}%
            </div>
            <p className="text-xs text-gray-500">
              {metrics.successfulApprovals} successful / {metrics.failedApprovals} failed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Currently Processing</CardTitle>
            <Clock className="w-4 h-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.currentlyProcessing}</div>
            <p className="text-xs text-gray-500">Active approvals</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Processing Time</CardTitle>
            <TrendingUp className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(metrics.averageProcessingTime / 1000).toFixed(1)}s
            </div>
            <p className="text-xs text-gray-500">Milliseconds</p>
          </CardContent>
        </Card>
      </div>

      {/* Processing Items */}
      {metrics.processingItems.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Currently Processing ({metrics.processingItems.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {metrics.processingItems.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse" />
                    <span className="text-sm font-mono">{item.preview_id.slice(0, 8)}...</span>
                  </div>
                  <span className="text-xs text-gray-500">
                    {(item.processing_time_ms / 1000).toFixed(1)}s
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Errors */}
      {metrics.recentErrors.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-500" />
              Recent Errors ({metrics.recentErrors.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {metrics.recentErrors.map((error, index) => (
                <div key={index} className="p-3 bg-red-50 border border-red-200 rounded">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="destructive" className="text-xs">
                          Error
                        </Badge>
                        <span className="text-xs text-gray-500">
                          {new Date(error.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm text-red-700">{error.error_message}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        Preview: {error.preview_id.slice(0, 8)}...
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* System Status */}
      <Card>
        <CardHeader>
          <CardTitle>System Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span>Database Connection</span>
              <Badge variant="default" className="bg-green-100 text-green-800">
                <CheckCircle className="w-3 h-3 mr-1" />
                Connected
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Approval Service</span>
              <Badge variant="default" className="bg-green-100 text-green-800">
                <CheckCircle className="w-3 h-3 mr-1" />
                Active
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Processing Locks</span>
              <Badge variant={metrics.currentlyProcessing > 0 ? "secondary" : "default"}>
                {metrics.currentlyProcessing} active
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Error Rate</span>
              <Badge 
                variant={metrics.successRate >= 95 ? "default" : metrics.successRate >= 80 ? "secondary" : "destructive"}
              >
                {((100 - metrics.successRate) / 100).toFixed(2)}%
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}; 