
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { useCronActivities } from '@/hooks/admin/useCronActivities';

const CronActivitiesTable = () => {
  const { data: activities, isLoading } = useCronActivities();

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'running':
        return <Clock className="w-4 h-4 text-blue-400 animate-spin" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-400" />;
      default:
        return <AlertTriangle className="w-4 h-4 text-yellow-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      completed: 'bg-green-500/20 text-green-400',
      running: 'bg-blue-500/20 text-blue-400',
      failed: 'bg-red-500/20 text-red-400',
      pending: 'bg-yellow-500/20 text-yellow-400'
    };
    return colors[status as keyof typeof colors] || colors.pending;
  };

  if (isLoading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Clock className="w-5 h-5 mr-2" />
            Recent Cron Activities
          </CardTitle>
          <CardDescription className="text-gray-300">
            Monitor execution history and performance of scheduled jobs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="p-4 bg-white/5 rounded-lg border border-white/10 animate-pulse">
                <div className="h-4 bg-white/10 rounded w-48 mb-2"></div>
                <div className="h-3 bg-white/10 rounded w-32"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Clock className="w-5 h-5 mr-2" />
          Recent Cron Activities
        </CardTitle>
        <CardDescription className="text-gray-300">
          Monitor execution history and performance of scheduled jobs
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {activities && activities.length > 0 ? (
            activities.map((activity) => (
              <div key={activity.id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10 hover:bg-white/10 transition-colors">
                <div className="flex items-center space-x-4">
                  {getStatusIcon(activity.status)}
                  <div>
                    <h4 className="text-white font-medium">{activity.jobName}</h4>
                    <div className="flex items-center space-x-4 text-sm text-gray-400 mt-1">
                      <span>Started: {activity.startTime}</span>
                      <span>Duration: {activity.duration}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <Badge className={getStatusBadge(activity.status)}>
                    {activity.status}
                  </Badge>
                  <p className="text-gray-400 text-sm mt-1 max-w-48 truncate">{activity.result}</p>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-400">No recent activities found</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default CronActivitiesTable;
