
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertTriangle, CheckCircle, XCircle, RefreshCw } from 'lucide-react';

interface ChannelIssue {
  id: string;
  channel_name: string;
  channel_id: string;
  issue: string;
  severity: 'error' | 'warning';
  suggestion: string;
}

interface ChannelIssueCardProps {
  issue: ChannelIssue;
  fixing: string | null;
  onFix: (channelId: string, issueType: string) => void;
}

const ChannelIssueCard: React.FC<ChannelIssueCardProps> = ({ issue, fixing, onFix }) => {
  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'error':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      default:
        return <CheckCircle className="w-4 w-4 text-green-500" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'error':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'warning':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      default:
        return 'bg-green-500/20 text-green-400 border-green-500/30';
    }
  };

  return (
    <div className="bg-white/5 rounded-lg border border-white/10 p-4">
      <div className="flex items-start justify-between">
        <div className="flex items-start space-x-3 flex-1">
          {getSeverityIcon(issue.severity)}
          <div className="flex-1">
            <h4 className="text-white font-medium">{issue.channel_name}</h4>
            <p className="text-sm text-gray-400 mb-1">ID: {issue.channel_id}</p>
            <p className="text-sm text-red-400 mb-2">{issue.issue}</p>
            <p className="text-xs text-gray-500">{issue.suggestion}</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Badge className={getSeverityColor(issue.severity)}>
            {issue.severity.toUpperCase()}
          </Badge>
          {issue.severity === 'error' && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onFix(issue.id, issue.issue)}
              disabled={fixing === issue.id}
              className="bg-red-600/20 border-red-500/30 text-red-400 hover:bg-red-600/30"
            >
              {fixing === issue.id ? (
                <RefreshCw className="w-3 h-3 animate-spin" />
              ) : (
                'Deactivate'
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChannelIssueCard;
