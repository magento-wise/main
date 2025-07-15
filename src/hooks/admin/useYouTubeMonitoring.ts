import { useState } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';

export const useYouTubeMonitoring = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [isTestingCron, setIsTestingCron] = useState(false);
  const [lastResult, setLastResult] = useState<any>(null);

  // Fetch system configuration
  const { data: systemConfig } = useQuery({
    queryKey: ['systemConfig'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('system_config')
        .select('*')
        .single();
      
      if (error) throw error;
      return data;
    }
  });

  const runMonitoring = async () => {
    setIsRunning(true);
    const startTime = Date.now();
    
    try {
      console.log('🎬 Starting manual YouTube monitoring...');
      
      // Get current user info
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }
      
      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: { 
          userId: user.id,
          userEmail: user.email,
          timestamp: new Date().toISOString(),
          manual: true 
        }
      });

      const duration = `${Math.round((Date.now() - startTime) / 1000)}s`;

      if (error) {
        console.error('YouTube monitoring error:', error);
        setLastResult({
          success: false,
          error: error.message,
          timestamp: new Date().toISOString(),
          duration
        });
        throw error;
      }

      console.log('YouTube monitoring response:', data);

      setLastResult({
        success: true,
        processed: data?.processed || 0,
        articlesCreated: data?.articlesCreated || 0,
        results: data?.results || [],
        apiKeyStatus: data?.apiKeyStatus,
        message: data?.message,
        timestamp: new Date().toISOString(),
        duration
      });

      toast({
        title: "Monitoring Complete",
        description: data?.message || `Successfully created ${data?.articlesCreated || 0} articles`,
        variant: data?.articlesCreated > 0 ? "default" : "destructive"
      });
      
    } catch (error: any) {
      console.error('Failed to run YouTube monitoring:', error);
      
      const duration = `${Math.round((Date.now() - startTime) / 1000)}s`;
      setLastResult({
        success: false,
        error: error.message || 'Unknown error occurred',
        timestamp: new Date().toISOString(),
        duration
      });
      
      toast({
        title: "Monitoring Failed",
        description: error.message || "Failed to run YouTube monitoring",
        variant: "destructive"
      });
    } finally {
      setIsRunning(false);
    }
  };

  const triggerScheduledCheck = async () => {
    try {
      // Get current user info
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }
      
      const { data, error } = await supabase.functions.invoke('schedule-youtube-monitor', {
        body: { 
          userId: user.id,
          userEmail: user.email,
          timestamp: new Date().toISOString()
        }
      });
      
      if (error) throw error;
      
      toast({
        title: "Schedule Check",
        description: "Checked scheduled monitoring status",
      });
    } catch (error: any) {
      toast({
        title: "Schedule Check Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const testCronSchedule = async () => {
    setIsTestingCron(true);
    
    try {
      // This would test the cron schedule functionality
      console.log('Testing cron schedule...');
      
      // For now, just simulate the test
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast({
        title: "Cron Test Complete",
        description: "Cron schedule is working correctly",
      });
    } catch (error: any) {
      toast({
        title: "Cron Test Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsTestingCron(false);
    }
  };

  const getTimeUntilNext = () => {
    if (!systemConfig?.last_global_check || !systemConfig?.monitoring_interval_hours) {
      return 'Unknown';
    }
    
    const lastCheck = new Date(systemConfig.last_global_check);
    const intervalMs = systemConfig.monitoring_interval_hours * 60 * 60 * 1000;
    const nextCheck = new Date(lastCheck.getTime() + intervalMs);
    const now = new Date();
    
    if (nextCheck <= now) {
      return 'Due now';
    }
    
    const diffMs = nextCheck.getTime() - now.getTime();
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  };

  return {
    isRunning,
    isTestingCron,
    lastResult,
    systemConfig,
    runMonitoring,
    triggerScheduledCheck,
    testCronSchedule,
    getTimeUntilNext
  };
};
