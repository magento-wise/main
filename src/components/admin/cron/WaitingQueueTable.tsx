
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ListOrdered, Play, X, Clock } from 'lucide-react';
import { useProcessingQueue } from '@/hooks/admin/useProcessingQueue';

const WaitingQueueTable = () => {
  const { processingQueue, isLoading } = useProcessingQueue();

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <ListOrdered className="w-5 h-5 mr-2" />
          Processing Queue ({processingQueue.length} items)
        </CardTitle>
        <CardDescription className="text-gray-300">
          Items waiting to be processed by the system
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8">
            <div className="animate-spin w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-gray-400">Loading queue...</p>
          </div>
        ) : processingQueue.length === 0 ? (
          <div className="text-center py-8">
            <ListOrdered className="w-12 h-12 text-gray-500 mx-auto mb-4" />
            <p className="text-gray-400">No items in processing queue</p>
          </div>
        ) : (
          <div className="space-y-3">
            {processingQueue.map((item) => (
              <div key={item.id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10 hover:bg-white/10 transition-colors">
                <div className="flex items-center space-x-4">
                  {/* YouTube Thumbnail */}
                  {item.video_id && (
                    <img
                      src={`https://img.youtube.com/vi/${item.video_id}/mqdefault.jpg`}
                      alt="YouTube thumbnail"
                      className="w-20 h-15 rounded object-cover flex-shrink-0"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  )}
                  <div className={`w-3 h-3 rounded-full ${
                    item.status === 'completed' ? 'bg-green-400' :
                    item.status === 'processing' ? 'bg-blue-400 animate-pulse' :
                    item.status === 'error' ? 'bg-red-400' :
                    'bg-yellow-400'
                  }`} />
                  <div>
                    <h4 className="text-white font-medium">{item.video_title || 'Untitled'}</h4>
                    <div className="flex items-center space-x-4 text-sm text-gray-400 mt-1">
                      <span>Customer: {item.customer_name}</span>
                      <span>Priority: {item.priority}</span>
                      <span className="flex items-center">
                        <Clock className="w-3 h-3 mr-1" />
                        {item.scheduled_for ? new Date(item.scheduled_for).toLocaleString() : 'Not scheduled'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Badge className={
                    item.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                    item.status === 'processing' ? 'bg-blue-500/20 text-blue-400' :
                    item.status === 'error' ? 'bg-red-500/20 text-red-400' :
                    'bg-yellow-500/20 text-yellow-400'
                  }>
                    {item.status}
                  </Badge>
                  <div className="flex space-x-1">
                    <Button size="sm" variant="outline" className="h-8 w-8 p-0 bg-white/10 border-white/20 text-white hover:bg-white/20">
                      <Play className="w-3 h-3" />
                    </Button>
                    <Button size="sm" variant="outline" className="h-8 w-8 p-0 bg-white/10 border-white/20 text-white hover:bg-red-500/20">
                      <X className="w-3 h-3" />
                    </Button>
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

export default WaitingQueueTable;
