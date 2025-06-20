
import React from 'react';
import YouTubeMonitoringControls from './YouTubeMonitoringControls';
import YouTubeApiKeyCard from './youtube/YouTubeApiKeyCard';
import ProcessingQueueCard from './youtube/ProcessingQueueCard';
import MonitoringControlsCard from './youtube/MonitoringControlsCard';
import SystemStatisticsCard from './youtube/SystemStatisticsCard';

const YouTubeSystem = () => {
  return (
    <div className="space-y-6">
      {/* YouTube Monitoring Controls - New Section */}
      <YouTubeMonitoringControls />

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
