
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { KeyRound, RefreshCw, AlertTriangle, CheckCircle, XCircle, Clock, Activity } from 'lucide-react';
import { useYouTubeApiKeys } from '@/hooks/admin/useYouTubeApiKeys';

const YouTubeApiKeyStatus = () => {
  const { apiKeys, isLoading, refreshKeys } = useYouTubeApiKeys();

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="w-5 h-5 text-green-400" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-yellow-400" />;
      case 'error':
        return <XCircle className="w-5 h-5 text-red-400" />;
      case 'disabled':
        return <XCircle className="w-5 h-5 text-gray-400" />;
      default:
        return <Clock className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'warning':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'error':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'disabled':
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getQuotaBarColor = (percentage: number) => {
    if (percentage >= 95) return 'bg-red-500';
    if (percentage >= 80) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const formatLastUsed = (lastUsed: string | null) => {
    if (!lastUsed) return 'Never used';
    const date = new Date(lastUsed);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-white flex items-center">
              <Activity className="w-5 h-5 mr-2" />
              YouTube API Keys Health Status ({apiKeys.length} keys)
            </CardTitle>
            <CardDescription className="text-gray-300">
              Real-time monitoring of API key health, quota usage, and error rates
            </CardDescription>
          </div>
          <Button
            onClick={refreshKeys}
            size="sm"
            variant="outline"
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            disabled={isLoading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8">
            <div className="animate-spin w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-gray-400">Loading API key status...</p>
          </div>
        ) : apiKeys.length === 0 ? (
          <div className="text-center py-8">
            <KeyRound className="w-12 h-12 text-gray-500 mx-auto mb-4" />
            <p className="text-gray-400">No YouTube API keys configured</p>
            <p className="text-sm text-gray-500 mt-2">Add API keys to start monitoring</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Summary Stats */}
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3">
                <div className="text-green-400 text-2xl font-bold">
                  {apiKeys.filter(k => k.status === 'healthy').length}
                </div>
                <div className="text-green-300 text-sm">Healthy</div>
              </div>
              <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-3">
                <div className="text-yellow-400 text-2xl font-bold">
                  {apiKeys.filter(k => k.status === 'warning').length}
                </div>
                <div className="text-yellow-300 text-sm">Warning</div>
              </div>
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                <div className="text-red-400 text-2xl font-bold">
                  {apiKeys.filter(k => k.status === 'error').length}
                </div>
                <div className="text-red-300 text-sm">Error</div>
              </div>
              <div className="bg-gray-500/10 border border-gray-500/20 rounded-lg p-3">
                <div className="text-gray-400 text-2xl font-bold">
                  {apiKeys.filter(k => k.status === 'disabled').length}
                </div>
                <div className="text-gray-300 text-sm">Disabled</div>
              </div>
            </div>

            {/* Individual Key Status */}
            {apiKeys.map((key) => (
              <div 
                key={key.id} 
                className="bg-white/5 rounded-lg border border-white/10 p-4 hover:bg-white/10 transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    {getStatusIcon(key.status)}
                    <div>
                      <h4 className="text-white font-medium flex items-center">
                        API Key {key.id.substring(0, 8)}...
                        {!key.is_active && (
                          <span className="ml-2 text-xs bg-gray-500/20 text-gray-400 px-2 py-1 rounded">
                            INACTIVE
                          </span>
                        )}
                      </h4>
                      <p className="text-xs text-gray-400">Last used: {formatLastUsed(key.last_used_at)}</p>
                    </div>
                  </div>
                  <Badge className={getStatusColor(key.status)}>
                    {key.status.toUpperCase()}
                  </Badge>
                </div>

                {/* Quota Usage Bar */}
                <div className="mb-3">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-300">Daily Quota Usage</span>
                    <span className="text-white">
                      {key.daily_quota_used.toLocaleString()} / {key.daily_quota_limit.toLocaleString()} 
                      ({key.quota_percentage.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-700 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full transition-all duration-300 ${getQuotaBarColor(key.quota_percentage)}`}
                      style={{ width: `${Math.min(key.quota_percentage, 100)}%` }}
                    ></div>
                  </div>
                </div>

                {/* Error Count */}
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-4">
                    <span className="text-gray-400">
                      Error Count: <span className={key.error_count > 5 ? 'text-red-400' : key.error_count > 2 ? 'text-yellow-400' : 'text-green-400'}>
                        {key.error_count}
                      </span>
                    </span>
                    <span className="text-gray-400">
                      Status: <span className="text-white">{key.is_active ? 'Active' : 'Inactive'}</span>
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default YouTubeApiKeyStatus;
