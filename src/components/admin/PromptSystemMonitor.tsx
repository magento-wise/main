import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, AlertTriangle, CheckCircle, Activity, RefreshCw } from 'lucide-react';
import { getPromptMonitoringStats, PromptSystemMonitor } from '@/lib/prompt-system/monitor';

export const PromptSystemMonitorDashboard = () => {
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const refreshData = () => {
    setIsLoading(true);
    try {
      const data = PromptSystemMonitor.getDashboardData();
      setDashboardData(data);
      setLastRefresh(new Date());
    } catch (error) {
      console.error('Error refreshing prompt monitor data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshData();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(refreshData, 30000);
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'HEALTHY': return 'text-green-400 border-green-400';
      case 'WARNING': return 'text-yellow-400 border-yellow-400';
      case 'CRITICAL': return 'text-red-400 border-red-400';
      default: return 'text-gray-400 border-gray-400';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'HEALTHY': return <CheckCircle className="w-5 h-5" />;
      case 'WARNING': return <AlertTriangle className="w-5 h-5" />;
      case 'CRITICAL': return <AlertTriangle className="w-5 h-5" />;
      default: return <Activity className="w-5 h-5" />;
    }
  };

  if (isLoading && !dashboardData) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">Prompt System Monitor</h2>
          <RefreshCw className="w-5 h-5 text-gray-400 animate-spin" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <Card key={i} className="bg-white/5 border-white/10">
              <CardContent className="p-6">
                <div className="animate-pulse space-y-3">
                  <div className="h-4 bg-white/10 rounded w-3/4"></div>
                  <div className="h-8 bg-white/10 rounded w-1/2"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Shield className="w-6 h-6" />
            Prompt System Monitor
          </h2>
          <p className="text-gray-300 mt-1">
            Real-time monitoring of hierarchical prompt system enforcement
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-400">
            Last updated: {lastRefresh.toLocaleTimeString()}
          </span>
          <Button
            onClick={refreshData}
            disabled={isLoading}
            variant="outline"
            size="sm"
            className="border-white/20 text-white hover:bg-white/10"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Status Alert */}
      {dashboardData?.status !== 'HEALTHY' && (
        <Alert className={`border-2 ${dashboardData?.status === 'CRITICAL' ? 'border-red-500 bg-red-500/10' : 'border-yellow-500 bg-yellow-500/10'}`}>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="text-white">
            {dashboardData?.status === 'CRITICAL' 
              ? '🚨 CRITICAL: Multiple hardcoded prompts detected in the last hour!'
              : '⚠️ WARNING: Hardcoded prompts detected. Monitor closely.'
            }
          </AlertDescription>
        </Alert>
      )}

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">System Status</p>
                <div className="flex items-center gap-2 mt-1">
                  {getStatusIcon(dashboardData?.status)}
                  <Badge variant="outline" className={getStatusColor(dashboardData?.status)}>
                    {dashboardData?.status || 'UNKNOWN'}
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Total Violations</p>
                <p className="text-2xl font-bold text-white">
                  {dashboardData?.stats?.totalViolations || 0}
                </p>
              </div>
              <AlertTriangle className="w-8 h-8 text-red-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Recent (1h)</p>
                <p className="text-2xl font-bold text-white">
                  {dashboardData?.stats?.recentViolations || 0}
                </p>
              </div>
              <Activity className="w-8 h-8 text-yellow-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Avg Confidence</p>
                <p className="text-2xl font-bold text-white">
                  {Math.round(dashboardData?.stats?.averageConfidence || 0)}%
                </p>
              </div>
              <Shield className="w-8 h-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-white/5 border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Recent Alerts</CardTitle>
            <CardDescription>Latest hardcoded prompt detections</CardDescription>
          </CardHeader>
          <CardContent>
            {dashboardData?.recentAlerts?.length > 0 ? (
              <div className="space-y-3">
                {dashboardData.recentAlerts.map((alert: any, index: number) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge 
                          variant="outline" 
                          className={
                            alert.level === 'HIGH' ? 'text-red-400 border-red-400' :
                            alert.level === 'MEDIUM' ? 'text-yellow-400 border-yellow-400' :
                            'text-blue-400 border-blue-400'
                          }
                        >
                          {alert.level}
                        </Badge>
                        <span className="text-white text-sm">{alert.location}</span>
                      </div>
                      <p className="text-gray-400 text-xs mt-1">
                        {new Date(alert.timestamp).toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-white font-medium">{alert.confidence}%</p>
                      <p className="text-gray-400 text-xs">confidence</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-400" />
                <p className="text-gray-400">No recent alerts</p>
                <p className="text-gray-500 text-sm">Hierarchical prompt system is working correctly</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-white/5 border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Top Violation Locations</CardTitle>
            <CardDescription>Areas with most hardcoded prompt detections</CardDescription>
          </CardHeader>
          <CardContent>
            {dashboardData?.stats?.topLocations?.length > 0 ? (
              <div className="space-y-3">
                {dashboardData.stats.topLocations.map((location: any, index: number) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                    <span className="text-white">{location.location}</span>
                    <Badge variant="outline" className="text-red-400 border-red-400">
                      {location.count} violations
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Shield className="w-12 h-12 mx-auto mb-4 text-green-400" />
                <p className="text-gray-400">No violations detected</p>
                <p className="text-gray-500 text-sm">All locations are using hierarchical prompts</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle className="text-white">System Actions</CardTitle>
          <CardDescription>Manage prompt system monitoring</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <Button
              onClick={() => PromptSystemMonitor.clearViolations()}
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10"
            >
              Clear Violation History
            </Button>
            <Button
              onClick={refreshData}
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10"
            >
              Force Refresh
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};