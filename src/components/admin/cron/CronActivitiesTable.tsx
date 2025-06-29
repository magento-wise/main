
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';

const CronActivitiesTable = () => {
  const activities = [
    {
      id: '1',
      jobName: 'YouTube Channel Monitoring',
      status: 'completed',
      startTime: '2024-01-15 14:00:00',
      endTime: '2024-01-15 14:02:30',
      duration: '2m 30s',
      result: '3 articles generated'
    },
    {
      id: '2',
      jobName: 'Daily Analytics Report',
      status: 'running',
      startTime: '2024-01-15 13:45:00',
      endTime: '-',
      duration: '15m 30s',
      result: 'In progress...'
    },
    {
      id: '3',
      jobName: 'Database Cleanup',
      status: 'failed',
      startTime: '2024-01-15 13:30:00',
      endTime: '2024-01-15 13:31:15',
      duration: '1m 15s',
      result: 'Connection timeout'
    },
    {
      id: '4',
      jobName: 'YouTube Channel Monitoring',
      status: 'completed',
      startTime: '2024-01-15 08:00:00',
      endTime: '2024-01-15 08:01:45',
      duration: '1m 45s',
      result: '1 article generated'
    }
  ];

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
          {activities.map((activity) => (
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
                <p className="text-gray-400 text-sm mt-1">{activity.result}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default CronActivitiesTable;
