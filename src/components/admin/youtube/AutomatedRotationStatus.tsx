import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Clock,
  TrendingUp,
  Activity
} from 'lucide-react';
import { AutomatedKeyRotationService } from '@/services/AutomatedKeyRotationService';
import { toast } from '@/hooks/use-toast';

interface RotationStatus {
  activeKeys: number;
  disabledKeys: number;
  quotaExceededKeys: number;
  errorKeys: number;
  totalQuotaUsed: number;
  totalQuotaLimit: number;
  rotationInProgress: boolean;
  lastRotationTime: number;
}

const AutomatedRotationStatus = () => {
  const [status, setStatus] = useState<RotationStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [isRunningProactive, setIsRunningProactive] = useState(false);
  const [isResettingQuotas, setIsResettingQuotas] = useState(false);

  const loadStatus = async () => {
    setLoading(true);
    try {
      const rotationStatus = await AutomatedKeyRotationService.getRotationStatus();
      setStatus(rotationStatus);
    } catch (error: any) {
      console.error('Failed to load rotation status:', error);
      toast({
        title: 'Error',
        description: 'Failed to load rotation status',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const runProactiveRotation = async () => {
    setIsRunningProactive(true);
    try {
      const results = await AutomatedKeyRotationService.proactiveRotation();
      const successCount = results.filter(r => r.success).length;
      const failCount = results.filter(r => !r.success).length;
      
      toast({
        title: 'Proactive Rotation Complete',
        description: `✅ ${successCount} successful, ❌ ${failCount} failed rotations`,
      });
      
      await loadStatus();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: 'Failed to run proactive rotation',
        variant: 'destructive'
      });
    } finally {
      setIsRunningProactive(false);
    }
  };

  const resetQuotas = async () => {
    setIsResettingQuotas(true);
    try {
      const result = await AutomatedKeyRotationService.automatedQuotaReset();
      
      toast({
        title: result.success ? 'Success' : 'Error',
        description: `${result.message}. Keys reset: ${result.keysReset}`,
        variant: result.success ? 'default' : 'destructive'
      });
      
      await loadStatus();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: 'Failed to reset quotas',
        variant: 'destructive'
      });
    } finally {
      setIsResettingQuotas(false);
    }
  };

  useEffect(() => {
    loadStatus();
    // Auto-refresh every 30 seconds
    const interval = setInterval(loadStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  if (!status) {
    return (
      <Card className="bg-white/5 backdrop-blur border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-400" />
            Automated Key Rotation Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <RefreshCw className="w-8 h-8 text-blue-400 animate-spin mx-auto mb-2" />
            <p className="text-gray-300">Loading rotation status...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const quotaPercentage = status.totalQuotaLimit > 0 
    ? (status.totalQuotaUsed / status.totalQuotaLimit) * 100 
    : 0;

  const getStatusColor = () => {
    if (status.activeKeys === 0) return 'destructive';
    if (status.activeKeys <= 2 || quotaPercentage > 80) return 'warning';
    return 'success';
  };

  const getStatusIcon = () => {
    const color = getStatusColor();
    if (color === 'destructive') return <XCircle className="w-5 h-5 text-red-400" />;
    if (color === 'warning') return <AlertTriangle className="w-5 h-5 text-orange-400" />;
    return <CheckCircle className="w-5 h-5 text-green-400" />;
  };

  const lastRotationText = status.lastRotationTime > 0 
    ? new Date(status.lastRotationTime).toLocaleString()
    : 'Never';

  return (
    <Card className="bg-white/5 backdrop-blur border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Activity className="w-5 h-5 text-blue-400" />
          Automated Key Rotation Status
          {status.rotationInProgress && (
            <Badge variant="secondary" className="bg-orange-500/20 text-orange-300">
              <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
              Rotating
            </Badge>
          )}
        </CardTitle>
        <CardDescription className="text-gray-300">
          Real-time monitoring and automated failover for YouTube API keys
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Overall Status */}
        <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
          <div className="flex items-center gap-3">
            {getStatusIcon()}
            <div>
              <h3 className="text-white font-medium">System Status</h3>
              <p className="text-sm text-gray-400">
                {status.activeKeys > 0 ? 'Operational' : 'No Active Keys'}
              </p>
            </div>
          </div>
          <Button
            onClick={loadStatus}
            disabled={loading}
            variant="outline"
            size="sm"
            className="border-white/20 text-white hover:bg-white/10"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Key Distribution */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-3 bg-green-500/20 rounded-lg">
            <div className="text-2xl font-bold text-green-400">{status.activeKeys}</div>
            <div className="text-sm text-green-300">Active</div>
          </div>
          <div className="text-center p-3 bg-gray-500/20 rounded-lg">
            <div className="text-2xl font-bold text-gray-400">{status.disabledKeys}</div>
            <div className="text-sm text-gray-300">Disabled</div>
          </div>
          <div className="text-center p-3 bg-orange-500/20 rounded-lg">
            <div className="text-2xl font-bold text-orange-400">{status.quotaExceededKeys}</div>
            <div className="text-sm text-orange-300">Quota Exceeded</div>
          </div>
          <div className="text-center p-3 bg-red-500/20 rounded-lg">
            <div className="text-2xl font-bold text-red-400">{status.errorKeys}</div>
            <div className="text-sm text-red-300">Error</div>
          </div>
        </div>

        {/* Quota Usage */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-300">Total Quota Usage</span>
            <span className="text-white">
              {status.totalQuotaUsed.toLocaleString()} / {status.totalQuotaLimit.toLocaleString()}
            </span>
          </div>
          <Progress 
            value={quotaPercentage} 
            className="h-2 bg-white/10"
          />
          <div className="text-right text-xs text-gray-400">
            {quotaPercentage.toFixed(1)}% used
          </div>
        </div>

        {/* Last Rotation */}
        <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-gray-400" />
            <span className="text-gray-300">Last Rotation</span>
          </div>
          <span className="text-white text-sm">{lastRotationText}</span>
        </div>

        {/* Manual Controls */}
        <div className="flex gap-3 pt-4 border-t border-white/10">
          <Button
            onClick={runProactiveRotation}
            disabled={isRunningProactive || status.rotationInProgress}
            variant="outline"
            className="flex-1 border-blue-500/30 text-blue-400 hover:bg-blue-500/10"
          >
            {isRunningProactive ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Running...
              </>
            ) : (
              <>
                <TrendingUp className="w-4 h-4 mr-2" />
                Run Proactive Check
              </>
            )}
          </Button>
          
          <Button
            onClick={resetQuotas}
            disabled={isResettingQuotas || status.rotationInProgress}
            variant="outline"
            className="flex-1 border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
          >
            {isResettingQuotas ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Resetting...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 mr-2" />
                Reset Quotas
              </>
            )}
          </Button>
        </div>

        {/* Automation Info */}
        <div className="text-xs text-gray-400 space-y-1 pt-2 border-t border-white/10">
          <p>• Proactive checks run every 5 minutes</p>
          <p>• Automatic quota reset daily at midnight UTC</p>
          <p>• Keys with {'>'}90% usage or {'>'}3 errors are rotated automatically</p>
          <p>• Failed API calls trigger immediate rotation</p>
        </div>
      </CardContent>
    </Card>
  );
};

export default AutomatedRotationStatus;