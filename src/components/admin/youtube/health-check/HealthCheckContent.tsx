
import React from 'react';
import { CheckCircle } from 'lucide-react';
import ChannelIssueCard from './ChannelIssueCard';

interface ChannelIssue {
  id: string;
  channel_name: string;
  channel_id: string;
  issue: string;
  severity: 'error' | 'warning';
  suggestion: string;
}

interface HealthCheckContentProps {
  loading: boolean;
  issues: ChannelIssue[];
  fixing: string | null;
  onFix: (channelId: string, issueType: string) => void;
}

const HealthCheckContent: React.FC<HealthCheckContentProps> = ({
  loading,
  issues,
  fixing,
  onFix
}) => {
  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"></div>
        <p className="text-gray-400">Checking channel health...</p>
      </div>
    );
  }

  if (issues.length === 0) {
    return (
      <div className="text-center py-8">
        <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
        <p className="text-green-400 font-medium">All channels are healthy!</p>
        <p className="text-sm text-gray-400 mt-2">No configuration issues found</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {issues.map((issue) => (
        <ChannelIssueCard
          key={`${issue.id}-${issue.issue}`}
          issue={issue}
          fixing={fixing}
          onFix={onFix}
        />
      ))}
    </div>
  );
};

export default HealthCheckContent;
