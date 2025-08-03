import React from 'react';
import { Settings } from 'lucide-react';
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

interface AccountSetupStageProps {
  data: StageData;
}

const AccountSetupStage: React.FC<AccountSetupStageProps> = ({ data }) => {
  const getStatusText = () => {
    if (data.details.websiteAnalyzed) {
      return 'Website Analysis Complete';
    } else if (data.details.setupComplete) {
      return 'Setup Complete';
    } else {
      return 'Website Analysis Pending';
    }
  };

  const metrics = [
    { label: 'Duration', value: data.duration || 'N/A', key: 'duration' },
    { label: 'Success Rate', value: `${data.successRate || 0}%`, key: 'successRate' },
    { label: 'Setup Tasks', value: `${data.count || 0}`, key: 'count' },
    { label: 'Website URL', value: data.details.websiteUrl || 'Not set', key: 'websiteUrl' },
    { label: 'Industry', value: data.details.industryDetected || 'Unknown', key: 'industry' }
  ];

  const details = [
    { label: 'Website Analyzed', value: data.details.websiteAnalyzed || false, key: 'websiteAnalyzed' },
    { label: 'Setup Complete', value: data.details.setupComplete || false, key: 'setupComplete' },
    { label: 'Onboarding Step', value: data.details.onboardingStep || 'Not started', key: 'onboardingStep' }
  ];

  return (
    <WorkflowStageCard
      data={data}
      title="Account Setup"
      stageNumber={1}
      icon={<Settings className="w-4 h-4 text-[hsl(var(--admin-accent))]" />}
      statusText={getStatusText()}
      metrics={metrics}
      details={details}
    />
  );
};

export default AccountSetupStage;