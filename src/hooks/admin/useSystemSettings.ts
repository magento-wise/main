
import { useState, useEffect } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

export const useSystemSettings = () => {
  const [isMonitoringEnabled, setIsMonitoringEnabled] = useState(true);
  const [monitoringInterval, setMonitoringInterval] = useState(6);
  
  // YouTube batch processing delay settings
  const [baseVideoDelayMs, setBaseVideoDelayMs] = useState(1500);
  const [extraDelayPer5VideosMs, setExtraDelayPer5VideosMs] = useState(500);
  const [baseBatchDelayMs, setBaseBatchDelayMs] = useState(3000);
  const [progressiveBatchDelayMs, setProgressiveBatchDelayMs] = useState(1000);
  const [loadBasedDelayCapMs, setLoadBasedDelayCapMs] = useState(2000);
  const [enableManualDelayOverride, setEnableManualDelayOverride] = useState(false);

  useEffect(() => {
    loadSystemSettings();
  }, []);

  const loadSystemSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('system_config')
        .select(`
          monitoring_interval_hours, 
          enable_auto_monitoring,
          base_video_delay_ms,
          extra_delay_per_5_videos_ms,
          base_batch_delay_ms,
          progressive_batch_delay_ms,
          load_based_delay_cap_ms,
          enable_manual_delay_override
        `)
        .limit(1)
        .single();

      if (error) throw error;
      if (data) {
        setMonitoringInterval(data.monitoring_interval_hours || 6);
        setIsMonitoringEnabled(data.enable_auto_monitoring || true);
        setBaseVideoDelayMs(data.base_video_delay_ms || 1500);
        setExtraDelayPer5VideosMs(data.extra_delay_per_5_videos_ms || 500);
        setBaseBatchDelayMs(data.base_batch_delay_ms || 3000);
        setProgressiveBatchDelayMs(data.progressive_batch_delay_ms || 1000);
        setLoadBasedDelayCapMs(data.load_based_delay_cap_ms || 2000);
        setEnableManualDelayOverride(data.enable_manual_delay_override || false);
      }
    } catch (error) {
      console.error('Error loading system settings:', error);
      toast({
        title: "Error",
        description: "Failed to load system settings",
        variant: "destructive"
      });
    }
  };

  const updateSystemSettings = async () => {
    try {
      const { error } = await supabase
        .from('system_config')
        .update({
          monitoring_interval_hours: monitoringInterval,
          enable_auto_monitoring: isMonitoringEnabled,
          base_video_delay_ms: baseVideoDelayMs,
          extra_delay_per_5_videos_ms: extraDelayPer5VideosMs,
          base_batch_delay_ms: baseBatchDelayMs,
          progressive_batch_delay_ms: progressiveBatchDelayMs,
          load_based_delay_cap_ms: loadBasedDelayCapMs,
          enable_manual_delay_override: enableManualDelayOverride
        })
        .eq('id', (await supabase.from('system_config').select('id').limit(1).single()).data?.id);

      if (error) throw error;
      toast({
        title: "Success",
        description: "System settings updated successfully",
      });
    } catch (error) {
      console.error('Error updating system settings:', error);
      toast({
        title: "Error",
        description: "Failed to update system settings",
        variant: "destructive"
      });
    }
  };

  return {
    isMonitoringEnabled,
    setIsMonitoringEnabled,
    monitoringInterval,
    setMonitoringInterval,
    baseVideoDelayMs,
    setBaseVideoDelayMs,
    extraDelayPer5VideosMs,
    setExtraDelayPer5VideosMs,
    baseBatchDelayMs,
    setBaseBatchDelayMs,
    progressiveBatchDelayMs,
    setProgressiveBatchDelayMs,
    loadBasedDelayCapMs,
    setLoadBasedDelayCapMs,
    enableManualDelayOverride,
    setEnableManualDelayOverride,
    updateSystemSettings
  };
};
