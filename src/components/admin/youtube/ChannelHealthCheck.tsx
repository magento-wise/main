
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertTriangle, CheckCircle, XCircle, RefreshCw, Settings } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { validateChannelId } from '@/components/channel/ChannelValidation';

interface ChannelIssue {
  id: string;
  channel_name: string;
  channel_id: string;
  issue: string;
  severity: 'error' | 'warning';
  suggestion: string;
}

interface ChannelHealthCheckProps {
  onRefresh?: () => void;
}

const ChannelHealthCheck: React.FC<ChannelHealthCheckProps> = ({ onRefresh }) => {
  const [issues, setIssues] = React.useState<ChannelIssue[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [fixing, setFixing] = React.useState<string | null>(null);

  const checkChannelHealth = async () => {
    setLoading(true);
    try {
      const { data: channels, error } = await supabase
        .from('youtube_channels')
        .select('*');

      if (error) throw error;

      const foundIssues: ChannelIssue[] = [];

      channels?.forEach(channel => {
        const validation = validateChannelId(channel.channel_id);
        
        if (!validation.isValid) {
          foundIssues.push({
            id: channel.id,
            channel_name: channel.channel_name,
            channel_id: channel.channel_id,
            issue: validation.error || 'Invalid channel ID format',
            severity: 'error',
            suggestion: validation.suggestion || 'Update to use proper YouTube channel ID format'
          });
        }

        // Check for inactive channels with high error counts
        if (!channel.active_status && channel.error_count && channel.error_count > 5) {
          foundIssues.push({
            id: channel.id,
            channel_name: channel.channel_name,
            channel_id: channel.channel_id,
            issue: 'Channel deactivated due to errors',
            severity: 'warning',
            suggestion: 'Review and fix channel configuration, then reactivate'
          });
        }
      });

      setIssues(foundIssues);
      
      if (foundIssues.length === 0) {
        toast({
          title: "Health Check Complete",
          description: "All channels are properly configured!",
        });
      }
    } catch (error: any) {
      console.error('Error checking channel health:', error);
      toast({
        title: "Health Check Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fixChannelIssue = async (channelId: string, issueType: string) => {
    setFixing(channelId);
    try {
      if (issueType.includes('Invalid channel ID')) {
        // Deactivate channels with invalid IDs
        const { error } = await supabase
          .from('youtube_channels')
          .update({ 
            active_status: false,
            last_error: 'Channel deactivated due to invalid channel ID format'
          })
          .eq('id', channelId);

        if (error) throw error;

        toast({
          title: "Channel Deactivated",
          description: "Channel with invalid ID has been deactivated. Please update the channel ID and reactivate.",
          variant: "destructive"
        });
      }

      // Refresh the health check
      await checkChannelHealth();
      onRefresh?.();
    } catch (error: any) {
      console.error('Error fixing channel issue:', error);
      toast({
        title: "Fix Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setFixing(null);
    }
  };

  React.useEffect(() => {
    checkChannelHealth();
  }, []);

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
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-white flex items-center">
            <Settings className="w-5 h-5 mr-2" />
            Channel Health Check
            {issues.length > 0 && (
              <Badge variant="destructive" className="ml-2">
                {issues.length} issue{issues.length !== 1 ? 's' : ''}
              </Badge>
            )}
          </CardTitle>
          <Button
            onClick={checkChannelHealth}
            size="sm"
            variant="outline"
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Check Health
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-gray-400">Checking channel health...</p>
          </div>
        ) : issues.length === 0 ? (
          <div className="text-center py-8">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <p className="text-green-400 font-medium">All channels are healthy!</p>
            <p className="text-sm text-gray-400 mt-2">No configuration issues found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {issues.map((issue) => (
              <div
                key={`${issue.id}-${issue.issue}`}
                className="bg-white/5 rounded-lg border border-white/10 p-4"
              >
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
                        onClick={() => fixChannelIssue(issue.id, issue.issue)}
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
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ChannelHealthCheck;
