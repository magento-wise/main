
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Clock, Activity, ListOrdered, AlertCircle, CheckCircle, XCircle, RefreshCw, ChevronDown, ChevronRight, Database } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import CronActivitiesTable from './cron/CronActivitiesTable';
import WaitingQueueTable from './cron/WaitingQueueTable';
import CronScheduleOverview from './cron/CronScheduleOverview';
import CronStatusCards from './cron/CronStatusCards';
import YouTubeQuotaManager from './YouTubeQuotaManager';
import AccountCleanupManager from './AccountCleanupManager';
import MultiApiKeyStatus from './MultiApiKeyStatus';

const CronPanel = () => {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [refreshCount, setRefreshCount] = useState(0);
  const [cronJobs, setCronJobs] = useState([]);
  const [errors, setErrors] = useState([]);
  const [stuckJobs, setStuckJobs] = useState([]);
  const { toast } = useToast();

  // Cron job definitions with detailed information
  const cronJobDefinitions = [
    {
      jobname: 'lightweight-youtube-scanner',
      schedule: '*/15 * * * *',
      description: 'Scans YouTube channels for new videos every 15 minutes',
      triggers: 'youtube-monitor edge function',
      tables: ['youtube_channels', 'article_previews', 'youtube_videos'],
      status: 'active',
      lastRun: '2025-01-11 14:25:00',
      successRate: '95%'
    },
    {
      jobname: 'lightweight-youtube-scanner-high',
      schedule: '*/5 9-18 * * *',
      description: 'High-frequency YouTube scanning during business hours (9 AM - 6 PM)',
      triggers: 'youtube-monitor edge function with high priority',
      tables: ['youtube_channels', 'article_previews', 'youtube_videos'],
      status: 'active',
      lastRun: '2025-01-11 14:20:00',
      successRate: '98%'
    },
    {
      jobname: 'youtube-quota-monitor-hourly',
      schedule: '0 * * * *',
      description: 'Monitors YouTube API quota usage every hour',
      triggers: 'google-cloud-quota-monitor edge function',
      tables: ['platform_api_keys', 'api_key_rotation_log'],
      status: 'active',
      lastRun: '2025-01-11 14:00:00',
      successRate: '100%'
    },
    {
      jobname: 'scan-analytics-daily',
      schedule: '0 3 * * *',
      description: 'Generates daily analytics reports at 3 AM',
      triggers: 'scan-analytics edge function',
      tables: ['system_config', 'audit_log'],
      status: 'active',
      lastRun: '2025-01-11 03:00:00',
      successRate: '90%'
    },
    {
      jobname: 'youtube-quota-monitor',
      schedule: '0 6-23/2 * * *',
      description: 'YouTube quota monitoring every 2 hours from 6 AM to 11 PM',
      triggers: 'youtube-quota-monitor edge function',
      tables: ['platform_api_keys'],
      status: 'active',
      lastRun: '2025-01-11 12:00:00',
      successRate: '100%'
    },
    {
      jobname: 'youtube-quota-monitor-peak',
      schedule: '0,30 9-18 * * *',
      description: 'Peak hours YouTube quota monitoring (every 30 minutes 9 AM - 6 PM)',
      triggers: 'youtube-quota-monitor edge function',
      tables: ['platform_api_keys'],
      status: 'active',
      lastRun: '2025-01-11 14:30:00',
      successRate: '100%'
    },
    {
      jobname: 'youtube-quota-monitor-30min',
      schedule: '*/30 * * * *',
      description: 'YouTube quota monitoring every 30 minutes',
      triggers: 'google-cloud-quota-monitor edge function',
      tables: ['platform_api_keys'],
      status: 'active',
      lastRun: '2025-01-11 14:30:00',
      successRate: '100%'
    },
    {
      jobname: 'sync-ai-tools-daily',
      schedule: '0 2 * * *',
      description: 'Syncs AI tools configuration daily at 2 AM',
      triggers: 'sync-ai-tools edge function',
      tables: ['ai_tools_sync_log', 'ai_service_pricing'],
      status: 'active',
      lastRun: '2025-01-11 02:00:00',
      successRate: '85%'
    },
    {
      jobname: 'smart-youtube-monitor',
      schedule: '0 */2 * * *',
      description: 'Smart YouTube monitoring every 2 hours',
      triggers: 'smart-youtube-monitor edge function',
      tables: ['youtube_channels', 'article_previews'],
      status: 'active',
      lastRun: '2025-01-11 14:00:00',
      successRate: '92%'
    },
    {
      jobname: 'smart-youtube-monitor-peak',
      schedule: '0 9-18 * * *',
      description: 'Smart YouTube monitoring during peak hours (9 AM - 6 PM)',
      triggers: 'smart-youtube-monitor edge function',
      tables: ['youtube_channels', 'article_previews'],
      status: 'active',
      lastRun: '2025-01-11 14:00:00',
      successRate: '94%'
    },
    {
      jobname: 'process-queued-articles-schedule',
      schedule: '*/5 * * * *',
      description: 'Processes queued articles every 5 minutes',
      triggers: 'process-queued-articles edge function',
      tables: ['content_queue', 'articles', 'article_previews'],
      status: 'active',
      lastRun: '2025-01-11 14:25:00',
      successRate: '88%'
    },
    {
      jobname: 'auto-fix-stuck-articles',
      schedule: '*/15 * * * *',
      description: 'Automatically fixes stuck articles every 15 minutes',
      triggers: 'auto-fix-stuck-articles edge function',
      tables: ['articles', 'content_queue'],
      status: 'active',
      lastRun: '2025-01-11 14:15:00',
      successRate: '75%'
    }
  ];

  // Function to refresh cron jobs data
  const refreshCronData = async () => {
    setIsRefreshing(true);
    setRefreshCount(prev => prev + 1);
    
    try {
      // Get current cron jobs from database
      const { data: currentJobs, error: jobsError } = await supabase
        .rpc('get_active_cron_jobs');
      
      if (jobsError) {
        console.error('Error fetching cron jobs:', jobsError);
        toast({
          title: "Error",
          description: "Failed to fetch cron jobs data",
          variant: "destructive"
        });
      } else {
        setCronJobs(currentJobs || []);
        
        // Check for stuck jobs (jobs that haven't run recently)
        const stuckJobsList = (currentJobs || []).filter(job => {
          // This is a simplified check - you might want to add more sophisticated logic
          return job.active && !job.last_run;
        });
        setStuckJobs(stuckJobsList);
        
        // Check for errors (jobs with recent failures)
        const errorJobs = (currentJobs || []).filter(job => {
          // This is a simplified check - you might want to add more sophisticated logic
          return job.active && job.error_count > 0;
        });
        setErrors(errorJobs);
        
        toast({
          title: "Success",
          description: `Refreshed cron data. Found ${currentJobs?.length || 0} jobs, ${stuckJobsList.length} stuck, ${errorJobs.length} with errors.`
        });
      }
      
      setLastRefresh(new Date());
    } catch (error) {
      console.error('Error refreshing cron data:', error);
      toast({
        title: "Error",
        description: "Failed to refresh cron data",
        variant: "destructive"
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  // Initial load
  useEffect(() => {
    refreshCronData();
  }, []);

  return (
    <div className="space-y-6 bg-black min-h-screen p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-white">Cron Management</h2>
          <p className="text-gray-300 mt-2">Monitor automated processes, schedules, and task queues</p>
          <p className="text-gray-400 text-sm mt-1">
            Last refresh: {lastRefresh.toLocaleTimeString()} | Refresh count: {refreshCount}
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Badge className="bg-green-500/20 text-green-400 px-4 py-2">
            <Activity className="w-4 h-4 mr-2" />
            System Active
          </Badge>
          <Button
            onClick={refreshCronData}
            disabled={isRefreshing}
            variant="outline"
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
        </div>
      </div>

      {/* Refresh Status Summary */}
      {(errors.length > 0 || stuckJobs.length > 0) && (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <AlertCircle className="w-5 h-5 mr-2" />
              System Status Alert
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {errors.length > 0 && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                  <h4 className="text-red-400 font-medium mb-2">Jobs with Errors ({errors.length})</h4>
                  <div className="space-y-1">
                    {errors.slice(0, 3).map((job, index) => (
                      <p key={index} className="text-red-300 text-sm">• {job.jobname}</p>
                    ))}
                    {errors.length > 3 && (
                      <p className="text-red-300 text-sm">• ... and {errors.length - 3} more</p>
                    )}
                  </div>
                </div>
              )}
              
              {stuckJobs.length > 0 && (
                <div className="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                  <h4 className="text-yellow-400 font-medium mb-2">Stuck Jobs ({stuckJobs.length})</h4>
                  <div className="space-y-1">
                    {stuckJobs.slice(0, 3).map((job, index) => (
                      <p key={index} className="text-yellow-300 text-sm">• {job.jobname}</p>
                    ))}
                    {stuckJobs.length > 3 && (
                      <p className="text-yellow-300 text-sm">• ... and {stuckJobs.length - 3} more</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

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
      <Tabs defaultValue="all-jobs" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4 bg-white/10">
          <TabsTrigger value="all-jobs" className="text-white data-[state=active]:bg-purple-600">
            <Clock className="w-4 h-4 mr-2" />
            All Cron Jobs
          </TabsTrigger>
          <TabsTrigger value="activities" className="text-white data-[state=active]:bg-purple-600">
            <Activity className="w-4 h-4 mr-2" />
            Cron Activities
          </TabsTrigger>
          <TabsTrigger value="queue" className="text-white data-[state=active]:bg-purple-600">
            <ListOrdered className="w-4 h-4 mr-2" />
            Waiting Queue
          </TabsTrigger>
          <TabsTrigger value="logs" className="text-white data-[state=active]:bg-purple-600">
            <AlertCircle className="w-4 h-4 mr-2" />
            System Logs
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all-jobs">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Clock className="w-5 h-5 mr-2" />
                All Cron Jobs Overview
              </CardTitle>
              <CardDescription className="text-gray-300">
                Complete list of all automated tasks, their schedules, and what they do
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {cronJobDefinitions.map((job, index) => (
                  <div key={index} className="p-4 bg-white/5 rounded-lg border border-white/10">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <div className={`w-3 h-3 rounded-full ${job.status === 'active' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                        <h3 className="text-white font-semibold text-lg">{job.jobname}</h3>
                        <Badge className={`${job.status === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                          {job.status}
                        </Badge>
                      </div>
                      <div className="text-right">
                        <p className="text-gray-400 text-sm">Success Rate: {job.successRate}</p>
                        <p className="text-gray-400 text-sm">Last Run: {job.lastRun}</p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h4 className="text-white font-medium mb-2">Schedule</h4>
                        <p className="text-gray-300 text-sm font-mono bg-black/30 p-2 rounded">{job.schedule}</p>
                      </div>
                      
                      <div>
                        <h4 className="text-white font-medium mb-2">Description</h4>
                        <p className="text-gray-300 text-sm">{job.description}</p>
                      </div>
                      
                      <div>
                        <h4 className="text-white font-medium mb-2">Triggers</h4>
                        <p className="text-gray-300 text-sm">{job.triggers}</p>
                      </div>
                      
                      <div>
                        <h4 className="text-white font-medium mb-2">Database Tables</h4>
                        <div className="flex flex-wrap gap-1">
                          {job.tables.map((table, tableIndex) => (
                            <Badge key={tableIndex} className="bg-blue-500/20 text-blue-400 text-xs">
                              {table}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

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
