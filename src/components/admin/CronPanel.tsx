
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Clock, Activity, ListOrdered, AlertCircle, CheckCircle, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import CronActivitiesTable from './cron/CronActivitiesTable';
import WaitingQueueTable from './cron/WaitingQueueTable';
import CronScheduleOverview from './cron/CronScheduleOverview';
import CronStatusCards from './cron/CronStatusCards';
import YouTubeQuotaManager from './YouTubeQuotaManager';
import AccountCleanupManager from './AccountCleanupManager';
import MultiApiKeyStatus from './MultiApiKeyStatus';

const CronPanel = () => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-white">Cron Management</h2>
          <p className="text-gray-300 mt-2">Monitor automated processes, schedules, and task queues</p>
        </div>
        <Badge className="bg-green-500/20 text-green-400 px-4 py-2">
          <Activity className="w-4 h-4 mr-2" />
          System Active
        </Badge>
      </div>

      {/* Status Cards */}
      <CronStatusCards />

      {/* YouTube Quota Manager */}
      <YouTubeQuotaManager />

      {/* Account Cleanup Manager */}
      <AccountCleanupManager />

      {/* Multi-API Key Status */}
      <MultiApiKeyStatus />

      {/* Schedule Overview */}
      <CronScheduleOverview />

      {/* Main Content Tabs */}
      <Tabs defaultValue="activities" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 bg-white/10">
          <TabsTrigger value="activities" className="text-white data-[state=active]:bg-purple-600">
            <Clock className="w-4 h-4 mr-2" />
            Cron Activities
          </TabsTrigger>
          <TabsTrigger value="queue" className="text-white data-[state=active]:bg-purple-600">
            <ListOrdered className="w-4 h-4 mr-2" />
            Waiting Queue
          </TabsTrigger>
          <TabsTrigger value="logs" className="text-white data-[state=active]:bg-purple-600">
            <Activity className="w-4 h-4 mr-2" />
            System Logs
          </TabsTrigger>
        </TabsList>

        <TabsContent value="activities">
          <CronActivitiesTable />
        </TabsContent>

        <TabsContent value="queue">
          <WaitingQueueTable />
        </TabsContent>

        <TabsContent value="logs">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Activity className="w-5 h-5 mr-2" />
                System Activity Logs
              </CardTitle>
              <CardDescription className="text-gray-300">
                Real-time system logs and execution history
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((log) => (
                  <div key={log} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
                    <div className="flex items-center space-x-3">
                      <CheckCircle className="w-5 h-5 text-green-400" />
                      <div>
                        <p className="text-white font-medium">YouTube monitoring completed</p>
                        <p className="text-gray-400 text-sm">3 new articles generated successfully</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-gray-400 text-sm">{new Date().toLocaleString()}</p>
                      <Badge className="bg-green-500/20 text-green-400 mt-1">Success</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default CronPanel;
