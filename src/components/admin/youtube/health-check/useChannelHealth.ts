
import React from 'react';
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
  last_error?: string;
  error_timestamp?: string;
}

export const useChannelHealth = (onRefresh?: () => void) => {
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
            suggestion: validation.suggestion || 'Update to use proper YouTube channel ID format',
            last_error: `Channel ID validation failed: ${validation.error}`,
            error_timestamp: new Date().toISOString()
          });
        }

        // Check for inactive channels
        if (!channel.active_status) {
          foundIssues.push({
            id: channel.id,
            channel_name: channel.channel_name,
            channel_id: channel.channel_id,
            issue: 'Channel is currently inactive',
            severity: 'warning',
            suggestion: 'Review channel configuration and reactivate if needed',
            last_error: 'Channel has been deactivated due to configuration issues',
            error_timestamp: channel.updated_at || new Date().toISOString()
          });
        }

        // Check for monitoring issues
        if (channel.active_status && !channel.monitoring_enabled) {
          foundIssues.push({
            id: channel.id,
            channel_name: channel.channel_name,
            channel_id: channel.channel_id,
            issue: 'Monitoring is disabled for active channel',
            severity: 'warning',
            suggestion: 'Enable monitoring to track new videos from this channel',
            last_error: 'Channel monitoring has been manually disabled',
            error_timestamp: channel.updated_at || new Date().toISOString()
          });
        }

        // Check for stale channels (not checked in over 24 hours)
        const lastChecked = new Date(channel.last_checked_at);
        const hoursSinceLastCheck = (Date.now() - lastChecked.getTime()) / (1000 * 60 * 60);
        
        if (hoursSinceLastCheck > 24 && channel.active_status && channel.monitoring_enabled) {
          foundIssues.push({
            id: channel.id,
            channel_name: channel.channel_name,
            channel_id: channel.channel_id,
            issue: `Channel not checked for ${Math.floor(hoursSinceLastCheck)} hours`,
            severity: 'warning',
            suggestion: 'Check system monitoring status and API key health',
            last_error: `Last successful check was ${Math.floor(hoursSinceLastCheck)} hours ago`,
            error_timestamp: channel.last_checked_at
          });
        }
      });

      setIssues(foundIssues);
      
      if (foundIssues.length === 0) {
        toast({
          title: "Health Check Complete",
          description: "All channels are properly configured!",
        });
      } else {
        toast({
          title: "Issues Found",
          description: `Found ${foundIssues.length} channel issue${foundIssues.length !== 1 ? 's' : ''} requiring attention`,
          variant: "destructive"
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
            last_error: `Deactivated due to invalid channel ID: ${issueType}`,
            updated_at: new Date().toISOString()
          })
          .eq('id', channelId);

        if (error) throw error;

        toast({
          title: "Channel Deactivated",
          description: "Channel with invalid ID has been deactivated. Please update the channel ID and reactivate.",
          variant: "destructive"
        });
      } else if (issueType.includes('Monitoring is disabled')) {
        // Re-enable monitoring
        const { error } = await supabase
          .from('youtube_channels')
          .update({ 
            monitoring_enabled: true,
            updated_at: new Date().toISOString()
          })
          .eq('id', channelId);

        if (error) throw error;

        toast({
          title: "Monitoring Enabled",
          description: "Channel monitoring has been re-enabled.",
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

  return {
    issues,
    loading,
    fixing,
    checkChannelHealth,
    fixChannelIssue
  };
};
