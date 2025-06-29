
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock, TrendingUp, Users, AlertCircle } from 'lucide-react';
import type { QueueMetrics } from '@/hooks/admin/useSmartQueue';

interface QueueMetricsCardProps {
  metrics: QueueMetrics | undefined;
}

export const QueueMetricsCard: React.FC<QueueMetricsCardProps> = ({ metrics }) => {
  const getHealthColor = (health: number) => {
    if (health >= 90) return 'text-green-400';
    if (health >= 70) return 'text-yellow-400';
    return 'text-red-400';
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-gray-300">Pending Items</CardTitle>
          <Clock className="h-4 w-4 text-yellow-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">
            {metrics?.totalPending || 0}
          </div>
          <p className="text-xs text-gray-400">
            In queue waiting
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-gray-300">Processing</CardTitle>
          <TrendingUp className="h-4 w-4 text-blue-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">
            {metrics?.totalProcessing || 0}
          </div>
          <p className="text-xs text-gray-400">
            Currently active
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-gray-300">Avg Wait Time</CardTitle>
          <Users className="h-4 w-4 text-purple-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">
            {metrics?.avgWaitTime || 0}m
          </div>
          <p className="text-xs text-gray-400">
            {metrics?.processingSpeed || 6} items/hour
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-gray-300">Queue Health</CardTitle>
          <AlertCircle className={`h-4 w-4 ${getHealthColor(metrics?.queueHealth || 100)}`} />
        </CardHeader>
        <CardContent>
          <div className={`text-2xl font-bold ${getHealthColor(metrics?.queueHealth || 100)}`}>
            {metrics?.queueHealth || 100}%
          </div>
          <p className="text-xs text-gray-400">
            System efficiency
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
