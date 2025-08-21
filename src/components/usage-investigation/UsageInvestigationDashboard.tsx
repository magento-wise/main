import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { APICallLogger, UsageMetrics } from '@/services/APICallLogger';
import { QuotaOptimizer, OptimizationRecommendation } from '@/services/QuotaOptimizer';
import { SmartCache } from '@/services/SmartCache';
import { useUsageAnalysis, useSystemHealthAlerts } from '@/hooks/useSystemHealthAnalysis';
import { AlertTriangle, TrendingUp, Clock, Zap, RefreshCw, Activity, Shield } from 'lucide-react';

interface DashboardStats {
  totalCalls: number;
  quotaUsed: number;
  quotaPercentage: number;
  successRate: number;
  avgResponseTime: number;
  cacheHitRate: number;
}

export const UsageInvestigationDashboard: React.FC = () => {
  const [timeRange, setTimeRange] = useState<'hour' | 'day'>('day');
  const [recommendations, setRecommendations] = useState<OptimizationRecommendation[]>([]);
  const [cacheHitRate, setCacheHitRate] = useState(0);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  // Use enhanced system health analysis
  const usageAnalysis = useUsageAnalysis();
  const healthAlerts = useSystemHealthAlerts();

  const logger = APICallLogger.getInstance();
  const optimizer = QuotaOptimizer.getInstance();
  const cache = SmartCache.getInstance();

  const loadDashboardData = async () => {
    try {
      // Get quota status and recommendations
      const quotaStatus = await optimizer.checkQuotaThresholds();
      
      // Get cache stats
      const cacheStats = cache.getStats();
      
      setRecommendations(quotaStatus.recommendations);
      setCacheHitRate(cacheStats.hitRate * 100);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    }
  };

  useEffect(() => {
    loadDashboardData();
    const interval = setInterval(loadDashboardData, 30000); // Update every 30 seconds
    return () => clearInterval(interval);
  }, [timeRange]);

  // Calculate quota percentage from usage analysis
  const quotaPercentage = usageAnalysis.totalQuotaUsed > 0 
    ? Math.min((usageAnalysis.totalQuotaUsed / 10000) * 100, 100) // Assuming 10k daily limit
    : 0;

  const getStatusColor = (percentage: number) => {
    if (percentage >= 95) return 'bg-red-500';
    if (percentage >= 85) return 'bg-orange-500';
    if (percentage >= 70) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const getStatusText = (percentage: number) => {
    if (percentage >= 95) return 'Emergency';
    if (percentage >= 85) return 'Critical';
    if (percentage >= 70) return 'Warning';
    return 'Normal';
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-200';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  if (usageAnalysis.isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
        <span className="ml-2 text-gray-600">Loading usage data...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">YouTube API Usage Investigation</h1>
          <p className="text-gray-600">Real-time monitoring and optimization dashboard</p>
        </div>
        <div className="flex items-center space-x-4">
          <Select value={timeRange} onValueChange={(value: 'hour' | 'day') => setTimeRange(value)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hour">Last Hour</SelectItem>
              <SelectItem value="day">Last Day</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={() => { loadDashboardData(); usageAnalysis.refresh(); }} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* System Health Status */}
      {healthAlerts.overallStatus !== 'healthy' && (
        <Card className={`border-l-4 ${healthAlerts.overallStatus === 'critical' ? 'border-l-red-500 bg-red-50' : 'border-l-orange-500 bg-orange-50'}`}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Shield className={`h-6 w-6 ${healthAlerts.overallStatus === 'critical' ? 'text-red-500' : 'text-orange-500'}`} />
                <div>
                  <h3 className="font-medium text-gray-900">System Health Alert</h3>
                  <p className="text-sm text-gray-600">
                    {healthAlerts.criticalAlerts.length} critical, {healthAlerts.warningAlerts.length} warning alerts
                  </p>
                </div>
              </div>
              <Badge variant={healthAlerts.overallStatus === 'critical' ? 'destructive' : 'secondary'}>
                {healthAlerts.overallStatus.toUpperCase()}
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total API Calls</p>
                <p className="text-2xl font-bold text-gray-900">{usageAnalysis.totalCalls.toLocaleString()}</p>
                <p className="text-xs text-gray-500 mt-1">
                  Trend: {usageAnalysis.trendAnalysis.hourlyTrend}
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Quota Usage</p>
                <div className="flex items-center space-x-2">
                  <p className="text-2xl font-bold text-gray-900">{quotaPercentage.toFixed(1)}%</p>
                  <Badge className={`${getStatusColor(quotaPercentage)} text-white`}>
                    {getStatusText(quotaPercentage)}
                  </Badge>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {usageAnalysis.totalQuotaUsed.toLocaleString()} quota used
                </p>
              </div>
              <AlertTriangle className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Success Rate</p>
                <p className="text-2xl font-bold text-gray-900">{usageAnalysis.successRate.toFixed(1)}%</p>
                <p className="text-xs text-gray-500 mt-1">
                  Efficiency: {usageAnalysis.quotaEfficiency.toFixed(1)} quota/call
                </p>
              </div>
              <Zap className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Avg Response</p>
                <p className="text-2xl font-bold text-gray-900">{usageAnalysis.avgResponseTime.toFixed(0)}ms</p>
                <p className="text-xs text-gray-500 mt-1">
                  Cache: {cacheHitRate.toFixed(1)}% hit rate
                </p>
              </div>
              <Clock className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-indigo-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Anomalies</p>
                <p className="text-2xl font-bold text-gray-900">{usageAnalysis.anomalies.length}</p>
                <p className="text-xs text-gray-500 mt-1">
                  Last 24 hours
                </p>
              </div>
              <Activity className="h-8 w-8 text-indigo-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertTriangle className="h-5 w-5 mr-2 text-orange-500" />
              Optimization Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recommendations.map((rec, index) => (
                <div key={index} className={`p-3 rounded-lg border ${getPriorityColor(rec.priority)}`}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h4 className="font-medium">{rec.message}</h4>
                      <p className="text-sm mt-1">{rec.action}</p>
                    </div>
                    <div className="text-right ml-4">
                      <Badge variant="outline" className="mb-1">
                        {rec.priority.toUpperCase()}
                      </Badge>
                      <p className="text-xs text-gray-600">
                        Est. savings: {rec.estimated_savings} quota/day
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Anomalies Detection */}
      {usageAnalysis.anomalies.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Activity className="h-5 w-5 mr-2 text-indigo-500" />
              Detected Anomalies
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {usageAnalysis.anomalies.map((anomaly, index) => (
                <div key={index} className={`p-3 rounded-lg border ${
                  anomaly.severity === 'high' ? 'bg-red-50 border-red-200' :
                  anomaly.severity === 'medium' ? 'bg-orange-50 border-orange-200' :
                  'bg-yellow-50 border-yellow-200'
                }`}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h4 className="font-medium capitalize">{anomaly.type.replace('_', ' ')}</h4>
                      <p className="text-sm mt-1">{anomaly.description}</p>
                    </div>
                    <div className="text-right ml-4">
                      <Badge variant="outline" className={
                        anomaly.severity === 'high' ? 'border-red-300 text-red-700' :
                        anomaly.severity === 'medium' ? 'border-orange-300 text-orange-700' :
                        'border-yellow-300 text-yellow-700'
                      }>
                        {anomaly.severity.toUpperCase()}
                      </Badge>
                      <p className="text-xs text-gray-600 mt-1">
                        {anomaly.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Top Consumers */}
      <Card>
        <CardHeader>
          <CardTitle>Top Quota Consumers</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {usageAnalysis.topConsumers.map((consumer, index) => (
              <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{consumer.function_name}</p>
                  <p className="text-sm text-gray-600">
                    {consumer.call_count} calls • {consumer.efficiency_score.toFixed(1)} quota/call
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-900">{consumer.total_quota} quota</p>
                  <div className="w-24 bg-gray-200 rounded-full h-2 mt-1">
                    <div 
                      className="bg-blue-500 h-2 rounded-full" 
                      style={{ 
                        width: `${Math.min((consumer.total_quota / Math.max(...usageAnalysis.topConsumers.map(c => c.total_quota))) * 100, 100)}%` 
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Footer */}
      <div className="text-center text-sm text-gray-500">
        Last updated: {lastUpdated.toLocaleTimeString()}
      </div>
    </div>
  );
};