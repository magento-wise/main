
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Youtube } from 'lucide-react';
import { useYouTubeMonitoring } from '@/hooks/admin/useYouTubeMonitoring';
import SchedulingStatusCard from './youtube/SchedulingStatusCard';
import MonitoringActionButtons from './youtube/MonitoringActionButtons';
import LastRunResults from './youtube/LastRunResults';
import MonitoringInfoPanel from './youtube/MonitoringInfoPanel';

const YouTubeMonitoringControls = () => {
  const {
    isRunning,
    isTestingCron,
    lastResult,
    systemConfig,
    runMonitoring,
    triggerScheduledCheck,
    testCronSchedule,
    getTimeUntilNext
  } = useYouTubeMonitoring();

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Youtube className="w-5 h-5 mr-2 text-red-500" />
          YouTube Monitoring System
        </CardTitle>
        <CardDescription className="text-gray-300">
          Monitor YouTube channels and automatically generate articles with banners
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-300 mb-2">
              This system checks all active YouTube channels for new videos and automatically:
            </p>
            <ul className="text-xs text-gray-400 space-y-1">
              <li>• Extracts video transcripts</li>
              <li>• Generates SEO-optimized articles</li>
              <li>• Creates branded banners using AI</li>
              <li>• Adds articles to review queue</li>
            </ul>
          </div>
        </div>

        <SchedulingStatusCard 
          systemConfig={systemConfig} 
          getTimeUntilNext={getTimeUntilNext} 
        />

        <MonitoringActionButtons
          isRunning={isRunning}
          isTestingCron={isTestingCron}
          runMonitoring={runMonitoring}
          triggerScheduledCheck={triggerScheduledCheck}
          testCronSchedule={testCronSchedule}
        />

        <LastRunResults lastResult={lastResult} />

        <MonitoringInfoPanel />
      </CardContent>
    </Card>
  );
};

export default YouTubeMonitoringControls;
