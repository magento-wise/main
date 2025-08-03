
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertTriangle, CheckCircle, XCircle, RefreshCw, Clock, AlertCircle } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface ChannelIssue {
  id: string;
  channel_name: string;
  channel_id: string;
  issue: string;
  severity: 'error' | 'warning';
  suggestion: string;
  last_error?: string;
  error_timestamp?: string;
}

interface ChannelIssueCardProps {
  issue: ChannelIssue;
  fixing: string | null;
  onFix: (channelId: string, issueType: string) => void;
}

const ChannelIssueCard: React.FC<ChannelIssueCardProps> = ({ issue, fixing, onFix }) => {
  const [showDetails, setShowDetails] = React.useState(false);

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

  const formatTimestamp = (timestamp?: string) => {
    if (!timestamp) return 'Unknown';
    
    try {
      const date = new Date(timestamp);
      const now = new Date();
      const diffMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
      
      if (diffMinutes < 60) return `${diffMinutes}m ago`;
      if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)}h ago`;
      return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
    } catch {
      return 'Invalid date';
    }
  };

  const getFixButtonText = (issueType: string) => {
    if (issueType.includes('Invalid channel ID')) return 'Deactivate';
    if (issueType.includes('Monitoring is disabled')) return 'Enable Monitoring';
    if (issueType.includes('not checked')) return 'Force Check';
    return 'Fix Issue';
  };

  return (
    <div className="bg-white/5 rounded-lg border border-white/10 p-4">
      <div className="flex items-start justify-between">
        <div className="flex items-start space-x-3 flex-1">
          {getSeverityIcon(issue.severity)}
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <h4 className="text-white font-medium">{issue.channel_name}</h4>
              <Collapsible open={showDetails} onOpenChange={setShowDetails}>
                <CollapsibleTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    className="text-gray-400 hover:text-white p-1"
                  >
                    <AlertCircle className="w-3 h-3" />
                  </Button>
                </CollapsibleTrigger>
              </Collapsible>
            </div>
            <p className="text-sm text-gray-400 mb-1">ID: {issue.channel_id}</p>
            <p className="text-sm text-red-400 mb-2">{issue.issue}</p>
            <p className="text-xs text-gray-500">{issue.suggestion}</p>
            
            {/* Error timestamp */}
            {issue.error_timestamp && (
              <div className="flex items-center mt-2 text-xs text-gray-500">
                <Clock className="w-3 h-3 mr-1" />
                Last error: {formatTimestamp(issue.error_timestamp)}
              </div>
            )}

            {/* Collapsible detailed error information */}
            <Collapsible open={showDetails} onOpenChange={setShowDetails}>
              <CollapsibleContent className="mt-3">
                <div className="bg-black/20 rounded p-3 border border-white/5">
                  <h5 className="text-xs font-medium text-gray-300 mb-2">Detailed Error Information:</h5>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-gray-400">Error Message:</span>
                      <p className="text-red-300 font-mono bg-red-900/20 p-1 rounded mt-1">
                        {issue.last_error || 'No detailed error message available'}
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-400">Channel ID Format:</span>
                      <p className="text-gray-300 font-mono bg-gray-800/50 p-1 rounded mt-1">
                        {issue.channel_id} 
                        <span className="ml-2 text-xs">
                          ({issue.channel_id.length} chars, {issue.channel_id.startsWith('UC') ? '✓' : '✗'} UC prefix)
                        </span>
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-400">Issue Category:</span>
                      <p className="text-gray-300 mt-1">{issue.severity === 'error' ? 'Critical Error' : 'Warning'}</p>
                    </div>
                    <div>
                      <span className="text-gray-400">Recommended Action:</span>
                      <p className="text-blue-300 mt-1">{issue.suggestion}</p>
                    </div>
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Badge className={getSeverityColor(issue.severity)}>
            {issue.severity.toUpperCase()}
          </Badge>
          {(issue.severity === 'error' || issue.issue.includes('Monitoring is disabled')) && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onFix(issue.id, issue.issue)}
              disabled={fixing === issue.id}
              className={
                issue.severity === 'error' 
                  ? "bg-red-600/20 border-red-500/30 text-red-400 hover:bg-red-600/30"
                  : "bg-blue-600/20 border-blue-500/30 text-blue-400 hover:bg-blue-600/30"
              }
            >
              {fixing === issue.id ? (
                <RefreshCw className="w-3 h-3 animate-spin" />
              ) : (
                getFixButtonText(issue.issue)
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChannelIssueCard;
