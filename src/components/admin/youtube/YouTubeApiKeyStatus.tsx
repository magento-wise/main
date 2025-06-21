
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { KeyRound, RefreshCw, AlertTriangle, CheckCircle, XCircle, Clock } from 'lucide-react';
import { useYouTubeApiKeys } from '@/hooks/admin/useYouTubeApiKeys';

const YouTubeApiKeyStatus = () => {
  const { apiKeys, isLoading, refreshKeys } = useYouTubeApiKeys();

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-400" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-400" />;
      case 'disabled':
        return <XCircle className="w-4 h-4 text-gray-400" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'bg-green-500/20 text-green-400';
      case 'warning':
        return 'bg-yellow-500/20 text-yellow-400';
      case 'error':
        return 'bg-red-500/20 text-red-400';
      case 'disabled':
        return 'bg-gray-500/20 text-gray-400';
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  const formatLastUsed = (lastUsed: string | null) => {
    if (!lastUsed) return 'Never used';
    return new Date(lastUsed).toLocaleString();
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-white flex items-center">
              <KeyRound className="w-5 h-5 mr-2" />
              YouTube API Keys Status ({apiKeys.length} keys)
            </CardTitle>
            <CardDescription className="text-gray-300">
              Monitor the health and usage of your YouTube API keys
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
            <p className="text-gray-400">Loading API keys...</p>
          </div>
        ) : apiKeys.length === 0 ? (
          <div className="text-center py-8">
            <KeyRound className="w-12 h-12 text-gray-500 mx-auto mb-4" />
            <p className="text-gray-400">No YouTube API keys configured</p>
          </div>
        ) : (
          <div className="space-y-4">
            {apiKeys.map((key) => (
              <div 
                key={key.id} 
                className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10 hover:bg-white/10 transition-colors"
              >
                <div className="flex items-center space-x-4">
                  {getStatusIcon(key.status)}
                  <div>
                    <h4 className="text-white font-medium">
                      {key.name || `API Key ${key.id.substring(0, 8)}...`}
                    </h4>
                    <div className="flex items-center space-x-4 text-sm text-gray-400 mt-1">
                      <span>Quota: {key.daily_quota_used.toLocaleString()}/{key.daily_quota_limit.toLocaleString()} ({key.quota_percentage.toFixed(1)}%)</span>
                      <span>Errors: {key.error_count}</span>
                      <span>Last used: {formatLastUsed(key.last_used_at)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Badge className={getStatusColor(key.status)}>
                    {key.status}
                  </Badge>
                  {!key.is_active && (
                    <Badge className="bg-gray-500/20 text-gray-400">
                      Disabled
                    </Badge>
                  )}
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
