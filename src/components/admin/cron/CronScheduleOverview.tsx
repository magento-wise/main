
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, Play, Pause } from 'lucide-react';

const CronScheduleOverview = () => {
  // These represent the actual edge functions we have running
  const schedules = [
    {
      id: 'validate-api-keys',
      name: 'API Key Validation',
      schedule: '0 */2 * * *',
      description: 'Every 2 hours',
      status: 'active',
      lastRun: 'Recently executed',
      nextRun: 'in 1 hour'
    },
    {
      id: 'schedule-youtube-monitor',
      name: 'YouTube Channel Monitoring',
      schedule: '0 */6 * * *',
      description: 'Every 6 hours',
      status: 'active',
      lastRun: 'Recently executed',
      nextRun: 'in 4 hours'
    },
    {
      id: 'system-health-update',
      name: 'System Health Check',
      schedule: '*/15 * * * *',
      description: 'Every 15 minutes',
      status: 'disabled',
      lastRun: 'Recently executed',
      nextRun: 'in 10 minutes'
    },
    {
      id: 'sync-ai-tools',
      name: 'AI Tools Synchronization',
      schedule: '0 0 * * *',
      description: 'Daily at midnight',
      status: 'active',
      lastRun: 'Recently executed',
      nextRun: 'tomorrow'
    }
  ];

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Calendar className="w-5 h-5 mr-2" />
          Scheduled Jobs Overview
        </CardTitle>
        <CardDescription className="text-gray-300">
          Configure and monitor automated job schedules
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {schedules.map((schedule) => (
            <div key={schedule.id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <h4 className="text-white font-medium">{schedule.name}</h4>
                  <Badge className={schedule.status === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}>
                    {schedule.status}
                  </Badge>
                </div>
                <div className="flex items-center space-x-4 text-sm text-gray-400">
                  <span className="flex items-center">
                    <Clock className="w-4 h-4 mr-1" />
                    {schedule.description}
                  </span>
                  <span>Last: {schedule.lastRun}</span>
                  <span>Next: {schedule.nextRun}</span>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                >
                  {schedule.status === 'active' ? (
                    <>
                      <Pause className="w-4 h-4 mr-1" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 mr-1" />
                      Resume
                    </>
                  )}
                </Button>
                <Button
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Play className="w-4 h-4 mr-1" />
                  Run Now
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default CronScheduleOverview;
