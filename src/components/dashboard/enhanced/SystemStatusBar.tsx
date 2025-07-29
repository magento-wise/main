import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle, 
  AlertTriangle, 
  Activity, 
  Youtube, 
  Clock, 
  RefreshCw,
  MoreHorizontal,
  Zap,
  Database,
  Wifi,
  WifiOff
} from 'lucide-react';
import { useSystemHealth } from '@/hooks/useRealProcessingStatus';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';

interface SystemStatusBarProps {
  onMoreDetails?: () => void;
}

export const SystemStatusBar: React.FC<SystemStatusBarProps> = ({ 
  onMoreDetails 
}) => {
  const systemHealth = useSystemHealth();
  const { isOnline, isReconnecting, lastOnline } = useNetworkStatus();

  const getHealthIcon = () => {
    switch (systemHealth.status) {
      case 'healthy':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-amber-600" />;
      case 'error':
        return <AlertTriangle className="h-4 w-4 text-red-600" />;
      default:
        return <CheckCircle className="h-4 w-4 text-gray-400" />;
    }
  };

  const getHealthMessage = () => {
    switch (systemHealth.status) {
      case 'healthy':
        return 'All Systems Operational';
      case 'warning':
        return 'Minor Issues Detected';
      case 'error':
        return 'System Issues Detected';
      default:
        return 'System Status Unknown';
    }
  };

  const getHealthColor = () => {
    switch (systemHealth.status) {
      case 'healthy':
        return 'text-green-600';
      case 'warning':
        return 'text-amber-600';
      case 'error':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <div className="flex items-center justify-between bg-gradient-to-r from-gray-50 to-gray-100 border border-gray-200 rounded-lg p-4 mb-6 shadow-sm">
      <div className="flex items-center gap-6">
        {/* System Health */}
        <div className="flex items-center gap-2">
          {getHealthIcon()}
          <span className={`text-sm font-medium ${getHealthColor()}`}>
            {getHealthMessage()}
          </span>
          {systemHealth.issues.length > 0 && (
            <Badge variant="outline" className="text-xs">
              {systemHealth.issues.length} issues
            </Badge>
          )}
        </div>
        
        {/* Active Jobs */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <Activity className="h-4 w-4 text-blue-600" />
            {systemHealth.activeJobs > 0 && (
              <div className="absolute -top-1 -right-1 w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
            )}
          </div>
          <span className="text-sm text-blue-600 font-medium">
            {systemHealth.activeJobs} In Progress
          </span>
          {systemHealth.activeJobs > 0 && (
            <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-700">
              Active
            </Badge>
          )}
        </div>
        
        {/* Channels Status */}
        <div className="flex items-center gap-2">
          <Youtube className="h-4 w-4 text-red-500" />
          <span className="text-sm text-gray-700">
            {systemHealth.activeChannels}/{systemHealth.totalChannels} Channels Active
          </span>
          {systemHealth.activeChannels === 0 && (
            <Badge variant="destructive" className="text-xs">
              None Active
            </Badge>
          )}
        </div>
        
        {/* Database Status */}
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-green-500" />
          <span className="text-sm text-green-600">DB Connected</span>
        </div>
        
        {/* Network Status */}
        <div className="flex items-center gap-2">
          {isOnline ? (
            <>
              <Wifi className="h-4 w-4 text-green-500" />
              <span className="text-sm text-green-600">
                {isReconnecting ? 'Reconnecting...' : 'Online'}
              </span>
            </>
          ) : (
            <>
              <WifiOff className="h-4 w-4 text-red-500" />
              <span className="text-sm text-red-600">Offline</span>
              {lastOnline && (
                <span className="text-xs text-gray-500">
                  Last: {lastOnline.toLocaleTimeString()}
                </span>
              )}
            </>
          )}
        </div>
        
        {/* Last Update */}
        <div className="flex items-center gap-2 text-gray-500">
          <Clock className="h-4 w-4" />
          <span className="text-sm">Updated {systemHealth.lastUpdate}</span>
          <Button
            size="sm"
            variant="ghost"
            className="h-6 w-6 p-0 hover:bg-gray-200"
            onClick={systemHealth.refresh}
          >
            <RefreshCw className="h-3 w-3" />
          </Button>
        </div>
      </div>
      
      {/* Right Side Actions */}
      <div className="flex items-center gap-3">
        {/* Performance Indicator */}
        <div className="flex items-center gap-2 text-sm">
          <Zap className="h-4 w-4 text-yellow-500" />
          <span className="text-gray-600">
            {systemHealth.activeJobs > 10 ? 'High Load' : 
             systemHealth.activeJobs > 5 ? 'Medium Load' : 'Low Load'}
          </span>
        </div>
        
        {/* Issues Alert */}
        {systemHealth.issues.length > 0 && (
          <div className="flex items-center gap-1 bg-amber-50 border border-amber-200 rounded px-2 py-1">
            <AlertTriangle className="h-3 w-3 text-amber-600" />
            <span className="text-xs text-amber-700 font-medium">
              {systemHealth.issues.length} Issue{systemHealth.issues.length > 1 ? 's' : ''}
            </span>
          </div>
        )}
        
        {/* More Details Button */}
        <Button 
          variant="outline" 
          size="sm" 
          className="h-8 px-3"
          onClick={onMoreDetails}
        >
          <MoreHorizontal className="h-4 w-4 mr-1" />
          More
        </Button>
      </div>
    </div>
  );
};