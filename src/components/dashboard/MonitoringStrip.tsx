import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Activity, 
  ChevronDown, 
  ChevronUp, 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  TrendingUp, 
  Users, 
  FileText, 
  Eye, 
  Zap,
  Youtube,
  RefreshCw,
  AlertTriangle,
  Calendar,
  BarChart3
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useBillingPlan } from '@/hooks/useBillingPlan';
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

  const triggerYouTubeSync = async () => {
    if (syncing) return;
    
    setSyncing(true);
    
    try {
      toast({
        title: "YouTube Sync Started",
        description: "Scanning your YouTube channels for new content...",
      });

      // Call the YouTube monitor edge function
      const response = await fetch('https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/youtube-monitor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k`,
        },
        body: JSON.stringify({
          userId: user?.id,
          trigger: 'manual_sync'
        })
      });

      if (response.ok) {
        toast({
          title: "Sync Completed",
          description: "YouTube channels have been synchronized successfully.",
        });
        
        // Refresh the system data after sync
        fetchSystemData();
      } else {
        throw new Error('Sync failed');
      }
    } catch (error) {
      console.error('YouTube sync error:', error);
      toast({
        title: "Sync Error",
        description: "Failed to synchronize YouTube channels. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSyncing(false);
    }
  };

  const fetchSystemData = async () => {
    try {
      // Get customer ID
      const { data: customer } = await supabase
        .from('customers')
        .select('id, created_at')
        .eq('user_id', user?.id)
        .single();

      if (!customer) return;

      // Fetch system config
      const { data: systemConfig } = await supabase
        .from('system_config')
        .select('*')
        .order('id', { ascending: false })
        .limit(1)
        .single();

      // Fetch articles for pipeline stats
      const { data: articles } = await supabase
        .from('articles')
        .select('workflow_stage, status, created_at')
        .eq('user_id', user?.id);

      // Fetch article previews
      const { data: previews } = await supabase
        .from('article_previews')
        .select('status, created_at')
        .eq('user_id', user?.id);

      // Fetch YouTube channels
      const { data: youtubeChannels } = await supabase
        .from('youtube_channels')
        .select('*')
        .eq('user_id', user?.id);

      // Process system status - Use user-specific timestamp for new users
      const currentDate = new Date();
      
      // For new users, use their account creation time or current time
      // For existing users with data, use the global system check time
      let lastCheck: Date;
      
      if (!articles || articles.length === 0) {
        // New user - use account creation time or current time
        lastCheck = customer.created_at ? new Date(customer.created_at) : currentDate;
      } else {
        // Existing user - use global system check time
        lastCheck = systemConfig?.last_global_check ? new Date(systemConfig.last_global_check) : currentDate;
      }
      
      const timeSinceLastCheck = currentDate.getTime() - lastCheck.getTime();
      const isStale = timeSinceLastCheck > 10 * 60 * 1000; // 10 minutes

      setSystemStatus({
        overall: isStale ? 'warning' : 'healthy',
        lastCheck: lastCheck.toISOString(),
        monitoringActive: systemConfig?.enable_auto_monitoring || false
      });

      // Process pipeline stats
      const stats: PipelineStats = {
        awaitingReview: previews?.filter(p => p.status === 'pending').length || 0, // New Suggestions
        generationStage: articles?.filter(a => a.workflow_stage === 'queued_for_generation' || a.workflow_stage === 'generating').length || 0,
        finalApproval: articles?.filter(a => a.workflow_stage === 'awaiting_final_approval').length || 0,
        publishingQueue: articles?.filter(a => a.workflow_stage === 'publishing' || a.workflow_stage === 'queued_for_publishing').length || 0,
        recentlyPublished: articles?.filter(a => a.status === 'published' && new Date(a.created_at) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).length || 0
      };
      setPipelineStats(stats);

      // Process channel status - improved logic for determining active channels
      const channelStatus: ChannelStatus[] = youtubeChannels?.map(channel => {
        const isActive = (
          channel.monitoring_status === 'active' || // Has active monitoring
          (channel.updated_at && new Date(channel.updated_at) > new Date(currentDate.getTime() - 24 * 60 * 60 * 1000)) || // Updated in last 24h
          channel.last_video_processed // Has processed videos
        );
        
        return {
          id: channel.id,
          name: channel.channel_name || 'Unknown Channel',
          status: isActive ? 'active' : 'inactive',
          lastSync: channel.last_video_processed || channel.updated_at || channel.created_at,
          videosProcessed: channel.video_count || 0
        };
      }) || [];
      setChannels(channelStatus);

      // Generate smart alerts
      const alerts: SmartAlert[] = [];

      // Alert for no articles in review
      if (stats.awaitingReview === 0 && stats.generationStage === 0) {
        alerts.push({
          type: 'info',
          message: 'No articles currently in review. The system is monitoring your YouTube channels for new content.',
          action: {
            label: 'Check Channels',
            onClick: () => navigate('/channels')
          }
        });
      }

      // Alert for inactive channels
      const inactiveChannels = channelStatus.filter(c => c.status === 'inactive');
      if (inactiveChannels.length > 0) {
        alerts.push({
          type: 'warning',
          message: `${inactiveChannels.length} YouTube channels haven't synced recently. This may affect new content discovery.`,
          action: {
            label: syncing ? 'Syncing...' : 'Sync Channels',
            onClick: () => {
              // Trigger YouTube sync directly
              triggerYouTubeSync();
            }
          }
        });
      }

      setSmartAlerts(alerts);
    } catch (error) {
      console.error('Error fetching system data:', error);
      setSystemStatus({
        overall: 'error',
        lastCheck: new Date().toISOString(),
        monitoringActive: false
      });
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
        return <AlertCircle className="w-4 h-4 text-red-400" />;
      default:
        return <Activity className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    // Always use dark gray background with white text
    return 'border-gray-600 bg-gray-800';
  };

  const formatTimeAgo = (timestamp: string) => {
    const time = new Date(timestamp);
    const diffMs = currentTime.getTime() - time.getTime();
    const diffMinutes = Math.floor(diffMs / 60000);
    
    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  if (loading) {
    return (
      <Card className="bg-gray-800 backdrop-blur-md border-gray-600 mb-6">
        <CardContent className="p-4">
          <div className="flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-blue-400 animate-spin" />
            <span className="text-white">Loading system status...</span>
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
              {/* Next YouTube Channel Monitor */}
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-400" />
                <span className="text-sm text-white">
                  Next Monitor: {userLimits?.scan_frequency_minutes ? 
                    `${Math.round(userLimits.scan_frequency_minutes / 60)}h` : '12h'}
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
                <BarChart3 className="w-4 h-4 text-green-400" />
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
                <div className="text-2xl font-bold text-purple-400">{pipelineStats.generationStage}</div>
                <div className="text-xs text-white">Generation Stage</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-amber-400">{pipelineStats.finalApproval}</div>
                <div className="text-xs text-white">Final Approval</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-indigo-400">{pipelineStats.publishingQueue}</div>
                <div className="text-xs text-white">Publishing Queue</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-emerald-400">{pipelineStats.recentlyPublished}</div>
                <div className="text-xs text-white">Recently Published</div>
              </div>
            </div>

            {/* Channel Status */}
            {channels.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-white">YouTube Channels</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {channels.map((channel) => (
                    <div key={channel.id} className="flex items-center justify-between p-2 bg-gray-700/50 rounded">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${
                          channel.status === 'active' ? 'bg-green-400' : 'bg-red-400'
                        }`} />
                        <span className="text-sm text-white">{channel.name}</span>
                      </div>
                      <div className="text-xs text-white">
                        {channel.videosProcessed} videos • {formatTimeAgo(channel.lastSync)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default MonitoringStrip;