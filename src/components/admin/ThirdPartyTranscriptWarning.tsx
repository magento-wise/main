import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { AlertTriangle, X, DollarSign, Clock, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface ThirdPartyUsage {
  video_id: string;
  service: string;
  success: boolean;
  cost: number;
  used_at: string;
}

interface ThirdPartyTranscriptWarningProps {
  onDismiss?: () => void;
}

export const ThirdPartyTranscriptWarning: React.FC<ThirdPartyTranscriptWarningProps> = ({ onDismiss }) => {
  const { user } = useAuth();
  const [recentUsage, setRecentUsage] = useState<ThirdPartyUsage[]>([]);
  const [isVisible, setIsVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Only show for admin user
  const isAdmin = user?.email === 'yacov@ygl.co.il';

  useEffect(() => {
    if (isAdmin) {
      checkRecentUsage();
    }
  }, [isAdmin]);

  const checkRecentUsage = async () => {
    setIsLoading(true);
    try {
      // Check for recent third-party usage (last 24 hours)
      const { data, error } = await fetch('/api/third-party-usage').then(res => res.json());
      
      if (!error && data && data.length > 0) {
        setRecentUsage(data);
        setIsVisible(true);
      }
    } catch (error) {
      console.error('Failed to check third-party usage:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDismiss = () => {
    setIsVisible(false);
    onDismiss?.();
  };

  const calculateTotalCost = () => {
    return recentUsage.reduce((total, usage) => total + (usage.cost || 0), 0);
  };

  const getSuccessRate = () => {
    const successful = recentUsage.filter(usage => usage.success).length;
    return recentUsage.length > 0 ? (successful / recentUsage.length) * 100 : 0;
  };

  if (!isAdmin || !isVisible) {
    return null;
  }

  return (
    <div className="fixed top-4 right-4 z-50 max-w-md">
      <Card className="bg-amber-50 border-amber-200 shadow-lg">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              <CardTitle className="text-amber-800 text-lg">Third-Party Transcript Usage</CardTitle>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDismiss}
              className="text-amber-600 hover:text-amber-800"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <Alert className="border-amber-200 bg-amber-50">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <AlertTitle className="text-amber-800">Backup Service Activated</AlertTitle>
            <AlertDescription className="text-amber-700">
              Domestic transcript extraction failed. Third-party services were used as backup.
            </AlertDescription>
          </Alert>

          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <DollarSign className="h-4 w-4 text-green-600" />
                <span className="text-sm font-medium text-gray-600">Total Cost</span>
              </div>
              <div className="text-lg font-bold text-green-600">
                ${calculateTotalCost().toFixed(4)}
              </div>
            </div>
            
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <CheckCircle className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium text-gray-600">Success Rate</span>
              </div>
              <div className="text-lg font-bold text-blue-600">
                {getSuccessRate().toFixed(1)}%
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Recent Usage (24h):</span>
              <Badge variant="outline" className="text-xs">
                {recentUsage.length} videos
              </Badge>
            </div>
            
            {recentUsage.slice(0, 3).map((usage, index) => (
              <div key={index} className="flex items-center justify-between text-xs bg-white p-2 rounded border">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-gray-500">{usage.video_id.substring(0, 8)}...</span>
                  <Badge 
                    variant={usage.success ? "default" : "destructive"}
                    className="text-xs"
                  >
                    {usage.service}
                  </Badge>
                </div>
                <span className="text-gray-500">${usage.cost?.toFixed(4) || '0.0000'}</span>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={checkRecentUsage}
              disabled={isLoading}
              className="flex-1"
            >
              {isLoading ? 'Refreshing...' : 'Refresh'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDismiss}
              className="flex-1"
            >
              Dismiss
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
