import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Shield, 
  ShieldAlert, 
  ShieldCheck, 
  Settings, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Unlock
} from 'lucide-react';
import { QuotaProtectionService, QuotaProtectionConfig, ProtectionAction } from '@/services/QuotaProtectionService';
import { toast } from 'sonner';

export const QuotaProtectionManager = () => {
  const [protectionService] = useState(() => QuotaProtectionService.getInstance());
  const [config, setConfig] = useState<QuotaProtectionConfig | null>(null);
  const [quotaStatus, setQuotaStatus] = useState<any>(null);
  const [protectionHistory, setProtectionHistory] = useState<ProtectionAction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setSaving] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [showOverrideDialog, setShowOverrideDialog] = useState(false);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const [configData, statusData, historyData] = await Promise.all([
        protectionService.getConfiguration(),
        protectionService.checkQuotaStatus(),
        protectionService.getProtectionHistory(20)
      ]);

      setConfig(configData);
      setQuotaStatus(statusData);
      setProtectionHistory(historyData);
    } catch (error) {
      console.error('Failed to load quota protection data:', error);
      toast.error('Failed to load quota protection data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfigUpdate = async (updates: Partial<QuotaProtectionConfig>) => {
    if (!config) return;

    setSaving(true);
    try {
      await protectionService.updateConfiguration(updates);
      setConfig({ ...config, ...updates });
      toast.success('Configuration updated successfully');
      await loadData(); // Refresh data
    } catch (error) {
      console.error('Failed to update configuration:', error);
      toast.error('Failed to update configuration');
    } finally {
      setSaving(false);
    }
  };

  const handleManualOverride = async () => {
    if (!overrideReason.trim()) {
      toast.error('Please provide a reason for the manual override');
      return;
    }

    try {
      await protectionService.manualOverride('current-user', overrideReason);
      toast.success('Manual override activated');
      setOverrideReason('');
      setShowOverrideDialog(false);
      await loadData();
    } catch (error) {
      console.error('Failed to activate manual override:', error);
      toast.error('Failed to activate manual override');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <ShieldCheck className="h-5 w-5 text-green-600" />;
      case 'warning':
        return <ShieldAlert className="h-5 w-5 text-yellow-600" />;
      case 'critical':
      case 'emergency':
        return <Shield className="h-5 w-5 text-red-600" />;
      default:
        return <Shield className="h-5 w-5 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'warning':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'critical':
      case 'emergency':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
      case 'disable_background':
      case 'rate_limit':
        return <XCircle className="h-4 w-4 text-red-600" />;
      case 'emergency_stop':
        return <Shield className="h-4 w-4 text-red-600" />;
      case 'manual_override':
        return <Unlock className="h-4 w-4 text-blue-600" />;
      default:
        return <CheckCircle className="h-4 w-4 text-gray-600" />;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!config || !quotaStatus) {
    return (
      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          Failed to load quota protection data. Please refresh the page.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Current Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {getStatusIcon(quotaStatus.status)}
            Quota Protection Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Badge className={getStatusColor(quotaStatus.status)}>
                  {quotaStatus.status.toUpperCase()}
                </Badge>
                <p className="text-sm text-gray-600 mt-1">
                  {quotaStatus.currentUsage.toLocaleString()} / {config.dailyQuotaLimit.toLocaleString()} quota used today
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold">{quotaStatus.percentage.toFixed(1)}%</div>
                <div className="text-sm text-gray-500">of daily limit</div>
              </div>
            </div>
            
            <Progress value={quotaStatus.percentage} className="h-2" />
            
            {quotaStatus.actionsRequired.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-lg">
                <h4 className="font-medium text-yellow-800 mb-2">Actions Required:</h4>
                <ul className="text-sm text-yellow-700 space-y-1">
                  {quotaStatus.actionsRequired.map((action, index) => (
                    <li key={index}>• {action}</li>
                  ))}
                </ul>
              </div>
            )}

            {quotaStatus.protectionActive && (
              <div className="flex items-center justify-between bg-red-50 border border-red-200 p-3 rounded-lg">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-red-600" />
                  <span className="font-medium text-red-800">Protection Active</span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowOverrideDialog(true)}
                  className="text-red-700 border-red-300 hover:bg-red-100"
                >
                  <Unlock className="h-4 w-4 mr-1" />
                  Manual Override
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Protection Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="dailyLimit">Daily Quota Limit</Label>
                <Input
                  id="dailyLimit"
                  type="number"
                  value={config.dailyQuotaLimit}
                  onChange={(e) => handleConfigUpdate({ dailyQuotaLimit: parseInt(e.target.value) })}
                  disabled={isSaving}
                />
              </div>

              <div>
                <Label htmlFor="warningThreshold">Warning Threshold (%)</Label>
                <Input
                  id="warningThreshold"
                  type="number"
                  min="0"
                  max="100"
                  value={config.warningThreshold}
                  onChange={(e) => handleConfigUpdate({ warningThreshold: parseInt(e.target.value) })}
                  disabled={isSaving}
                />
              </div>

              <div>
                <Label htmlFor="criticalThreshold">Critical Threshold (%)</Label>
                <Input
                  id="criticalThreshold"
                  type="number"
                  min="0"
                  max="100"
                  value={config.criticalThreshold}
                  onChange={(e) => handleConfigUpdate({ criticalThreshold: parseInt(e.target.value) })}
                  disabled={isSaving}
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="emergencyThreshold">Emergency Threshold (%)</Label>
                <Input
                  id="emergencyThreshold"
                  type="number"
                  min="0"
                  max="100"
                  value={config.emergencyThreshold}
                  onChange={(e) => handleConfigUpdate({ emergencyThreshold: parseInt(e.target.value) })}
                  disabled={isSaving}
                />
              </div>

              <div>
                <Label htmlFor="rateLimit">Rate Limit (calls/minute)</Label>
                <Input
                  id="rateLimit"
                  type="number"
                  min="1"
                  value={config.rateLimitCallsPerMinute}
                  onChange={(e) => handleConfigUpdate({ rateLimitCallsPerMinute: parseInt(e.target.value) })}
                  disabled={isSaving}
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label htmlFor="autoProtection">Automatic Protection</Label>
                  <Switch
                    id="autoProtection"
                    checked={config.enableAutomaticProtection}
                    onCheckedChange={(checked) => handleConfigUpdate({ enableAutomaticProtection: checked })}
                    disabled={isSaving}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="backgroundFetching">Background Fetching</Label>
                  <Switch
                    id="backgroundFetching"
                    checked={config.enableBackgroundFetching}
                    onCheckedChange={(checked) => handleConfigUpdate({ enableBackgroundFetching: checked })}
                    disabled={isSaving}
                  />
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Protection History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Protection History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {protectionHistory.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No protection actions recorded</p>
            ) : (
              protectionHistory.map((action) => (
                <div key={action.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                  {getActionIcon(action.action)}
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-medium capitalize">
                        {action.action.replace('_', ' ')}
                      </span>
                      <span className="text-sm text-gray-500">
                        {action.timestamp.toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mt-1">{action.reason}</p>
                    <div className="text-xs text-gray-500 mt-1">
                      Quota: {action.quotaUsed.toLocaleString()} / {action.quotaLimit.toLocaleString()} 
                      ({action.percentage.toFixed(1)}%)
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Manual Override Dialog */}
      {showOverrideDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Manual Override</h3>
            <p className="text-sm text-gray-600 mb-4">
              This will disable quota protection and re-enable all API calls. Please provide a reason:
            </p>
            <Input
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              placeholder="Reason for manual override..."
              className="mb-4"
            />
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setShowOverrideDialog(false);
                  setOverrideReason('');
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleManualOverride}
                disabled={!overrideReason.trim()}
                className="bg-red-600 hover:bg-red-700"
              >
                Activate Override
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};