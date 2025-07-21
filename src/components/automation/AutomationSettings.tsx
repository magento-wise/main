import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { 
  Settings, 
  Save, 
  RefreshCw,
  Bell,
  Clock,
  Shield,
  Zap,
  AlertTriangle
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface AutomationConfig {
  automation_status: 'active' | 'inactive' | 'setup';
  max_concurrent_jobs: number;
  job_timeout_minutes: number;
  retry_failed_jobs: boolean;
  max_retries: number;
  notification_preferences: {
    job_completion: boolean;
    job_failures: boolean;
    daily_summary: boolean;
    email_notifications: boolean;
  };
  rate_limiting: {
    jobs_per_hour: number;
    jobs_per_day: number;
  };
  error_handling: {
    auto_pause_on_repeated_failures: boolean;
    failure_threshold: number;
    cooldown_minutes: number;
  };
}

const AutomationSettings = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<AutomationConfig>({
    automation_status: 'setup',
    max_concurrent_jobs: 3,
    job_timeout_minutes: 30,
    retry_failed_jobs: true,
    max_retries: 3,
    notification_preferences: {
      job_completion: true,
      job_failures: true,
      daily_summary: false,
      email_notifications: false
    },
    rate_limiting: {
      jobs_per_hour: 10,
      jobs_per_day: 50
    },
    error_handling: {
      auto_pause_on_repeated_failures: true,
      failure_threshold: 5,
      cooldown_minutes: 60
    }
  });

  useEffect(() => {
    if (user) {
      loadAutomationSettings();
    }
  }, [user]);

  const loadAutomationSettings = async () => {
    try {
      setLoading(true);

      // Load customer settings
      const { data: customer, error } = await supabase
        .from('customers')
        .select('automation_status, strategy_settings')
        .eq('user_id', user?.id)
        .single();

      if (error) throw error;

      if (customer) {
        const strategySettings = customer.strategy_settings as any || {};
        const automationConfig = strategySettings.automation_config || {};

        setConfig({
          automation_status: (customer.automation_status as 'active' | 'inactive' | 'setup') || 'setup',
          max_concurrent_jobs: automationConfig.max_concurrent_jobs || 3,
          job_timeout_minutes: automationConfig.job_timeout_minutes || 30,
          retry_failed_jobs: automationConfig.retry_failed_jobs ?? true,
          max_retries: automationConfig.max_retries || 3,
          notification_preferences: {
            job_completion: automationConfig.notification_preferences?.job_completion ?? true,
            job_failures: automationConfig.notification_preferences?.job_failures ?? true,
            daily_summary: automationConfig.notification_preferences?.daily_summary ?? false,
            email_notifications: automationConfig.notification_preferences?.email_notifications ?? false
          },
          rate_limiting: {
            jobs_per_hour: automationConfig.rate_limiting?.jobs_per_hour || 10,
            jobs_per_day: automationConfig.rate_limiting?.jobs_per_day || 50
          },
          error_handling: {
            auto_pause_on_repeated_failures: automationConfig.error_handling?.auto_pause_on_repeated_failures ?? true,
            failure_threshold: automationConfig.error_handling?.failure_threshold || 5,
            cooldown_minutes: automationConfig.error_handling?.cooldown_minutes || 60
          }
        });
      }

    } catch (error) {
      console.error('Error loading automation settings:', error);
      toast({
        title: "Error",
        description: "Failed to load automation settings",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    try {
      setSaving(true);

      // Get current strategy settings
      const { data: customer, error: fetchError } = await supabase
        .from('customers')
        .select('strategy_settings')
        .eq('user_id', user?.id)
        .single();

      if (fetchError) throw fetchError;

      const currentSettings = customer?.strategy_settings as any || {};
      
      // Update with automation config
      const updatedSettings = {
        ...currentSettings,
        automation_config: {
          max_concurrent_jobs: config.max_concurrent_jobs,
          job_timeout_minutes: config.job_timeout_minutes,
          retry_failed_jobs: config.retry_failed_jobs,
          max_retries: config.max_retries,
          notification_preferences: config.notification_preferences,
          rate_limiting: config.rate_limiting,
          error_handling: config.error_handling
        }
      };

      const { error } = await supabase
        .from('customers')
        .update({
          automation_status: config.automation_status,
          strategy_settings: updatedSettings
        })
        .eq('user_id', user?.id);

      if (error) throw error;

      toast({
        title: "Settings Saved",
        description: "Automation settings have been updated successfully",
      });

    } catch (error) {
      console.error('Error saving automation settings:', error);
      toast({
        title: "Save Failed",
        description: "Failed to save automation settings",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const updateConfig = (key: string, value: any) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  const updateNestedConfig = (section: string, key: string, value: any) => {
    setConfig(prev => ({
      ...prev,
      [section]: {
        ...(prev[section as keyof AutomationConfig] as any),
        [key]: value
      }
    }));
  };

  if (loading) {
    return (
      <Card className="bg-gray-800/50 border-gray-700">
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <RefreshCw className="w-6 h-6 animate-spin mr-2 text-white" />
            <span className="text-white">Loading automation settings...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="bg-gray-800/50 border-gray-700">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-white">Automation Settings</CardTitle>
              <CardDescription className="text-gray-400">
                Configure automation behavior, notifications, and error handling
              </CardDescription>
            </div>
            <Button onClick={saveSettings} disabled={saving} className="bg-blue-600 hover:bg-blue-700">
              {saving ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save Settings
                </>
              )}
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* General Settings */}
      <Card className="bg-gray-800/50 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Settings className="w-5 h-5" />
            General Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-white">Automation Status</Label>
              <Select value={config.automation_status} onValueChange={(value: any) => updateConfig('automation_status', value)}>
                <SelectTrigger className="bg-gray-700 border-gray-600 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-gray-700 border-gray-600">
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Paused</SelectItem>
                  <SelectItem value="setup">Setup Mode</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-white">Max Concurrent Jobs</Label>
              <Input
                type="number"
                value={config.max_concurrent_jobs}
                onChange={(e) => updateConfig('max_concurrent_jobs', parseInt(e.target.value))}
                className="bg-gray-700 border-gray-600 text-white"
                min={1}
                max={10}
              />
            </div>

            <div>
              <Label className="text-white">Job Timeout (minutes)</Label>
              <Input
                type="number"
                value={config.job_timeout_minutes}
                onChange={(e) => updateConfig('job_timeout_minutes', parseInt(e.target.value))}
                className="bg-gray-700 border-gray-600 text-white"
                min={5}
                max={120}
              />
            </div>

            <div>
              <Label className="text-white">Max Retries</Label>
              <Input
                type="number"
                value={config.max_retries}
                onChange={(e) => updateConfig('max_retries', parseInt(e.target.value))}
                className="bg-gray-700 border-gray-600 text-white"
                min={0}
                max={10}
              />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              checked={config.retry_failed_jobs}
              onCheckedChange={(checked) => updateConfig('retry_failed_jobs', checked)}
            />
            <Label className="text-white">Automatically retry failed jobs</Label>
          </div>
        </CardContent>
      </Card>

      {/* Notification Settings */}
      <Card className="bg-gray-800/50 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Notifications
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Switch
                checked={config.notification_preferences.job_completion}
                onCheckedChange={(checked) => updateNestedConfig('notification_preferences', 'job_completion', checked)}
              />
              <Label className="text-white">Notify on job completion</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                checked={config.notification_preferences.job_failures}
                onCheckedChange={(checked) => updateNestedConfig('notification_preferences', 'job_failures', checked)}
              />
              <Label className="text-white">Notify on job failures</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                checked={config.notification_preferences.daily_summary}
                onCheckedChange={(checked) => updateNestedConfig('notification_preferences', 'daily_summary', checked)}
              />
              <Label className="text-white">Daily automation summary</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                checked={config.notification_preferences.email_notifications}
                onCheckedChange={(checked) => updateNestedConfig('notification_preferences', 'email_notifications', checked)}
              />
              <Label className="text-white">Enable email notifications</Label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Rate Limiting */}
      <Card className="bg-gray-800/50 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Rate Limiting
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-white">Jobs per Hour</Label>
              <Input
                type="number"
                value={config.rate_limiting.jobs_per_hour}
                onChange={(e) => updateNestedConfig('rate_limiting', 'jobs_per_hour', parseInt(e.target.value))}
                className="bg-gray-700 border-gray-600 text-white"
                min={1}
                max={100}
              />
            </div>

            <div>
              <Label className="text-white">Jobs per Day</Label>
              <Input
                type="number"
                value={config.rate_limiting.jobs_per_day}
                onChange={(e) => updateNestedConfig('rate_limiting', 'jobs_per_day', parseInt(e.target.value))}
                className="bg-gray-700 border-gray-600 text-white"
                min={1}
                max={1000}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Error Handling */}
      <Card className="bg-gray-800/50 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            Error Handling
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-2 mb-4">
            <Switch
              checked={config.error_handling.auto_pause_on_repeated_failures}
              onCheckedChange={(checked) => updateNestedConfig('error_handling', 'auto_pause_on_repeated_failures', checked)}
            />
            <Label className="text-white">Auto-pause on repeated failures</Label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-white">Failure Threshold</Label>
              <Input
                type="number"
                value={config.error_handling.failure_threshold}
                onChange={(e) => updateNestedConfig('error_handling', 'failure_threshold', parseInt(e.target.value))}
                className="bg-gray-700 border-gray-600 text-white"
                min={1}
                max={20}
              />
              <p className="text-xs text-gray-400 mt-1">
                Number of failures before auto-pausing
              </p>
            </div>

            <div>
              <Label className="text-white">Cooldown Period (minutes)</Label>
              <Input
                type="number"
                value={config.error_handling.cooldown_minutes}
                onChange={(e) => updateNestedConfig('error_handling', 'cooldown_minutes', parseInt(e.target.value))}
                className="bg-gray-700 border-gray-600 text-white"
                min={5}
                max={1440}
              />
              <p className="text-xs text-gray-400 mt-1">
                Wait time before resuming after auto-pause
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AutomationSettings;