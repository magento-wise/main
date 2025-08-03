
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface ActivityFeedProps {
  recentActivity: any;
}

const ActivityFeed: React.FC<ActivityFeedProps> = ({ recentActivity }) => {
  return (
    <Card className="bg-slate-800/90 backdrop-blur-md border-slate-700/50 shadow-lg">
      <CardHeader>
        <CardTitle className="text-white">🔄 Recent Activity</CardTitle>
        <CardDescription className="text-slate-300">Latest system events and customer actions</CardDescription>
      </CardHeader>
      <CardContent>
        {recentActivity && recentActivity.length > 0 ? (
          <div className="space-y-3">
            {recentActivity.map((activity: any, index: number) => (
              <div key={index} className="flex items-center justify-between p-3 bg-slate-700/30 rounded-lg hover:bg-slate-700/50 transition-colors border border-slate-600/20">
                <div className="flex items-center space-x-3">
                  <div className="text-lg">{activity.icon}</div>
                  <div>
                    <div className="text-white font-medium">{activity.client}</div>
                    <div className="text-slate-300 text-sm">{activity.action}</div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge className={
                    activity.status === 'success' ? 'bg-green-500/20 text-green-300 border-green-500/30' : 
                    activity.status === 'warning' ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' : 
                    'bg-red-500/20 text-red-300 border-red-500/30'
                  }>
                    {activity.status}
                  </Badge>
                  <span className="text-slate-300 text-sm">{activity.time}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-center py-8 text-slate-400">
            No recent activity to display
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ActivityFeed;
