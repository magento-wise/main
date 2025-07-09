import React from 'react';
import { MonitorSpeaker } from 'lucide-react';
import WorkflowStageCard from './WorkflowStageCard';

interface StageData {
  id: string;
  name: string;
  status: 'healthy' | 'warning' | 'error' | 'inactive';
  duration?: string;
  successRate?: number;
  lastActivity?: string;
  details: Record<string, any>;
  count?: number;
}

interface ContentMonitoringStageProps {
  data: StageData;
}

const ContentMonitoringStage: React.FC<ContentMonitoringStageProps> = ({ data }) => {
  const getStatusText = () => {
    if (data.details.activeChannels > 0) {
      return `Monitoring Active (${data.details.activeChannels})`;
    } else if (data.details.videosInQueue > 0) {
      return `Processing Videos (${data.details.videosInQueue})`;
    } else if (data.status === 'inactive') {
      return 'Monitoring Paused';
    } else {
      return 'Monitoring Failed';
    }
  };

  const metrics = [
    { label: 'Duration', value: data.duration || 'N/A', key: 'duration' },
    { label: 'Success Rate', value: `${data.successRate || 0}%`, key: 'successRate' },
    { label: 'Active Channels', value: `${data.details.activeChannels || 0}`, key: 'activeChannels' },
    { label: 'Videos in Queue', value: `${data.details.videosInQueue || 0}`, key: 'videosInQueue' },
    { label: 'Processing Rate', value: data.details.processingRate || 'N/A', key: 'processingRate' }
  ];

  const details = [
    { label: 'Processing Rate', value: data.details.processingRate || 'N/A', key: 'processingRate' },
    { label: 'Failed Attempts', value: data.details.failedAttempts || 0, key: 'failedAttempts' },
    { label: 'Last Activity', value: data.lastActivity ? new Date(data.lastActivity).toLocaleString() : 'N/A', key: 'lastActivity' }
  ];

  return (
    <WorkflowStageCard
      data={data}
      title="Content Monitoring"
      stageNumber={3}
      icon={<MonitorSpeaker className="w-4 h-4 text-[hsl(var(--admin-accent))]" />}
      statusText={getStatusText()}
      metrics={metrics}
      details={details}
    />
  );
};

export default ContentMonitoringStage;