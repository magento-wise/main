
import React from 'react';
import YouTubeMonitoringControls from './YouTubeMonitoringControls';
import YouTubeApiKeyCard from './youtube/YouTubeApiKeyCard';
import ProcessingQueueCard from './youtube/ProcessingQueueCard';
import MonitoringControlsCard from './youtube/MonitoringControlsCard';
import SystemStatisticsCard from './youtube/SystemStatisticsCard';
import ChannelHealthCheck from './youtube/ChannelHealthCheck';
import YouTubeDurationSettings from './youtube/YouTubeDurationSettings';
import AutomatedRotationStatus from './youtube/AutomatedRotationStatus';
import YouTubeKeyDetectionIssue from './youtube/YouTubeKeyDetectionIssue';
import { YouTubeKeyFixer } from './youtube/YouTubeKeyFixer';
import FunctionStatusCard from './youtube/FunctionStatusCard';

const YouTubeSystem = () => {
  const [refreshTrigger, setRefreshTrigger] = React.useState(0);

  const handleRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="space-y-6">
      {/* Deployed Functions Status - New Section */}
      <FunctionStatusCard />

      {/* YouTube Key Detection Issue - New Section */}
      <YouTubeKeyDetectionIssue />

      {/* YouTube API Key Fixer - New Section */}
      <YouTubeKeyFixer />

      {/* Automated Rotation Status - Critical System Monitoring */}
      <AutomatedRotationStatus />

      {/* YouTube Duration Settings - New Section */}
      <YouTubeDurationSettings />

      {/* YouTube Monitoring Controls - New Section */}
      <YouTubeMonitoringControls key={refreshTrigger} />

      {/* Channel Health Check */}
      <ChannelHealthCheck onRefresh={handleRefresh} />

      {/* API Key Management */}
      <YouTubeApiKeyCard />

      {/* Processing Queue Overview */}
      <ProcessingQueueCard />

      {/* Monitoring Controls */}
      <MonitoringControlsCard />

      {/* Statistics */}
      <SystemStatisticsCard />
    </div>
  );
};

export default YouTubeSystem;
