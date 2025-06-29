
import { useState, useEffect } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

export const useSystemSettings = () => {
  const [isMonitoringEnabled, setIsMonitoringEnabled] = useState(true);
  const [monitoringInterval, setMonitoringInterval] = useState(6);

  useEffect(() => {
    loadSystemSettings();
  }, []);

  const loadSystemSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('system_config')
        .select('monitoring_interval_hours, enable_auto_monitoring')
        .limit(1)
        .single();

      if (error) throw error;
      if (data) {
        setMonitoringInterval(data.monitoring_interval_hours || 6);
        setIsMonitoringEnabled(data.enable_auto_monitoring || true);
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
          enable_auto_monitoring: isMonitoringEnabled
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
    updateSystemSettings
  };
};
