import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Clock, 
  Youtube, 
  FileText, 
  ChevronDown, 
  ChevronUp, 
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useBillingPlan } from '@/hooks/useBillingPlan';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface SystemStatus {
  overall: 'healthy' | 'warning' | 'error';
  lastCheck: string;
  monitoringActive: boolean;
}

interface PipelineStats {
  awaitingReview: number;
  generationStage: number;
  finalApproval: number;
  publishingQueue: number;
  recentlyPublished: number;
}

interface ChannelStatus {
  id: string;
  name: string;
  status: 'active' | 'inactive' | 'error';
  lastSync: string;
  videosProcessed: number;
}

interface SmartAlert {
  type: 'info' | 'warning' | 'error';
  message: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

interface RealCountdownData {
  nextScanTime: Date | null;
  timeRemaining: number;
  scanFrequencyMinutes: number;
  isScanning: boolean;
  lastScanTime: string | null;
}

const MonitoringStrip: React.FC = () => {
  const { user } = useAuth();
  const { userLimits } = useBillingPlan();
  const navigate = useNavigate();
  const [isExpanded, setIsExpanded] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [systemStatus, setSystemStatus] = useState<SystemStatus>({
    overall: 'healthy',
    lastCheck: new Date().toISOString(),
    monitoringActive: true
  });
  const [pipelineStats, setPipelineStats] = useState<PipelineStats>({
    awaitingReview: 0,
    generationStage: 0,
    finalApproval: 0,
    publishingQueue: 0,
    recentlyPublished: 0
  });
  const [channels, setChannels] = useState<ChannelStatus[]>([]);
  const [smartAlerts, setSmartAlerts] = useState<SmartAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [countdownData, setCountdownData] = useState<RealCountdownData>({
    nextScanTime: null,
    timeRemaining: 0,
    scanFrequencyMinutes: 720, // Default 12 hours
    isScanning: false,
    lastScanTime: null
  });

  useEffect(() => {
    if (user) {
      fetchSystemData();
      const interval = setInterval(fetchSystemData, 60000); // Update every minute
      return () => clearInterval(interval);
    }
  }, [user]);

  // Real-time clock update effect
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000); // Update every second
    return () => clearInterval(interval);
  }, []);

  // Real-time countdown update
  useEffect(() => {
    if (!countdownData.nextScanTime) return;

    const interval = setInterval(() => {
      const now = new Date();
      const timeRemaining = Math.max(0, countdownData.nextScanTime!.getTime() - now.getTime());
      
      // Only update the time remaining, don't change the base nextScanTime
      setCountdownData(prev => ({
        ...prev,
        timeRemaining
      }));
    }, 1000);

    return () => clearInterval(interval);
  }, [countdownData.nextScanTime]);

  const triggerYouTubeSync = async () => {
    if (!user) return;
    
    try {
      setSyncing(true);
      
      // Get customer data
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!customer) {
        toast({
          title: "Error",
          description: "Customer data not found",
          variant: "destructive"
        });
        return;
      }

      // Trigger YouTube monitoring
      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: {
          customerId: customer.id,
          userId: user.id,
          trigger: 'manual',
          manual: true
        }
      });

      if (error) {
        console.error('YouTube sync error:', error);
        toast({
          title: "Sync Failed",
          description: error.message,
          variant: "destructive"
        });
      } else {
        toast({
          title: "Sync Started",
          description: "YouTube channel monitoring initiated",
        });
        // Refresh data after sync
        setTimeout(fetchSystemData, 2000);
      }
    } catch (error) {
      console.error('Error triggering YouTube sync:', error);
      toast({
        title: "Error",
        description: "Failed to trigger YouTube sync",
        variant: "destructive"
      });
    } finally {
      setSyncing(false);
    }
  };

  const fetchSystemData = async () => {
    if (!user) return;

    try {
      setLoading(true);

      // Get customer data
      const { data: customer } = await supabase
        .from('customers')
        .select('id, plan_id')
        .eq('user_id', user.id)
        .single();

      if (!customer) return;

      // Get billing plan for scan frequency
      let scanFrequencyMinutes = 720; // Default 12 hours
      if (customer.plan_id) {
        const { data: billingPlan } = await supabase
          .from('billing_plans')
          .select('scan_frequency_minutes')
          .eq('id', customer.plan_id)
          .single();
        
        if (billingPlan) {
          scanFrequencyMinutes = billingPlan.scan_frequency_minutes;
        }
      }

      // Get real countdown data from YouTube channels
      const { data: youtubeChannels } = await supabase
        .from('youtube_channels')
        .select(`
          id,
          channel_name,
          active_status,
          last_checked_at,
          next_scan_at,
          is_scanning,
          scan_frequency_minutes
        `)
        .eq('user_id', user.id)
        .eq('active_status', true)
        .order('next_scan_at', { ascending: true });

      // Calculate real countdown data based on ACTUAL cron schedule
      let nextScanTime: Date | null = null;
      let timeRemaining = 0;
      let isScanning = false;
      let lastScanTime: string | null = null;

      if (youtubeChannels && youtubeChannels.length > 0) {
        // Check if any channel is currently scanning
        isScanning = youtubeChannels.some(channel => channel.is_scanning);

        // Find the next scan time from channels (PRIORITY: use next_scan_at from database)
        const nextScanChannel = youtubeChannels.find(channel => 
          channel.next_scan_at && new Date(channel.next_scan_at) > new Date()
        );

        if (nextScanChannel) {
          // Use the actual next_scan_at from database (real cron time)
          nextScanTime = new Date(nextScanChannel.next_scan_at);
          timeRemaining = Math.max(0, nextScanTime.getTime() - currentTime.getTime());
          console.log('🔍 Using database next_scan_at:', nextScanTime.toISOString(), 'Time remaining:', timeRemaining);
        } else {
          // If no next_scan_at in database, calculate based on last scan + frequency
          const lastScannedChannel = youtubeChannels
            .filter(channel => channel.last_checked_at)
            .sort((a, b) => new Date(b.last_checked_at!).getTime() - new Date(a.last_checked_at!).getTime())[0];

          if (lastScannedChannel) {
            lastScanTime = lastScannedChannel.last_checked_at;
            const lastScan = new Date(lastScannedChannel.last_checked_at!);
            nextScanTime = new Date(lastScan.getTime() + (scanFrequencyMinutes * 60 * 1000));
            
            // If next scan time is in the past, set it to now + frequency
            if (nextScanTime <= currentTime) {
              nextScanTime = new Date(currentTime.getTime() + (scanFrequencyMinutes * 60 * 1000));
            }
            timeRemaining = Math.max(0, nextScanTime.getTime() - currentTime.getTime());
            console.log('🔍 Calculated next scan from last scan:', nextScanTime.toISOString(), 'Time remaining:', timeRemaining);
          } else {
            // No previous scan, set next scan to now + frequency
            nextScanTime = new Date(currentTime.getTime() + (scanFrequencyMinutes * 60 * 1000));
            timeRemaining = scanFrequencyMinutes * 60 * 1000;
            console.log('🔍 No previous scan, set to now + frequency:', nextScanTime.toISOString(), 'Time remaining:', timeRemaining);
          }
        }
      } else {
        // No channels found, set default next scan time
        nextScanTime = new Date(currentTime.getTime() + (scanFrequencyMinutes * 60 * 1000));
        timeRemaining = scanFrequencyMinutes * 60 * 1000;
        console.log('🔍 No channels found, using default:', nextScanTime.toISOString(), 'Time remaining:', timeRemaining);
      }

      setCountdownData({
        nextScanTime,
        timeRemaining,
        scanFrequencyMinutes,
        isScanning,
        lastScanTime
      });

      // Get pipeline stats
      const { data: articles } = await supabase
        .from('articles')
        .select('workflow_stage, status, created_at')
        .eq('user_id', user.id);

      const pipelineStats = {
        awaitingReview: articles?.filter(a => a.workflow_stage === 'new_suggestions').length || 0,
        generationStage: articles?.filter(a => a.workflow_stage === 'queued_for_generation' || a.workflow_stage === 'generating_full_article').length || 0,
        finalApproval: articles?.filter(a => a.workflow_stage === 'awaiting_final_approval').length || 0,
        publishingQueue: articles?.filter(a => a.workflow_stage === 'queued_for_publishing').length || 0,
        recentlyPublished: articles?.filter(a => a.status === 'published' && new Date(a.created_at) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).length || 0
      };

      setPipelineStats(pipelineStats);

      // Get channel status
      const channelStatus: ChannelStatus[] = youtubeChannels?.map(channel => ({
        id: channel.id,
        name: channel.channel_name,
        status: channel.active_status ? 'active' : 'inactive',
        lastSync: channel.last_checked_at || 'Never',
        videosProcessed: 0 // This would need to be calculated from videos table
      })) || [];

      setChannels(channelStatus);

      // Update system status
      setSystemStatus({
        overall: 'healthy',
        lastCheck: new Date().toISOString(),
        monitoringActive: true
      });

    } catch (error) {
      console.error('Error fetching system data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-400" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-400" />;
      default:
        return <CheckCircle className="w-4 h-4 text-green-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'border-green-500/30 bg-green-500/10';
      case 'warning':
        return 'border-yellow-500/30 bg-yellow-500/10';
      case 'error':
        return 'border-red-500/30 bg-red-500/10';
      default:
        return 'border-green-500/30 bg-green-500/10';
    }
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInMinutes = Math.floor((now.getTime() - time.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 60) {
      return `${diffInMinutes}m ago`;
    } else if (diffInMinutes < 1440) {
      const hours = Math.floor(diffInMinutes / 60);
      return `${hours}h ago`;
    } else {
      const days = Math.floor(diffInMinutes / 1440);
      return `${days}d ago`;
    }
  };

  const formatCountdown = (ms: number) => {
    if (ms <= 0) return '0h 0m';
    
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  };

  if (loading) {
    return (
      <Card className="backdrop-blur-md border-2 mb-6 border-blue-500/30 bg-blue-500/10">
        <CardContent className="p-4">
          <div className="flex items-center justify-center">
            <RefreshCw className="w-4 h-4 animate-spin text-blue-400 mr-2" />
            <span className="text-sm text-white">Loading system data...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`backdrop-blur-md border-2 mb-6 transition-all duration-300 ${getStatusColor(systemStatus.overall)}`} data-dev-id="monitoring-strip-card">
      <CardContent className="p-4" data-dev-id="monitoring-strip-content">
        {/* Compact Status Bar */}
        <div className="flex items-center justify-between" data-dev-id="monitoring-strip-status-bar">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-6">
              {/* Real Next YouTube Channel Monitor Countdown */}
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-400" />
                <span className="text-sm text-white">
                  Next Monitor: {countdownData.isScanning ? 
                    'Scanning...' : 
                    countdownData.nextScanTime ? 
                      formatCountdown(countdownData.timeRemaining) : 
                      'Unknown'}
                </span>
              </div>
              
              {/* YouTube Channels Usage */}
              <div className="flex items-center gap-2">
                <Youtube className="w-4 h-4 text-red-400" />
                <span className="text-sm text-white">
                  {channels.filter(c => c.status === 'active').length}/{userLimits?.max_channels || 2} Channels
                </span>
              </div>
              
              {/* Articles Usage */}
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-green-400" />
                <span className="text-sm text-white">
                  Articles: {pipelineStats.awaitingReview + pipelineStats.generationStage + pipelineStats.finalApproval + pipelineStats.publishingQueue + pipelineStats.recentlyPublished}/{userLimits?.max_articles_per_month || 10}
                </span>
              </div>
              
              {/* Plan Name */}
              <div className="flex items-center gap-2">
                <span className="text-sm text-white font-medium">
                  {userLimits?.plan_name || 'Free'} Plan
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {smartAlerts.length > 0 && (
              <Badge variant="warning" className="font-medium">
                {smartAlerts.length} Alert{smartAlerts.length > 1 ? 's' : ''}
              </Badge>
            )}
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-white hover:bg-gray-700/50"
            >
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              {isExpanded ? 'Less' : 'More'}
            </Button>
          </div>
        </div>

        {/* Expanded Details */}
        {isExpanded && (
          <div className="mt-6 space-y-4 border-t border-gray-600 pt-4">
            {/* Smart Alerts */}
            {smartAlerts.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-white mb-2">System Insights</h4>
                {smartAlerts.map((alert, index) => (
                  <div key={index} className={`p-3 rounded-lg border ${
                    alert.type === 'error' ? 'bg-red-500/10 border-red-500/30' :
                    alert.type === 'warning' ? 'bg-yellow-500/10 border-yellow-500/30' :
                    'bg-blue-500/10 border-blue-500/30'
                  }`}>
                    <div className="flex items-start justify-between">
                      <p className="text-sm text-white">{alert.message}</p>
                      {alert.action && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={alert.action.onClick}
                          className="ml-3 text-xs"
                        >
                          {alert.action.label}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pipeline Breakdown */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-400">{pipelineStats.awaitingReview}</div>
                <div className="text-xs text-white">Awaiting Review</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-400">{pipelineStats.generationStage}</div>
                <div className="text-xs text-white">In Generation</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-400">{pipelineStats.finalApproval}</div>
                <div className="text-xs text-white">Final Approval</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-400">{pipelineStats.publishingQueue}</div>
                <div className="text-xs text-white">Publishing</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-400">{pipelineStats.recentlyPublished}</div>
                <div className="text-xs text-white">Recently Published</div>
              </div>
            </div>

            {/* Channel Status */}
            {channels.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-white mb-2">Channel Status</h4>
                <div className="space-y-2">
                  {channels.map((channel) => (
                    <div key={channel.id} className="flex items-center justify-between p-2 bg-white/5 rounded">
                      <span className="text-sm text-white">{channel.name}</span>
                      <div className="flex items-center gap-2">
                        <Badge 
                          variant={channel.status === 'active' ? 'default' : 'secondary'}
                          className={channel.status === 'active' ? 'bg-green-500' : 'bg-gray-500'}
                        >
                          {channel.status}
                        </Badge>
                        <span className="text-xs text-gray-400">
                          {channel.lastSync === 'Never' ? 'Never' : formatTimeAgo(channel.lastSync)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Manual Actions */}
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={triggerYouTubeSync}
                disabled={syncing}
                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
              >
                {syncing ? (
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Youtube className="w-4 h-4 mr-2" />
                )}
                {syncing ? 'Syncing...' : 'Sync Channels'}
              </Button>
              
              <Button
                size="sm"
                variant="outline"
                onClick={fetchSystemData}
                className="border-white/20 text-white hover:bg-white/10"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default MonitoringStrip;