
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface ActivityFeedProps {
  recentActivity: any;
}

const ActivityFeed: React.FC<ActivityFeedProps> = ({ recentActivity }) => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">🔄 Recent Activity</CardTitle>
        <CardDescription className="text-gray-300">Latest system events and customer actions</CardDescription>
      </CardHeader>
      <CardContent>
        {recentActivity && recentActivity.length > 0 ? (
          <div className="space-y-3">
            {recentActivity.map((activity: any, index: number) => (
              <div key={index} className="flex items-center justify-between p-3 bg-white/5 rounded-lg hover:bg-white/10 transition-colors">
                <div className="flex items-center space-x-3">
                  <div className="text-lg">{activity.icon}</div>
                  <div>
                    <div className="text-white font-medium">{activity.client}</div>
                    <div className="text-gray-400 text-sm">{activity.action}</div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge className={
                    activity.status === 'success' ? 'bg-green-500/20 text-green-400' : 
                    activity.status === 'warning' ? 'bg-yellow-500/20 text-yellow-400' : 
                    'bg-red-500/20 text-red-400'
                  }>
                    {activity.status}
                  </Badge>
                  <span className="text-gray-400 text-sm">{activity.time}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-center py-8 text-gray-400">
            No recent activity to display
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ActivityFeed;
