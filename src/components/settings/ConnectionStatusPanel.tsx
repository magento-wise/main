
import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, AlertCircle, XCircle, Clock, Wifi, Server } from 'lucide-react';

interface ConnectionStatusPanelProps {
  isConnected: boolean;
  wordpressUrl?: string;
  onRefreshStatus?: () => void;
}

interface ConnectionHealth {
  status: 'healthy' | 'warning' | 'error';
  latency: number;
  lastSync: Date | null;
  wpVersion: string | null;
  apiAccessible: boolean;
}

const ConnectionStatusPanel: React.FC<ConnectionStatusPanelProps> = ({
  isConnected,
  wordpressUrl,
  onRefreshStatus
}) => {
  const [health, setHealth] = useState<ConnectionHealth>({
    status: 'healthy',
    latency: 0,
    lastSync: null,
    wpVersion: null,
    apiAccessible: false
  });

  const [isChecking, setIsChecking] = useState(false);

  const checkConnectionHealth = async () => {
    if (!isConnected || !wordpressUrl) return;

    setIsChecking(true);
    try {
      const startTime = Date.now();
      
      // Simulate API health check
      await new Promise(resolve => setTimeout(resolve, Math.random() * 1000 + 500));
      
      const latency = Date.now() - startTime;
      
      // Mock health data - in real implementation, this would call your WordPress API
      setHealth({
        status: latency < 1000 ? 'healthy' : latency < 2000 ? 'warning' : 'error',
        latency,
        lastSync: new Date(),
        wpVersion: '6.4.2',
        apiAccessible: true
      });
    } catch (error) {
      setHealth(prev => ({
        ...prev,
        status: 'error',
        apiAccessible: false
      }));
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    if (isConnected) {
      checkConnectionHealth();
      // Check health every 5 minutes
      const interval = setInterval(checkConnectionHealth, 5 * 60 * 1000);
      return () => clearInterval(interval);
    }
  }, [isConnected, wordpressUrl]);

  if (!isConnected) {
    return null;
  }

  const getStatusIcon = () => {
    switch (health.status) {
      case 'healthy':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'warning':
        return <AlertCircle className="w-4 h-4 text-yellow-400" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-400" />;
    }
  };

  const getStatusColor = () => {
    switch (health.status) {
      case 'healthy': return 'bg-green-500/20 text-green-400 border-green-500/20';
      case 'warning': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/20';
      case 'error': return 'bg-red-500/20 text-red-400 border-red-500/20';
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10 mb-6">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <div className="flex items-center">
            <Server className="w-5 h-5 mr-2" />
            Connection Status
          </div>
          <Badge className={`${getStatusColor()} flex items-center`}>
            {getStatusIcon()}
            <span className="ml-1 capitalize">{health.status}</span>
          </Badge>
        </CardTitle>
        <CardDescription className="text-gray-300">
          Real-time WordPress connection monitoring
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Connection Speed */}
          <div className="bg-white/5 rounded-lg p-3">
            <div className="flex items-center mb-2">
              <Wifi className="w-4 h-4 text-blue-400 mr-2" />
              <span className="text-sm font-medium text-white">Latency</span>
            </div>
            <div className="text-xl font-bold text-white">
              {isChecking ? '...' : `${health.latency}ms`}
            </div>
            <div className="text-xs text-gray-400">
              {health.latency < 500 ? 'Excellent' : 
               health.latency < 1000 ? 'Good' : 
               health.latency < 2000 ? 'Fair' : 'Poor'}
            </div>
          </div>

          {/* Last Sync */}
          <div className="bg-white/5 rounded-lg p-3">
            <div className="flex items-center mb-2">
              <Clock className="w-4 h-4 text-green-400 mr-2" />
              <span className="text-sm font-medium text-white">Last Sync</span>
            </div>
            <div className="text-sm text-white">
              {health.lastSync 
                ? health.lastSync.toLocaleTimeString()
                : 'Never'
              }
            </div>
            <div className="text-xs text-gray-400">
              {health.lastSync 
                ? health.lastSync.toLocaleDateString()
                : 'No sync yet'
              }
            </div>
          </div>

          {/* WordPress Version */}
          <div className="bg-white/5 rounded-lg p-3">
            <div className="flex items-center mb-2">
              <Server className="w-4 h-4 text-purple-400 mr-2" />
              <span className="text-sm font-medium text-white">WP Version</span>
            </div>
            <div className="text-sm text-white">
              {health.wpVersion || 'Unknown'}
            </div>
            <div className="text-xs text-gray-400">
              {health.apiAccessible ? 'API Active' : 'API Inactive'}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-4 pt-4 border-t border-white/10">
          <button
            onClick={checkConnectionHealth}
            disabled={isChecking}
            className="text-sm text-blue-400 hover:text-blue-300 disabled:opacity-50"
          >
            {isChecking ? 'Checking...' : 'Refresh Status'}
          </button>
        </div>
      </CardContent>
    </Card>
  );
};

export default ConnectionStatusPanel;
