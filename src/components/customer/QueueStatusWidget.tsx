
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Clock, TrendingUp, Users, AlertCircle } from 'lucide-react';
import { useQueueStatus } from '@/hooks/customer/useQueueStatus';
import { formatWaitTime } from '@/utils/priorityEngine';

interface QueueStatusWidgetProps {
  customerId: string;
}

const QueueStatusWidget: React.FC<QueueStatusWidgetProps> = ({ customerId }) => {
  const { data: queueStatus, isLoading } = useQueueStatus(customerId);

  const getUrgencyColor = (urgency: string) => {
    const colors = {
      urgent: 'bg-red-500/20 text-red-400',
      high: 'bg-orange-500/20 text-orange-400',
      normal: 'bg-blue-500/20 text-blue-400',
      low: 'bg-gray-500/20 text-gray-400'
    };
    return colors[urgency as keyof typeof colors] || colors.normal;
  };

  if (isLoading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="text-center py-4 text-gray-400">Loading queue status...</div>
        </CardContent>
      </Card>
    );
  }

  if (!queueStatus || queueStatus.yourItems.length === 0) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Clock className="w-5 h-5 mr-2" />
            Queue Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">
            <Users className="w-12 h-12 text-gray-400 mx-auto mb-4 opacity-50" />
            <p className="text-gray-400">No items currently in queue</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const nextItem = queueStatus.yourItems.find(item => item.status === 'pending');

  return (
    <div className="space-y-4">
      {/* Queue Overview */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Clock className="w-5 h-5 mr-2" />
            Your Queue Status
          </CardTitle>
          <CardDescription className="text-gray-300">
            Track your content processing progress
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-400">
                {nextItem?.queuePosition || '-'}
              </div>
              <div className="text-sm text-gray-300">Your Position</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-400">
                {formatWaitTime(queueStatus.estimatedWaitTime)}
              </div>
              <div className="text-sm text-gray-300">Est. Wait Time</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-400">
                {queueStatus.yourItems.length}
              </div>
              <div className="text-sm text-gray-300">Your Items</div>
            </div>
          </div>

          {nextItem && (
            <div className="mt-6 p-4 bg-white/5 rounded-lg">
              <h4 className="text-white font-medium mb-2">Next Up</h4>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white">{nextItem.title}</p>
                  <div className="flex items-center space-x-2 mt-1">
                    <Badge className={getUrgencyColor(nextItem.urgencyLevel)}>
                      {nextItem.urgencyLevel}
                    </Badge>
                    <span className="text-gray-400 text-sm">
                      Position #{nextItem.queuePosition}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-blue-400 font-medium">
                    ~{formatWaitTime(nextItem.estimatedWaitTime)}
                  </p>
                  <p className="text-gray-400 text-sm">estimated</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* All Items */}
      {queueStatus.yourItems.length > 1 && (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white">All Your Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {queueStatus.yourItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3 bg-white/5 rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <Badge variant="outline" className="border-white/20 text-white">
                        #{item.queuePosition}
                      </Badge>
                      <div>
                        <p className="text-white font-medium">{item.title}</p>
                        <div className="flex items-center space-x-2 mt-1">
                          <Badge className={getUrgencyColor(item.urgencyLevel)}>
                            {item.urgencyLevel}
                          </Badge>
                          <Badge 
                            variant={item.status === 'processing' ? 'default' : 'secondary'}
                          >
                            {item.status}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-white">
                      {formatWaitTime(item.estimatedWaitTime)}
                    </p>
                    <p className="text-gray-400 text-sm">est. wait</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Upgrade Prompt */}
      <Card className="bg-gradient-to-r from-purple-500/20 to-blue-500/20 border-purple-500/50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-white font-medium">Want faster processing?</h4>
              <p className="text-gray-300 text-sm">
                Upgrade to Pro or Enterprise for priority queue access
              </p>
            </div>
            <Button className="bg-purple-600 hover:bg-purple-700">
              <TrendingUp className="w-4 h-4 mr-2" />
              Upgrade Plan
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default QueueStatusWidget;
