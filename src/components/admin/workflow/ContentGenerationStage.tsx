import React from 'react';
import { Bot } from 'lucide-react';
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

interface ContentGenerationStageProps {
  data: StageData;
}

const ContentGenerationStage: React.FC<ContentGenerationStageProps> = ({ data }) => {
  const getStatusText = () => {
    if (data.details.articlesInGeneration > 0) {
      return `AI Processing (${data.details.articlesInGeneration})`;
    } else if (data.details.articlesGenerated > 0) {
      return `Articles Generated (${data.details.articlesGenerated})`;
    } else if (data.status === 'inactive') {
      return 'Generation Failed';
    } else {
      return 'Waiting for User Approval';
    }
  };

  const metrics = [
    { label: 'Duration', value: data.duration || 'N/A', key: 'duration' },
    { label: 'Success Rate', value: `${data.successRate || 0}%`, key: 'successRate' },
    { label: 'In Generation', value: `${data.details.articlesInGeneration || 0}`, key: 'articlesInGeneration' },
    { label: 'Generated', value: `${data.details.articlesGenerated || 0}`, key: 'articlesGenerated' },
    { label: 'AI Model Performance', value: `${data.details.aiModelPerformance || 0}%`, key: 'aiModelPerformance' }
  ];

  const details = [
    { label: 'Processing Stage', value: data.details.processingStage || 'N/A', key: 'processingStage' },
    { label: 'Avg Processing Time', value: data.details.avgProcessingTime || 'N/A', key: 'avgProcessingTime' },
    { label: 'AI Model Performance', value: `${data.details.aiModelPerformance || 0}%`, key: 'aiModelPerformance' }
  ];

  return (
    <WorkflowStageCard
      data={data}
      title="Content Generation"
      stageNumber={4}
      icon={<Bot className="w-4 h-4 text-[hsl(var(--admin-accent))]" />}
      statusText={getStatusText()}
      metrics={metrics}
      details={details}
    />
  );
};

export default ContentGenerationStage;