import React from 'react';
import { Search } from 'lucide-react';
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

interface ChannelDiscoveryStageProps {
  data: StageData;
}

const ChannelDiscoveryStage: React.FC<ChannelDiscoveryStageProps> = ({ data }) => {
  const getStatusText = () => {
    if (data.details.channelsFound > 0) {
      return `Channels Found (${data.details.channelsFound})`;
    } else if (data.details.apiStatus === 'Connected') {
      return 'Discovering Channels';
    } else {
      return 'API Issues';
    }
  };

  const metrics = [
    { label: 'Duration', value: data.duration || 'N/A', key: 'duration' },
    { label: 'Success Rate', value: `${data.successRate || 0}%`, key: 'successRate' },
    { label: 'Total Channels', value: `${data.count || 0}`, key: 'count' },
    { label: 'Channels Found', value: `${data.details.channelsFound || 0}`, key: 'channelsFound' },
    { label: 'API Status', value: data.details.apiStatus || 'Unknown', key: 'apiStatus' }
  ];

  const details = [
    { label: 'Processing Duration', value: data.details.processingDuration || 'N/A', key: 'processingDuration' },
    { label: 'Recommendations Accuracy', value: `${data.details.recommendationsAccuracy || 0}%`, key: 'recommendationsAccuracy' },
    { label: 'Last Activity', value: data.lastActivity ? new Date(data.lastActivity).toLocaleString() : 'N/A', key: 'lastActivity' }
  ];

  return (
    <WorkflowStageCard
      data={data}
      title="Channel Discovery"
      stageNumber={2}
      icon={<Search className="w-4 h-4 text-[hsl(var(--admin-accent))]" />}
      statusText={getStatusText()}
      metrics={metrics}
      details={details}
    />
  );
};

export default ChannelDiscoveryStage;