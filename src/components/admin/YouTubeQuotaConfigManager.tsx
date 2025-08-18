import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Settings, Save, RefreshCw, AlertTriangle, Shield, Zap } from 'lucide-react';

interface SystemConfig {
  key: string;
  value: any;
  description: string;
  category: string;
}

interface QuotaStatus {
  currentUsage: number;
  percentage: number;
  status: 'normal' | 'warning' | 'critical' | 'emergency';
}

export const YouTubeQuotaConfigManager: React.FC = () => {
  const [configs, setConfigs] = useState<Record<string, SystemConfig>>({});
  const [quotaStatus, setQuotaStatus] = useState<QuotaStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const defaultConfigs = {
    background_youtube_fetching_enabled: { type: 'boolean', label: 'Background YouTube Fetching', description: 'Enable automatic background video fetching' },
    max_daily_quota_percent: { type: 'number', label: 'Max Daily Quota %', description: 'Maximum daily quota percentage before protection', min: 50, max: 100 },
    rate_limit_calls_per_minute: { type: 'number', label: 'Rate Limit (calls/min)', description: 'Maximum API calls per minute', min: 1, max: 300 },
    smart_cache_enabled: { type: 'boolean', label: 'Smart Caching', description: 'Enable intelligent response caching' },
    circuit_breaker_enabled: { type: 'boolean', label: 'Circuit Breaker', description: 'Enable circuit breaker for failed endpoints' },
    quota_warning_threshold: { type: 'number', label: 'Warning Threshold %', description: 'Quota percentage to trigger warnings', min: 50, max: 95 },
    quota_critical_threshold: { type: 'number', label: 'Critical Threshold %', description: 'Quota percentage to trigger critical alerts', min: 60, max: 95 },
    quota_emergency_threshold: { type: 'number', label: 'Emergency Threshold %', description: 'Quota percentage to trigger emergency protection', min: 80, max: 100 }
  };

  useEffect(() => {
    loadConfigs();
    loadQuotaStatus();
    
    // Refresh quota status every 30 seconds
    const interval = setInterval(loadQuotaStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadConfigs = async () => {
    try {
      const { data, error } = await supabase
        .from('system_config')
        .select('*')
        .eq('category', 'youtube_api');

      if (error) throw error;

      const configMap: Record<string, SystemConfig> = {};
      data?.forEach(config => {
        configMap[config.key] = {
          key: config.key,
          value: JSON.parse(config.value),
          description: config.description,
          category: config.category
        };
      });

      setConfigs(configMap);
    } catch (error) {
      console.error('Failed to load system configs:', error);
      toast.error('Failed to load system configuration');
    } finally {
      setLoading(false);
    }
  };

  const loadQuotaStatus = async () => {
    try {
      // This would integrate with the QuotaOptimizer service
      const { QuotaOptimizer } = await import('@/services/QuotaOptimizer');
      const optimizer = QuotaOptimizer.getInstance();
      const status = await optimizer.checkQuotaThresholds();
      
      setQuotaStatus({
        currentUsage: status.currentUsage,
        percentage: status.percentage * 100,
        status: status.status
      });
    } catch (error) {
      console.error('Failed to load quota status:', error);
    }
  };

  const updateConfig = (key: string, value: any) => {
    setConfigs(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        value
      }
    }));
    setHasChanges(true);
  };

  const saveConfigs = async () => {
    setSaving(true);
    try {
      const updates = Object.values(configs).map(config => ({
        key: config.key,
        value: JSON.stringify(config.value),
        description: config.description,
        category: config.category,
        updated_at: new Date().toISOString()
      }));

      const { error } = await supabase
        .from('system_config')
        .upsert(updates);

      if (error) throw error;

      setHasChanges(false);
      toast.success('Configuration saved successfully');
      
      // Reload quota status after config changes
      await loadQuotaStatus();
    } catch (error) {
      console.error('Failed to save configs:', error);
      toast.error('Failed to save configuration');
    } finally {
      setSaving(false);
    }
  };

  const resetToDefaults = async () => {
    try {
      const defaultValues = {
        background_youtube_fetching_enabled: true,
        max_daily_quota_percent: 85,
        rate_limit_calls_per_minute: 60,
        smart_cache_enabled: true,
        circuit_breaker_enabled: true,
        quota_warning_threshold: 70,
        quota_critical_threshold: 85,
        quota_emergency_threshold: 95
      };

      const newConfigs = { ...configs };
      Object.entries(defaultValues).forEach(([key, value]) => {
        if (newConfigs[key]) {
          newConfigs[key].value = value;
        }
      });

      setConfigs(newConfigs);
      setHasChanges(true);
      toast.success('Reset to default values');
    } catch (error) {
      console.error('Failed to reset configs:', error);
      toast.error('Failed to reset configuration');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'normal': return 'bg-green-100 text-green-800 border-green-200';
      case 'warning': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'critical': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'emergency': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'normal': return <Shield className="h-4 w-4" />;
      case 'warning': return <AlertTriangle className="h-4 w-4" />;
      case 'critical': return <AlertTriangle className="h-4 w-4" />;
      case 'emergency': return <Zap className="h-4 w-4" />;
      default: return <Settings className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
        <span className="ml-2 text-gray-600">Loading configuration...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">YouTube API Quota Configuration</h2>
          <p className="text-gray-600">Manage quota thresholds and optimization settings</p>
        </div>
        <div className="flex space-x-2">
          <Button onClick={resetToDefaults} variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Reset to Defaults
          </Button>
          <Button 
            onClick={saveConfigs} 
            disabled={!hasChanges || saving}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {saving ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Changes
          </Button>
        </div>
      </div>

      {/* Current Quota Status */}
      {quotaStatus && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              {getStatusIcon(quotaStatus.status)}
              <span className="ml-2">Current Quota Status</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold">{quotaStatus.percentage.toFixed(1)}%</p>
                <p className="text-gray-600">{quotaStatus.currentUsage.toLocaleString()} quota units used today</p>
              </div>
              <Badge className={getStatusColor(quotaStatus.status)}>
                {quotaStatus.status.toUpperCase()}
              </Badge>
            </div>
            <div className="mt-4 w-full bg-gray-200 rounded-full h-3">
              <div 
                className={`h-3 rounded-full transition-all duration-300 ${
                  quotaStatus.status === 'emergency' ? 'bg-red-500' :
                  quotaStatus.status === 'critical' ? 'bg-orange-500' :
                  quotaStatus.status === 'warning' ? 'bg-yellow-500' : 'bg-green-500'
                }`}
                style={{ width: `${Math.min(quotaStatus.percentage, 100)}%` }}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Configuration Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Feature Toggles */}
        <Card>
          <CardHeader>
            <CardTitle>Feature Toggles</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {Object.entries(defaultConfigs)
              .filter(([_, config]) => config.type === 'boolean')
              .map(([key, config]) => (
                <div key={key} className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label htmlFor={key}>{config.label}</Label>
                    <p className="text-sm text-gray-600">{config.description}</p>
                  </div>
                  <Switch
                    id={key}
                    checked={configs[key]?.value || false}
                    onCheckedChange={(checked) => updateConfig(key, checked)}
                  />
                </div>
              ))}
          </CardContent>
        </Card>

        {/* Quota Thresholds */}
        <Card>
          <CardHeader>
            <CardTitle>Quota Thresholds</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {Object.entries(defaultConfigs)
              .filter(([key]) => key.includes('threshold') || key.includes('quota_percent'))
              .map(([key, config]) => (
                <div key={key} className="space-y-2">
                  <Label htmlFor={key}>{config.label}</Label>
                  <Input
                    id={key}
                    type="number"
                    min={config.min}
                    max={config.max}
                    value={configs[key]?.value || 0}
                    onChange={(e) => updateConfig(key, parseInt(e.target.value))}
                    className="w-full"
                  />
                  <p className="text-sm text-gray-600">{config.description}</p>
                </div>
              ))}
          </CardContent>
        </Card>

        {/* Rate Limiting */}
        <Card>
          <CardHeader>
            <CardTitle>Rate Limiting</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {Object.entries(defaultConfigs)
              .filter(([key]) => key.includes('rate_limit'))
              .map(([key, config]) => (
                <div key={key} className="space-y-2">
                  <Label htmlFor={key}>{config.label}</Label>
                  <Input
                    id={key}
                    type="number"
                    min={config.min}
                    max={config.max}
                    value={configs[key]?.value || 0}
                    onChange={(e) => updateConfig(key, parseInt(e.target.value))}
                    className="w-full"
                  />
                  <p className="text-sm text-gray-600">{config.description}</p>
                </div>
              ))}
          </CardContent>
        </Card>

        {/* System Status */}
        <Card>
          <CardHeader>
            <CardTitle>System Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Background Fetching</span>
              <Badge variant={configs.background_youtube_fetching_enabled?.value ? "default" : "secondary"}>
                {configs.background_youtube_fetching_enabled?.value ? "Enabled" : "Disabled"}
              </Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Smart Caching</span>
              <Badge variant={configs.smart_cache_enabled?.value ? "default" : "secondary"}>
                {configs.smart_cache_enabled?.value ? "Active" : "Inactive"}
              </Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Circuit Breaker</span>
              <Badge variant={configs.circuit_breaker_enabled?.value ? "default" : "secondary"}>
                {configs.circuit_breaker_enabled?.value ? "Armed" : "Disabled"}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Warnings */}
      {hasChanges && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            You have unsaved changes. Click "Save Changes" to apply your configuration.
          </AlertDescription>
        </Alert>
      )}

      {quotaStatus?.status === 'emergency' && (
        <Alert className="border-red-200 bg-red-50">
          <Zap className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <strong>Emergency Mode Active:</strong> Quota usage is critically high. 
            Background fetching may be automatically disabled to prevent quota exhaustion.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};