
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, AlertTriangle } from 'lucide-react';
import type { QueueMetrics } from '@/hooks/admin/useSmartQueue';

interface SmartQueueAnalyticsProps {
  metrics: QueueMetrics | undefined;
}

export const SmartQueueAnalytics: React.FC<SmartQueueAnalyticsProps> = ({ metrics }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <TrendingUp className="w-5 h-5 mr-2" />
            Processing Trends
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex justify-between">
              <span className="text-gray-300">Avg Processing Time</span>
              <span className="text-white">{metrics?.avgWaitTime || 0} min</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-300">Queue Efficiency</span>
              <span className="text-green-400">{metrics?.queueHealth || 100}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-300">Processing Speed</span>
              <span className="text-blue-400">{metrics?.processingSpeed || 6}/hr</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <AlertTriangle className="w-5 h-5 mr-2" />
            Queue Health
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex justify-between">
              <span className="text-gray-300">Queue Backlog</span>
              <Badge variant={metrics?.totalPending && metrics.totalPending > 10 ? "destructive" : "default"}>
                {metrics?.totalPending || 0} items
              </Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-300">Processing Capacity</span>
              <Badge variant={metrics?.totalProcessing && metrics.totalProcessing > 5 ? "destructive" : "default"}>
                {metrics?.totalProcessing || 0}/5 slots
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
