import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { 
  Brain, 
  Activity, 
  Clock, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle,
  Play,
  Pause,
  Settings,
  BarChart3
} from 'lucide-react';

interface SmartMonitoringStats {
  total_channels: number;
  active_channels: number;
  high_priority_channels: number;
  medium_priority_channels: number;
  low_priority_channels: number;
  channels_due_for_check: number;
  average_activity_score: number;
  total_api_calls_today: number;
  new_videos_today: number;
}

interface ChannelPerformance {
  channel_id: string;
  channel_name: string;
  total_checks: number;
  total_videos_found: number;
  total_new_videos: number;
  average_priority: number;
  activity_score: number;
  efficiency_ratio: number;
}

const SmartMonitoringDashboard = () => {
  const [stats, setStats] = useState<SmartMonitoringStats | null>(null);
  const [performance, setPerformance] = useState<ChannelPerformance[]>([]);
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    loadSmartMonitoringData();
  }, []);

  const loadSmartMonitoringData = async () => {
    try {
      setLoading(true);

      // Load dashboard stats
      const { data: dashboardStats, error: statsError } = await supabase
        .rpc('get_smart_monitoring_dashboard');

      if (statsError) {
        console.error('Error loading dashboard stats:', statsError);
        toast.error('Failed to load monitoring statistics');
      } else {
        setStats(dashboardStats[0]);
      }

      // Load channel performance
      const { data: performanceData, error: perfError } = await supabase
        .rpc('get_channel_performance_analytics', { p_days_back: 7 });

      if (perfError) {
        console.error('Error loading performance data:', perfError);
        toast.error('Failed to load channel performance');
      } else {
        setPerformance(performanceData || []);
      }

      // Load smart monitoring config
      const { data: configData, error: configError } = await supabase
        .from('smart_monitoring_config')
        .select('*')
        .single();

      if (configError) {
        console.error('Error loading config:', configError);
        toast.error('Failed to load monitoring configuration');
      } else {
        setConfig(configData);
      }

    } catch (error) {
      console.error('Error loading smart monitoring data:', error);
      toast.error('Failed to load monitoring data');
    } finally {
      setLoading(false);
    }
  };

  const toggleSmartMonitoring = async (enabled: boolean) => {
    try {
      setUpdating(true);
      
      const { error } = await supabase
        .from('smart_monitoring_config')
        .update({ enabled })
        .eq('id', 1);

      if (error) {
        throw error;
      }

      setConfig(prev => ({ ...prev, enabled }));
      toast.success(`Smart monitoring ${enabled ? 'enabled' : 'disabled'}`);
      
    } catch (error) {
      console.error('Error toggling smart monitoring:', error);
      toast.error('Failed to update monitoring settings');
    } finally {
      setUpdating(false);
    }
  };

  const triggerSmartMonitoring = async () => {
    try {
      setUpdating(true);
      
      const { data, error } = await supabase.functions.invoke('smart-youtube-monitor', {
        body: { manual: true, trigger: 'manual' }
      });

      if (error) {
        throw error;
      }

      toast.success('Smart monitoring triggered successfully');
      await loadSmartMonitoringData(); // Refresh data
      
    } catch (error) {
      console.error('Error triggering smart monitoring:', error);
      toast.error('Failed to trigger smart monitoring');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5" />
              Smart Monitoring Dashboard
            </CardTitle>
            <CardDescription>Loading monitoring data...</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5" />
                Smart Monitoring Dashboard
              </CardTitle>
              <CardDescription>
                Intelligent YouTube channel monitoring with adaptive scheduling
              </CardDescription>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center space-x-2">
                <Switch
                  checked={config?.enabled || false}
                  onCheckedChange={toggleSmartMonitoring}
                  disabled={updating}
                />
                <Label>Smart Monitoring</Label>
              </div>
              <Button
                onClick={triggerSmartMonitoring}
                disabled={updating || !config?.enabled}
                size="sm"
              >
                <Play className="h-4 w-4 mr-2" />
                Trigger Now
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Channels</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_channels}</div>
              <p className="text-xs text-muted-foreground">
                {stats.active_channels} active
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Due for Check</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.channels_due_for_check}</div>
              <p className="text-xs text-muted-foreground">
                Ready for monitoring
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">API Calls Today</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_api_calls_today}</div>
              <p className="text-xs text-muted-foreground">
                {stats.new_videos_today} new videos found
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Activity Score</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {(stats.average_activity_score * 100).toFixed(1)}%
              </div>
              <p className="text-xs text-muted-foreground">
                Average across channels
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Priority Distribution */}
      {stats && (
        <Card>
          <CardHeader>
            <CardTitle>Channel Priority Distribution</CardTitle>
            <CardDescription>
              Channels categorized by monitoring priority
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">High Priority</span>
                  <Badge variant="destructive">{stats.high_priority_channels}</Badge>
                </div>
                <Progress value={(stats.high_priority_channels / stats.active_channels) * 100} />
                <p className="text-xs text-muted-foreground">Checked every 2 hours</p>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Medium Priority</span>
                  <Badge variant="secondary">{stats.medium_priority_channels}</Badge>
                </div>
                <Progress value={(stats.medium_priority_channels / stats.active_channels) * 100} />
                <p className="text-xs text-muted-foreground">Checked every 6 hours</p>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Low Priority</span>
                  <Badge variant="outline">{stats.low_priority_channels}</Badge>
                </div>
                <Progress value={(stats.low_priority_channels / stats.active_channels) * 100} />
                <p className="text-xs text-muted-foreground">Checked every 12-24 hours</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Channel Performance */}
      <Card>
        <CardHeader>
          <CardTitle>Channel Performance (Last 7 Days)</CardTitle>
          <CardDescription>
            Efficiency ratio: new videos found per API call
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {performance.slice(0, 10).map((channel) => (
              <div key={channel.channel_id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex-1">
                  <div className="font-medium">{channel.channel_name}</div>
                  <div className="text-sm text-muted-foreground">
                    {channel.total_checks} checks, {channel.total_new_videos} new videos
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-sm font-medium">
                      {(channel.efficiency_ratio * 100).toFixed(1)}%
                    </div>
                    <div className="text-xs text-muted-foreground">Efficiency</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium">
                      {(channel.activity_score * 100).toFixed(0)}%
                    </div>
                    <div className="text-xs text-muted-foreground">Activity</div>
                  </div>
                  <Badge variant={channel.efficiency_ratio > 0.5 ? "default" : "secondary"}>
                    {channel.efficiency_ratio > 0.5 ? "High" : "Low"} Efficiency
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SmartMonitoringDashboard; 