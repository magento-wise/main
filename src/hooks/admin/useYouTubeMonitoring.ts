
import { useState, useEffect } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

export const useYouTubeMonitoring = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [isTestingCron, setIsTestingCron] = useState(false);
  const [lastResult, setLastResult] = useState<any>(null);
  const [systemConfig, setSystemConfig] = useState<any>(null);
  const [nextCheckTime, setNextCheckTime] = useState<string | null>(null);

  useEffect(() => {
    loadSystemConfig();
    const interval = setInterval(loadSystemConfig, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadSystemConfig = async () => {
    try {
      const { data, error } = await supabase
        .from('system_config')
        .select('*')
        .single();

      if (error) throw error;
      
      setSystemConfig(data);
      
      if (data?.last_global_check && data?.monitoring_interval_hours) {
        const lastCheck = new Date(data.last_global_check);
        const intervalMs = data.monitoring_interval_hours * 60 * 60 * 1000;
        const nextCheck = new Date(lastCheck.getTime() + intervalMs);
        setNextCheckTime(nextCheck.toISOString());
      }
    } catch (error) {
      console.error('Error loading system config:', error);
    }
  };

  const runMonitoring = async () => {
    if (isRunning) return;
    
    setIsRunning(true);
    try {
      console.log('🎬 Starting manual YouTube monitoring...');
      
      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: { manual: true }
      });

      if (error) {
        throw error;
      }

      setLastResult(data);
      await loadSystemConfig();
      
      toast({
        title: "Monitoring Complete",
        description: `Successfully created ${data.articlesCreated || 0} new articles`,
      });

    } catch (error: any) {
      console.error('Monitoring failed:', error);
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
      const { data, error } = await supabase.functions.invoke('schedule-youtube-monitor');
      
      if (error) throw error;
      
      toast({
        title: "Scheduled Check Triggered",
        description: data.message || "Scheduled monitoring check completed",
      });
      
      await loadSystemConfig();
    } catch (error: any) {
      console.error('Scheduled check failed:', error);
      toast({
        title: "Scheduled Check Failed",
        description: error.message || "Failed to trigger scheduled check",
        variant: "destructive"
      });
    }
  };

  const testCronSchedule = async () => {
    if (isTestingCron) return;
    
    setIsTestingCron(true);
    try {
      console.log('🧪 Testing cron schedule trigger...');
      
      const { data, error } = await supabase.functions.invoke('schedule-youtube-monitor', {
        body: { 
          test: true, 
          trigger: 'manual-test',
          timestamp: new Date().toISOString()
        }
      });

      if (error) {
        throw error;
      }

      console.log('Cron test response:', data);
      setLastResult(data);
      await loadSystemConfig();
      
      toast({
        title: "Cron Test Complete",
        description: data.message || "Cron schedule test completed successfully",
      });

    } catch (error: any) {
      console.error('Cron test failed:', error);
      toast({
        title: "Cron Test Failed",
        description: error.message || "Failed to test cron schedule",
        variant: "destructive"
      });
    } finally {
      setIsTestingCron(false);
    }
  };

  const getTimeUntilNext = () => {
    if (!nextCheckTime) return null;
    
    const now = new Date();
    const next = new Date(nextCheckTime);
    const diffMs = next.getTime() - now.getTime();
    
    if (diffMs <= 0) return "Checking now...";
    
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  return {
    isRunning,
    isTestingCron,
    lastResult,
    systemConfig,
    nextCheckTime,
    runMonitoring,
    triggerScheduledCheck,
    testCronSchedule,
    getTimeUntilNext
  };
};
