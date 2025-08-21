
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Clock, 
  AlertTriangle,
  CheckCircle,
  Loader2
} from 'lucide-react';
import { useYouTubeMonitoring } from '@/hooks/useYouTubeMonitoring';

const YouTubeMonitoringControls: React.FC = () => {
  const {
    isRunning,
    isTestingCron,
    lastResult,
    systemConfig,
    runMonitoring,
    triggerScheduledCheck,
    testCronSchedule,
    getTimeUntilNext,
    loadSystemConfig
  } = useYouTubeMonitoring();

  const timeUntilNext = getTimeUntilNext();

  return (
    <div className="space-y-6">
      {/* Main Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Play className="h-5 w-5" />
            YouTube Monitoring Controls
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4">
            <Button
              onClick={runMonitoring}
              disabled={isRunning}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isRunning ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Running...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Start Manual Monitoring
                </>
              )}
            </Button>

            <Button
              onClick={triggerScheduledCheck}
              variant="outline"
              className="border-green-500 text-green-600 hover:bg-green-50"
            >
              <Clock className="h-4 w-4 mr-2" />
              Trigger Scheduled Check
            </Button>

            <Button
              onClick={testCronSchedule}
              disabled={isTestingCron}
              variant="outline"
              className="border-orange-500 text-orange-600 hover:bg-orange-50"
            >
              {isTestingCron ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Testing...
                </>
              ) : (
                <>
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Test Cron Schedule
                </>
              )}
            </Button>

            <Button
              onClick={loadSystemConfig}
              variant="outline"
              className="border-gray-500 text-gray-600 hover:bg-gray-50"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Refresh Status
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Status Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4" />
              Next Check
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {timeUntilNext || 'לא ידוע'}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Last check: {systemConfig?.last_global_check ? 
                new Date(systemConfig.last_global_check).toLocaleString('he-IL') : 
                'לא ידוע'
              }
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <CheckCircle className="h-4 w-4" />
              Last Result
            </CardTitle>
          </CardHeader>
          <CardContent>
            {lastResult ? (
              <div className="space-y-2">
                <div className="text-2xl font-bold text-green-600">
                  {lastResult.previewsCreated || 0}
                </div>
                <p className="text-xs text-gray-500">
                  Previews created in last run
                </p>
                <p className="text-xs text-gray-400">
                  {new Date(lastResult.timestamp || Date.now()).toLocaleString('he-IL')}
                </p>
              </div>
            ) : (
              <div className="text-gray-400 text-sm">
                No recent results
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <AlertTriangle className="h-4 w-4" />
              System Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Badge 
                variant={systemConfig?.monitoring_enabled ? "default" : "destructive"}
                className={systemConfig?.monitoring_enabled ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}
              >
                {systemConfig?.monitoring_enabled ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Interval: {systemConfig?.monitoring_interval_hours || 'N/A'} hours
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Configuration Display */}
      {systemConfig && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">System Configuration</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-gray-500">Monitoring Enabled</p>
                <p className="font-medium">{systemConfig.monitoring_enabled ? 'Yes' : 'No'}</p>
              </div>
              <div>
                <p className="text-gray-500">Interval (hours)</p>
                <p className="font-medium">{systemConfig.monitoring_interval_hours || 'N/A'}</p>
              </div>
              <div>
                <p className="text-gray-500">Last Global Check</p>
                <p className="font-medium">
                  {systemConfig.last_global_check ? 
                    new Date(systemConfig.last_global_check).toLocaleString('he-IL') : 
                    'Never'
                  }
                </p>
              </div>
              <div>
                <p className="text-gray-500">Active Channels</p>
                <p className="font-medium">{systemConfig.active_channels_count || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default YouTubeMonitoringControls;
