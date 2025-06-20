
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useProcessingQueue } from '@/hooks/admin/useProcessingQueue';

const ProcessingQueueCard = () => {
  const { processingQueue, fetchProcessingQueue, isLoading } = useProcessingQueue();

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-white flex items-center">
              <Clock className="w-5 h-5 mr-2" />
              Processing Queue Overview
            </CardTitle>
            <CardDescription className="text-gray-300">
              Monitor content processing status and customer queue ({processingQueue.length} items)
            </CardDescription>
          </div>
          <Button
            onClick={fetchProcessingQueue}
            disabled={isLoading}
            variant="outline"
            size="sm"
            className="bg-blue-600/20 border-blue-500/50 text-blue-400 hover:bg-blue-600/30"
          >
            {isLoading ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            {isLoading ? 'Refreshing...' : 'Refresh'}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {processingQueue.length === 0 ? (
            <p className="text-gray-400 text-center py-8">No items in processing queue</p>
          ) : (
            <div className="space-y-3">
              {processingQueue.slice(0, 10).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        item.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                        item.status === 'processing' ? 'bg-blue-500/20 text-blue-400' :
                        item.status === 'error' ? 'bg-red-500/20 text-red-400' :
                        'bg-yellow-500/20 text-yellow-400'
                      }`}>
                        {item.status}
                      </span>
                      <div>
                        <p className="text-white font-medium">{item.video_title || 'Untitled'}</p>
                        <p className="text-gray-400 text-sm">{item.customer_name}</p>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-white text-sm">Priority: {item.priority}</p>
                    <p className="text-gray-400 text-xs">
                      {item.scheduled_for ? new Date(item.scheduled_for).toLocaleString() : 'Not scheduled'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default ProcessingQueueCard;
