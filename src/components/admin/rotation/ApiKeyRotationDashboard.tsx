import { useState } from 'react';
import { useApiKeyRotation } from '@/hooks/useApiKeyRotation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RefreshCw, Play, Square, Zap, Settings, Activity, Clock, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

export function ApiKeyRotationDashboard() {
  const { stats, config, loading, startBackgroundRotation, stopBackgroundRotation, forceRotation, updateConfiguration, refreshStats, checkAndRotate } = useApiKeyRotation();
  const [showSettings, setShowSettings] = useState(false);
  const [tempConfig, setTempConfig] = useState(config);

  const handleConfigSave = async () => {
    if (!tempConfig) return;
    
    try {
      await updateConfiguration(tempConfig);
      setShowSettings(false);
      toast.success('Configuration updated successfully');
    } catch (error) {
      toast.error('Failed to update configuration');
    }
  };

  const getHealthBadgeVariant = (score: number) => {
    if (score >= 80) return 'default'; // Green
    if (score >= 60) return 'secondary'; // Yellow
    return 'destructive'; // Red
  };

  const getHealthBadgeText = (score: number) => {
    if (score >= 80) return 'Healthy';
    if (score >= 60) return 'Warning';
    return 'Critical';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">API Key Rotation Dashboard</h2>
          <p className="text-gray-400">Monitor and control automated API key rotation</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={refreshStats}
            disabled={loading}
            className="text-gray-300 border-gray-600 hover:bg-gray-700"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowSettings(!showSettings)}
            className="text-gray-300 border-gray-600 hover:bg-gray-700"
          >
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </Button>
        </div>
      </div>

      {/* Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gray-800 border-gray-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-300 flex items-center">
              <Activity className="h-4 w-4 mr-2" />
              Active Keys
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{stats?.activeKeys || 0}</div>
            <p className="text-xs text-gray-400">
              Total: {(stats?.activeKeys || 0) + (stats?.disabledKeys || 0)}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gray-800 border-gray-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-300 flex items-center">
              <Zap className="h-4 w-4 mr-2" />
              Quota Usage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {stats ? Math.round((stats.totalQuotaUsed / stats.totalQuotaLimit) * 100) : 0}%
            </div>
            <Progress 
              value={stats ? (stats.totalQuotaUsed / stats.totalQuotaLimit) * 100 : 0} 
              className="mt-2 h-2"
            />
          </CardContent>
        </Card>

        <Card className="bg-gray-800 border-gray-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-300 flex items-center">
              <Clock className="h-4 w-4 mr-2" />
              Rotations Today
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{stats?.rotationsToday || 0}</div>
            <p className="text-xs text-gray-400">
              Last: {stats?.lastRotationTime ? new Date(stats.lastRotationTime).toLocaleTimeString() : 'None'}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gray-800 border-gray-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-300 flex items-center">
              <AlertTriangle className="h-4 w-4 mr-2" />
              Health Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <div className="text-2xl font-bold text-white">{stats?.healthScore || 0}%</div>
              <Badge variant={getHealthBadgeVariant(stats?.healthScore || 0)}>
                {getHealthBadgeText(stats?.healthScore || 0)}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Control Panel */}
      <Card className="bg-gray-800 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">Rotation Control</CardTitle>
          <CardDescription className="text-gray-400">
            Manage automatic rotation and perform manual operations
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white font-medium">Background Rotation</p>
              <p className="text-sm text-gray-400">
                Automatically rotates keys every {config?.rotationIntervalMinutes || 30} minutes
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => startBackgroundRotation()}
                disabled={loading}
                className="text-green-400 border-green-600 hover:bg-green-500/10"
              >
                <Play className="h-4 w-4 mr-2" />
                Start
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={stopBackgroundRotation}
                disabled={loading}
                className="text-red-400 border-red-600 hover:bg-red-500/10"
              >
                <Square className="h-4 w-4 mr-2" />
                Stop
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-gray-700">
            <div>
              <p className="text-white font-medium">Manual Operations</p>
              <p className="text-sm text-gray-400">
                Force rotation or check rotation triggers manually
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => checkAndRotate()}
                disabled={loading}
                className="text-blue-400 border-blue-600 hover:bg-blue-500/10"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Check & Rotate
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => forceRotation()}
                disabled={loading}
                className="text-orange-400 border-orange-600 hover:bg-orange-500/10"
              >
                <Zap className="h-4 w-4 mr-2" />
                Force Rotate
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Configuration Panel */}
      {showSettings && (
        <Card className="bg-gray-800 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">Rotation Configuration</CardTitle>
            <CardDescription className="text-gray-400">
              Adjust rotation triggers and behavior
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="rotationInterval" className="text-white">
                  Rotation Interval (minutes)
                </Label>
                <Input
                  id="rotationInterval"
                  type="number"
                  value={tempConfig?.rotationIntervalMinutes || 30}
                  onChange={(e) => setTempConfig(prev => prev ? {...prev, rotationIntervalMinutes: parseInt(e.target.value)} : null)}
                  className="bg-gray-700 border-gray-600 text-white"
                />
              </div>

              <div>
                <Label htmlFor="requestsPerRotation" className="text-white">
                  Requests per Rotation
                </Label>
                <Input
                  id="requestsPerRotation"
                  type="number"
                  value={tempConfig?.requestsPerRotation || 500}
                  onChange={(e) => setTempConfig(prev => prev ? {...prev, requestsPerRotation: parseInt(e.target.value)} : null)}
                  className="bg-gray-700 border-gray-600 text-white"
                />
              </div>

              <div>
                <Label htmlFor="quotaThreshold" className="text-white">
                  Quota Threshold (%)
                </Label>
                <Input
                  id="quotaThreshold"
                  type="number"
                  value={tempConfig?.quotaThresholdPercent || 70}
                  onChange={(e) => setTempConfig(prev => prev ? {...prev, quotaThresholdPercent: parseInt(e.target.value)} : null)}
                  className="bg-gray-700 border-gray-600 text-white"
                />
              </div>

              <div>
                <Label htmlFor="rotationStrategy" className="text-white">
                  Rotation Strategy
                </Label>
                <Select
                  value={tempConfig?.rotationStrategy || 'round_robin'}
                  onValueChange={(value: 'round_robin' | 'least_used' | 'random') => 
                    setTempConfig(prev => prev ? {...prev, rotationStrategy: value} : null)
                  }
                >
                  <SelectTrigger className="bg-gray-700 border-gray-600 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-700 border-gray-600">
                    <SelectItem value="round_robin">Round Robin</SelectItem>
                    <SelectItem value="least_used">Least Used</SelectItem>
                    <SelectItem value="random">Random</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="enableAutoRotation"
                checked={tempConfig?.enableAutoRotation || false}
                onCheckedChange={(checked) => setTempConfig(prev => prev ? {...prev, enableAutoRotation: checked} : null)}
              />
              <Label htmlFor="enableAutoRotation" className="text-white">
                Enable Automatic Rotation
              </Label>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-gray-700">
              <Button
                variant="outline"
                onClick={() => setShowSettings(false)}
                className="text-gray-300 border-gray-600 hover:bg-gray-700"
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfigSave}
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Save Configuration
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Current Status */}
      {stats && (
        <Card className="bg-gray-800 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">Current Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-gray-400">Current Active Key</p>
                <p className="text-white font-mono">
                  {stats.currentActiveKey ? stats.currentActiveKey.substring(0, 8) + '...' : 'None'}
                </p>
              </div>
              <div>
                <p className="text-gray-400">Total Requests</p>
                <p className="text-white font-bold">{stats.totalRequests.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-gray-400">Disabled Keys</p>
                <p className="text-white">{stats.disabledKeys}</p>
              </div>
              <div>
                <p className="text-gray-400">Error Keys</p>
                <p className="text-white">{stats.errorKeys}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}