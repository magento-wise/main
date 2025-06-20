
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Play, Clock, Youtube, AlertCircle, Timer, TestTube } from 'lucide-react';

const YouTubeMonitoringControls = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [isTestingCron, setIsTestingCron] = useState(false);
  const [lastResult, setLastResult] = useState<any>(null);
  const [systemConfig, setSystemConfig] = useState<any>(null);
  const [nextCheckTime, setNextCheckTime] = useState<string | null>(null);

  useEffect(() => {
    loadSystemConfig();
    const interval = setInterval(loadSystemConfig, 30000); // Update every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const loadSystemConfig = async () => {
    try {
      const { data, error } = await supabase
        .from('system_config')
        .select('*')
        .single();

      if (error) throw error;
      
      setSystemConfig(data);
      
      if (data?.last_global_check && data?.monitoring_interval_hours) {
        const lastCheck = new Date(data.last_global_check);
        const intervalMs = data.monitoring_interval_hours * 60 * 60 * 1000;
        const nextCheck = new Date(lastCheck.getTime() + intervalMs);
        setNextCheckTime(nextCheck.toISOString());
      }
    } catch (error) {
      console.error('Error loading system config:', error);
    }
  };

  const runMonitoring = async () => {
    if (isRunning) return;
    
    setIsRunning(true);
    try {
      console.log('🎬 Starting manual YouTube monitoring...');
      
      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: { manual: true }
      });

      if (error) {
        throw error;
      }

      setLastResult(data);
      await loadSystemConfig(); // Refresh config after monitoring
      
      toast({
        title: "Monitoring Complete",
        description: `Successfully created ${data.articlesCreated || 0} new articles`,
      });

    } catch (error: any) {
      console.error('Monitoring failed:', error);
      toast({
        title: "Monitoring Failed",
        description: error.message || "Failed to run YouTube monitoring",
        variant: "destructive"
      });
    } finally {
      setIsRunning(false);
    }
  };

  const triggerScheduledCheck = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('schedule-youtube-monitor');
      
      if (error) throw error;
      
      toast({
        title: "Scheduled Check Triggered",
        description: data.message || "Scheduled monitoring check completed",
      });
      
      await loadSystemConfig();
    } catch (error: any) {
      console.error('Scheduled check failed:', error);
      toast({
        title: "Scheduled Check Failed",
        description: error.message || "Failed to trigger scheduled check",
        variant: "destructive"
      });
    }
  };

  const testCronSchedule = async () => {
    if (isTestingCron) return;
    
    setIsTestingCron(true);
    try {
      console.log('🧪 Testing cron schedule trigger...');
      
      const { data, error } = await supabase.functions.invoke('schedule-youtube-monitor', {
        body: { 
          test: true, 
          trigger: 'manual-test',
          timestamp: new Date().toISOString()
        }
      });

      if (error) {
        throw error;
      }

      console.log('Cron test response:', data);
      setLastResult(data);
      await loadSystemConfig(); // Refresh config after test
      
      toast({
        title: "Cron Test Complete",
        description: data.message || "Cron schedule test completed successfully",
      });

    } catch (error: any) {
      console.error('Cron test failed:', error);
      toast({
        title: "Cron Test Failed",
        description: error.message || "Failed to test cron schedule",
        variant: "destructive"
      });
    } finally {
      setIsTestingCron(false);
    }
  };

  const getTimeUntilNext = () => {
    if (!nextCheckTime) return null;
    
    const now = new Date();
    const next = new Date(nextCheckTime);
    const diffMs = next.getTime() - now.getTime();
    
    if (diffMs <= 0) return "Checking now...";
    
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Youtube className="w-5 h-5 mr-2 text-red-500" />
          YouTube Monitoring System
        </CardTitle>
        <CardDescription className="text-gray-300">
          Monitor YouTube channels and automatically generate articles with banners
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-300 mb-2">
              This system checks all active YouTube channels for new videos and automatically:
            </p>
            <ul className="text-xs text-gray-400 space-y-1">
              <li>• Extracts video transcripts</li>
              <li>• Generates SEO-optimized articles</li>
              <li>• Creates branded banners using AI</li>
              <li>• Adds articles to review queue</li>
            </ul>
          </div>
        </div>

        {/* Scheduling Status */}
        <div className="p-3 bg-blue-500/10 rounded-lg border border-blue-500/20">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center">
              <Timer className="w-4 h-4 mr-2 text-blue-400" />
              <span className="text-blue-400 font-medium">Automatic Scheduling</span>
            </div>
            <Badge className={systemConfig?.enable_auto_monitoring ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}>
              {systemConfig?.enable_auto_monitoring ? 'Enabled' : 'Disabled'}
            </Badge>
          </div>
          {systemConfig?.enable_auto_monitoring && (
            <div className="text-sm text-gray-300">
              <p>Interval: Every {systemConfig.monitoring_interval_hours || 6} hours</p>
              {nextCheckTime && (
                <p>Next check: {getTimeUntilNext()}</p>
              )}
              {systemConfig.last_global_check && (
                <p className="text-gray-400">
                  Last check: {new Date(systemConfig.last_global_check).toLocaleString()}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Button
            onClick={runMonitoring}
            disabled={isRunning}
            className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800"
          >
            <Play className="w-4 h-4 mr-2" />
            {isRunning ? 'Running...' : 'Manual Check'}
          </Button>
          
          <Button
            onClick={triggerScheduledCheck}
            variant="outline"
            className="border-white/20 text-white hover:bg-white/10"
          >
            <Clock className="w-4 h-4 mr-2" />
            Check Schedule
          </Button>

          <Button
            onClick={testCronSchedule}
            disabled={isTestingCron}
            variant="outline"
            className="border-green-500/30 text-green-400 hover:bg-green-500/10"
          >
            <TestTube className="w-4 h-4 mr-2" />
            {isTestingCron ? 'Testing...' : 'Test Cron'}
          </Button>
        </div>

        {lastResult && (
          <div className="mt-4 p-4 bg-white/5 rounded-lg border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-white font-medium">Last Run Results</h4>
              <Badge className="bg-green-500/20 text-green-400">
                {lastResult.success ? 'Success' : 'Failed'}
              </Badge>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Articles Created:</span>
                <span className="text-white">{lastResult.articlesCreated || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Channels Processed:</span>
                <span className="text-white">{lastResult.results?.length || 0}</span>
              </div>
              {lastResult.message && (
                <p className="text-xs text-gray-400 mt-2">{lastResult.message}</p>
              </div>
            </div>
          </div>
        )}

        <div className="text-xs text-gray-400 mt-4 p-3 bg-blue-500/10 rounded-lg border border-blue-500/20">
          <div className="flex items-start">
            <Clock className="w-4 h-4 mr-2 text-blue-400 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-blue-400 mb-1">Automatic Monitoring</p>
              <p>The system runs automatically based on your configured interval. Use manual triggers for immediate testing or when adding new channels.</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default YouTubeMonitoringControls;
