
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useProcessingQueue } from '@/hooks/admin/useProcessingQueue';

const SystemStatisticsCard = () => {
  const { processingQueue } = useProcessingQueue();

  const totalQueueLength = processingQueue.length;
  const completedItems = processingQueue.filter(item => item.status === 'completed').length;
  const errorItems = processingQueue.filter(item => item.status === 'error').length;

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">System Statistics</CardTitle>
        <CardDescription className="text-gray-300">
          Overview of content processing statistics
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="text-gray-400">Total in Queue</p>
            <p className="text-2xl font-bold text-white">{totalQueueLength}</p>
          </div>
          <div>
            <p className="text-gray-400">Completed</p>
            <p className="text-2xl font-bold text-green-400">{completedItems}</p>
          </div>
          <div>
            <p className="text-gray-400">Errors</p>
            <p className="text-2xl font-bold text-red-400">{errorItems}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default SystemStatisticsCard;
