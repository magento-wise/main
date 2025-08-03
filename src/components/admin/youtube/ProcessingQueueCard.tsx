
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock, RefreshCw, Users, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useProcessingQueue, ProcessingQueueItem } from '@/hooks/admin/useProcessingQueue';
import ProgressTracker from '@/components/progress/ProgressTracker';

const ProcessingQueueCard = () => {
  const { processingQueue, fetchProcessingQueue, isLoading } = useProcessingQueue();

  // Group items by status for better visualization
  const queueStats = processingQueue.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const processingItems = processingQueue.filter(item => 
    item.status === 'processing' || item.status === 'pending'
  );

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-white flex items-center">
              <Clock className="w-5 h-5 mr-2" />
              Real-Time Processing Queue
            </CardTitle>
            <CardDescription className="text-gray-300">
              Live progress tracking for all customer articles ({processingQueue.length} total items)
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
        {/* Queue Statistics */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white/5 rounded-lg p-3 text-center">
            <div className="text-yellow-400 text-2xl font-bold">
              {queueStats.pending || 0}
            </div>
            <div className="text-gray-300 text-sm">Pending</div>
          </div>
          <div className="bg-white/5 rounded-lg p-3 text-center">
            <div className="text-blue-400 text-2xl font-bold">
              {queueStats.processing || 0}
            </div>
            <div className="text-gray-300 text-sm">Processing</div>
          </div>
          <div className="bg-white/5 rounded-lg p-3 text-center">
            <div className="text-green-400 text-2xl font-bold">
              {queueStats.completed || 0}
            </div>
            <div className="text-gray-300 text-sm">Completed</div>
          </div>
          <div className="bg-white/5 rounded-lg p-3 text-center">
            <div className="text-red-400 text-2xl font-bold">
              {queueStats.error || 0}
            </div>
            <div className="text-gray-300 text-sm">Errors</div>
          </div>
        </div>

        <div className="space-y-4">
          {processingQueue.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-400">No items in processing queue</p>
            </div>
          ) : (
            <>
              {/* Active Processing Items */}
              {processingItems.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-white font-medium flex items-center">
                    <TrendingUp className="w-4 h-4 mr-2" />
                    Active Processing ({processingItems.length})
                  </h4>
                  {processingItems.slice(0, 3).map((item) => (
                    <div key={item.id} className="bg-white/5 rounded-lg p-3">
                      <ProgressTracker
                        articleId={item.id}
                        customerId={item.customer_id || ''}
                        title={item.video_title || 'Untitled Article'}
                        compact={true}
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Recent Queue Items */}
              <div className="space-y-3">
                <h4 className="text-white font-medium">Recent Queue Activity</h4>
                {processingQueue.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        {/* YouTube Thumbnail */}
                        {item.video_id && (
                          <img
                            src={`https://img.youtube.com/vi/${item.video_id}/mqdefault.jpg`}
                            alt="YouTube thumbnail"
                            className="w-16 h-12 rounded object-cover flex-shrink-0"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        )}
                        <Badge className={`px-2 py-1 rounded-full text-xs font-medium ${
                          item.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                          item.status === 'processing' ? 'bg-blue-500/20 text-blue-400' :
                          item.status === 'error' ? 'bg-red-500/20 text-red-400' :
                          'bg-yellow-500/20 text-yellow-400'
                        }`}>
                          {item.status}
                        </Badge>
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
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default ProcessingQueueCard;
