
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
            suggestion: validation.suggestion || 'Update to use proper YouTube channel ID format'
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
            suggestion: 'Review channel configuration and reactivate if needed'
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
            active_status: false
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

  return {
    issues,
    loading,
    fixing,
    checkChannelHealth,
    fixChannelIssue
  };
};
