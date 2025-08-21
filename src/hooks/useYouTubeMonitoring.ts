import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const useYouTubeMonitoring = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [isTestingCron, setIsTestingCron] = useState(false);
  const [lastResult, setLastResult] = useState<any>(null);
  const [systemConfig, setSystemConfig] = useState<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadSystemConfig();
  }, []);

  const loadSystemConfig = async () => {
    try {
      const { data, error } = await supabase
        .from('system_config')
        .select('*')
        .single();

      if (error) {
        console.error('Error loading system config:', error);
        return;
      }

      setSystemConfig(data);
    } catch (error) {
      console.error('Error loading system config:', error);
    }
  };

  const runMonitoring = async () => {
    setIsRunning(true);
    try {
      console.log('🚀 Starting manual YouTube monitoring...');
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: {
          userId: user.id,
          userEmail: user.email,
          manual: true,
          // Use preview mode to process all channels for the user
          previewMode: true,
          // Ensure we don't miss videos due to stale timestamps
          forceLatest: true
        }
      });

      if (error) {
        throw error;
      }

      setLastResult(data);
      toast({
        title: "ניטור YouTube הושלם",
        description: `נוצרו ${data.previewsCreated || 0} הצעות מאמרים חדשות`,
      });

      console.log('✅ YouTube monitoring completed:', data);
    } catch (error: any) {
      console.error('❌ YouTube monitoring failed:', error);
      toast({
        title: "שגיאה בניטור YouTube",
        description: error.message || 'אירעה שגיאה לא צפויה',
        variant: "destructive"
      });
    } finally {
      setIsRunning(false);
    }
  };

  const triggerScheduledCheck = async () => {
    try {
      console.log('🕐 Triggering scheduled YouTube check...');
      
      const { data, error } = await supabase.functions.invoke('schedule-youtube-monitor', {
        body: { manual: true }
      });

      if (error) {
        throw error;
      }

      toast({
        title: "בדיקה מתוזמנת הופעלה",
        description: data.message || 'הבדיקה המתוזמנת הופעלה בהצלחה',
      });

      await loadSystemConfig();
      
      console.log('✅ Scheduled check completed:', data);
    } catch (error: any) {
      console.error('❌ Scheduled check failed:', error);
      toast({
        title: "שגיאה בבדיקה מתוזמנת",
        description: error.message || 'אירעה שגיאה לא צפויה',
        variant: "destructive"
      });
    }
  };

  const testCronSchedule = async () => {
    setIsTestingCron(true);
    try {
      console.log('🧪 Testing cron schedule...');
      
      const { data, error } = await supabase.functions.invoke('schedule-youtube-monitor', {
        body: { 
          test: true,
          manual: true 
        }
      });

      if (error) {
        throw error;
      }

      toast({
        title: "בדיקת Cron הושלמה",
        description: data.message || 'בדיקת התזמון הושלמה בהצלחה',
      });

      console.log('✅ Cron test completed:', data);
    } catch (error: any) {
      console.error('❌ Cron test failed:', error);
      toast({
        title: "שגיאה בבדיקת Cron",
        description: error.message || 'אירעה שגיאה לא צפויה',
        variant: "destructive"
      });
    } finally {
      setIsTestingCron(false);
    }
  };

  const getTimeUntilNext = (): string | null => {
    if (!systemConfig?.last_global_check || !systemConfig?.monitoring_interval_hours) {
      return null;
    }

    const lastCheck = new Date(systemConfig.last_global_check);
    const intervalHours = systemConfig.monitoring_interval_hours;
    const nextCheck = new Date(lastCheck.getTime() + (intervalHours * 60 * 60 * 1000));
    const now = new Date();

    if (now >= nextCheck) {
      return 'עכשיו';
    }

    const diffMs = nextCheck.getTime() - now.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    if (diffHours > 0) {
      return `בעוד ${diffHours} שעות ו-${diffMinutes} דקות`;
    } else {
      return `בעוד ${diffMinutes} דקות`;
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
    getTimeUntilNext,
    loadSystemConfig
  };
}; 