import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Activity, 
  CheckCircle, 
  Clock, 
  FileText, 
  Youtube,
  TrendingUp,
  Users,
  Zap,
  AlertTriangle,
  RefreshCw
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface UnifiedDataBannerProps {
  userId: string;
  showScanCountdown?: boolean;
}

interface BannerData {
  // System Status
  systemStatus: 'healthy' | 'warning' | 'error';
  lastCheck: string;
  
  // Pipeline Stats
  inProgress: number;
  awaitingReview: number;
  generationStage: number;
  finalApproval: number;
  publishingQueue: number;
  recentlyPublished: number;
  
  // Channel Stats
  activeChannels: number;
  totalChannels: number;
  
  // Scan Info
  scanFrequencyMinutes: number;
  nextScanTime: Date | null;
  timeRemaining: number;
  
  // Usage Stats
  totalArticles: number;
  articlesThisMonth: number;
  successRate: number;
}

const UnifiedDataBanner: React.FC<UnifiedDataBannerProps> = ({ 
  userId, 
  showScanCountdown = true 
}) => {
  const { user } = useAuth();
  const [data, setData] = useState<BannerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Check if current user is yacov@ygl.co.il for debugging
  const isDebugUser = user?.email === 'yacov@ygl.co.il';

  useEffect(() => {
    if (userId) {
      loadBannerData();
    }
  }, [userId]);



  // Refresh data when page is refreshed or component mounts
  useEffect(() => {
    const handlePageRefresh = () => {
      if (userId) {
        console.log('🔄 Page refresh detected, reloading banner data...');
        loadBannerData();
      }
    };

    // Listen for page visibility changes (refresh)
    document.addEventListener('visibilitychange', handlePageRefresh);
    
    // Also listen for page focus (when user returns to tab)
    const handlePageFocus = () => {
      if (userId) {
        console.log('🔄 Page focus detected, reloading banner data...');
        loadBannerData();
      }
    };
    
    window.addEventListener('focus', handlePageFocus);
    
    return () => {
      document.removeEventListener('visibilitychange', handlePageRefresh);
      window.removeEventListener('focus', handlePageFocus);
    };
  }, [userId]);

  // Real-time clock update for countdown
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Update countdown every second (real-time, not reset on refresh)
  useEffect(() => {
    if (!data) return;

    const interval = setInterval(() => {
      setData(prevData => {
        if (!prevData || !prevData.nextScanTime) return prevData;
        
        const now = new Date();
        const timeRemaining = Math.max(0, prevData.nextScanTime.getTime() - now.getTime());
        
        // Log countdown updates every 10 seconds to avoid spam (only for debug user)
        if (isDebugUser && Math.floor(timeRemaining / 1000) % 10 === 0) {
          console.log('🔍 DEBUG USER - Countdown update:', formatTime(timeRemaining));
        }
        
        // If countdown reaches zero, trigger a refresh to get updated backend data
        if (timeRemaining === 0 && prevData.timeRemaining > 0) {
          console.log('🔍 Countdown reached zero, refreshing data...');
          setTimeout(() => {
            loadBannerData();
          }, 1000); // Wait 1 second then refresh
        }
        
        return {
          ...prevData,
          timeRemaining
        };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [data]);

  const loadBannerData = async () => {
    try {
      setLoading(true);
      
      // Get customer data
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id, plan_id')
        .eq('user_id', userId)
        .single();

      if (customerError) throw customerError;

      // Get billing plan scan frequency
      let scanFrequencyMinutes = 720; // Default: 12 hours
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

      // Get articles for pipeline stats
      const { data: articles } = await supabase
        .from('articles')
        .select('workflow_stage, status, created_at')
        .eq('user_id', userId);

      // Get article previews
      const { data: previews } = await supabase
        .from('article_previews')
        .select('status, created_at')
        .eq('user_id', userId);

      // Get YouTube channels with cron job data
      const { data: youtubeChannels } = await supabase
        .from('youtube_channels')
        .select('*')
        .eq('user_id', userId);

      // Get system config
      const { data: systemConfig } = await supabase
        .from('system_config')
        .select('*')
        .order('id', { ascending: false })
        .limit(1)
        .single();

      // Process pipeline stats
      const pipelineStats = {
        awaitingReview: articles?.filter(a => a.workflow_stage === 'new_suggestions').length || 0,
        generationStage: articles?.filter(a => a.workflow_stage === 'queued_for_generation' || a.workflow_stage === 'generating').length || 0,
        finalApproval: articles?.filter(a => a.workflow_stage === 'awaiting_final_approval').length || 0,
        publishingQueue: articles?.filter(a => a.workflow_stage === 'publishing' || a.workflow_stage === 'queued_for_publishing').length || 0,
        recentlyPublished: articles?.filter(a => a.status === 'published' && new Date(a.created_at) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).length || 0
      };

      const inProgress = pipelineStats.awaitingReview + pipelineStats.generationStage + pipelineStats.finalApproval + pipelineStats.publishingQueue;

      // Process channel stats
      const activeChannels = youtubeChannels?.filter(channel => 
        channel.monitoring_status === 'active' || 
        (channel.updated_at && new Date(channel.updated_at) > new Date(Date.now() - 24 * 60 * 60 * 1000)) ||
        channel.last_video_processed
      ).length || 0;

      const totalChannels = youtubeChannels?.length || 0;

      // Get real cron job queue status
      const getNextScanFromCronQueue = () => {
        if (!youtubeChannels || youtubeChannels.length === 0) {
          return null;
        }

        // Get active channels with scan priority
        const activeChannelsWithPriority = youtubeChannels
          .filter(channel => channel.active_status)
          .map(channel => {
            const scanPriority = (channel as any).scan_priority || 'MEDIUM';
            const priorityMinutes = {
              'HIGH': 15,
              'MEDIUM': 30,
              'LOW': 60
            }[scanPriority] || 30;

            // Calculate next scan based on last scan + priority interval
            const lastScan = (channel as any).last_scan_at ? new Date((channel as any).last_scan_at) : null;
            const nextScan = lastScan 
              ? new Date(lastScan.getTime() + (priorityMinutes * 60 * 1000))
              : new Date(Date.now() + (priorityMinutes * 60 * 1000));

            return {
              channel: channel.channel_name,
              priority: scanPriority,
              priorityMinutes,
              lastScannedAt: lastScan,
              nextScanAt: nextScan,
              isScanning: (channel as any).is_scanning || false
            };
          })
          .sort((a, b) => a.nextScanAt.getTime() - b.nextScanAt.getTime());

        return activeChannelsWithPriority.length > 0 ? activeChannelsWithPriority[0] : null;
      };

      // Get the actual next scan from cron job queue
      const cronQueueData = getNextScanFromCronQueue();
      let nextScanTime: Date | null = null;
      let timeRemaining = 0;

      if (cronQueueData) {
        // Use the real cron job queue data
        nextScanTime = cronQueueData.nextScanAt;
        timeRemaining = Math.max(0, nextScanTime.getTime() - currentTime.getTime());
      } else {
        // Fallback to frequency-based calculation
        const lastScanTime = youtubeChannels
          ?.filter(channel => channel.last_checked_at)
          .sort((a, b) => new Date(b.last_checked_at!).getTime() - new Date(a.last_checked_at!).getTime())[0]?.last_checked_at;

        if (lastScanTime) {
          const lastScan = new Date(lastScanTime);
          nextScanTime = new Date(lastScan.getTime() + (scanFrequencyMinutes * 60 * 1000));
          
          if (nextScanTime <= currentTime) {
            nextScanTime = new Date(currentTime.getTime() + (scanFrequencyMinutes * 60 * 1000));
          }
        } else {
          nextScanTime = new Date(currentTime.getTime() + (scanFrequencyMinutes * 60 * 1000));
        }
        timeRemaining = Math.max(0, nextScanTime.getTime() - currentTime.getTime());
      }

      // Log scan frequency for debugging
      if (isDebugUser) {
        const channelsWithNextScan = youtubeChannels?.filter(channel => channel.next_scan_at && channel.active_status) || [];
        const earliestNextScan = channelsWithNextScan.sort((a, b) => 
          new Date(a.next_scan_at!).getTime() - new Date(b.next_scan_at!).getTime()
        )[0]?.next_scan_at;

        console.log('🔍 DEBUG USER - Real Cron Job Queue Analysis:', {
          scanFrequencyMinutes,
          userPlan: customer.plan_id ? 'custom' : 'default',
          totalChannels: youtubeChannels?.length || 0,
          activeChannels: youtubeChannels?.filter(ch => ch.active_status).length || 0,
          cronQueueData: cronQueueData ? {
            channel: cronQueueData.channel,
            priority: cronQueueData.priority,
            priorityMinutes: cronQueueData.priorityMinutes,
            lastScannedAt: cronQueueData.lastScannedAt?.toISOString(),
            nextScanAt: cronQueueData.nextScanAt.toISOString(),
            isScanning: cronQueueData.isScanning
          } : null,
          nextScanTime: nextScanTime?.toISOString(),
          timeRemaining: formatTime(timeRemaining),
          currentTime: currentTime.toISOString(),
          cronJobQueue: youtubeChannels?.filter(ch => ch.active_status).map(ch => ({
            channel: ch.channel_name,
            priority: (ch as any).scan_priority || 'MEDIUM',
            lastScannedAt: (ch as any).last_scan_at,
            isScanning: (ch as any).is_scanning
          })) || []
        });
      }

      // Calculate usage stats
      const totalArticles = articles?.length || 0;
      const articlesThisMonth = articles?.filter(a => 
        new Date(a.created_at) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      ).length || 0;
      const successRate = totalArticles > 0 ? Math.round((pipelineStats.recentlyPublished / totalArticles) * 100) : 0;

      // Determine system status - only show warnings to debug user
      const lastCheck = systemConfig?.last_global_check ? new Date(systemConfig.last_global_check) : new Date();
      const timeSinceLastCheck = currentTime.getTime() - lastCheck.getTime();
      const isStale = timeSinceLastCheck > 10 * 60 * 1000; // 10 minutes

      // Only show warning status to debug user, others always see healthy
      const systemStatus = isDebugUser && isStale ? 'warning' : 'healthy';

      if (isDebugUser) {
        const lastScanTime = youtubeChannels
          ?.filter(channel => channel.last_checked_at)
          .sort((a, b) => new Date(b.last_checked_at!).getTime() - new Date(a.last_checked_at!).getTime())[0]?.last_checked_at;

        console.log('🔍 DEBUG USER - UnifiedDataBanner: Updated scan data:', {
          lastScanTime,
          nextScanTime: nextScanTime?.toISOString(),
          timeRemaining: formatTime(timeRemaining),
          scanFrequencyMinutes,
          currentTime: currentTime.toISOString(),
          isStale,
          timeSinceLastCheck: Math.floor(timeSinceLastCheck / 1000 / 60) + ' minutes ago'
        });

        console.log('🔍 DEBUG USER - UnifiedDataBanner: Pipeline stats:', {
          newSuggestions: pipelineStats.awaitingReview,
          generationStage: pipelineStats.generationStage,
          finalApproval: pipelineStats.finalApproval,
          publishingQueue: pipelineStats.publishingQueue,
          totalArticles: articles?.length || 0,
          articlesWithStages: articles?.map(a => ({ id: (a as any).id, stage: a.workflow_stage })) || []
        });

        console.log('🔍 DEBUG USER - System Status Details:', {
          systemStatus,
          lastCheck: lastCheck.toISOString(),
          isDebugUser,
          userEmail: user?.email
        });
      }

      setData({
        systemStatus,
        lastCheck: lastCheck.toISOString(),
        inProgress,
        ...pipelineStats,
        activeChannels,
        totalChannels,
        scanFrequencyMinutes,
        nextScanTime,
        timeRemaining,
        totalArticles,
        articlesThisMonth,
        successRate
      });

    } catch (error) {
      console.error('Error loading banner data:', error);
      // Set default data on error to prevent loading state from getting stuck
      setData({
        systemStatus: 'healthy',
        lastCheck: new Date().toISOString(),
        inProgress: 0,
        awaitingReview: 0,
        generationStage: 0,
        finalApproval: 0,
        publishingQueue: 0,
        recentlyPublished: 0,
        activeChannels: 0,
        totalChannels: 0,
        scanFrequencyMinutes: 720,
        nextScanTime: new Date(Date.now() + 12 * 60 * 60 * 1000),
        timeRemaining: 12 * 60 * 60 * 1000,
        totalArticles: 0,
        articlesThisMonth: 0,
        successRate: 0
      });
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (ms: number) => {
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((ms % (1000 * 60)) / 1000);

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds}s`;
    } else {
      return `${seconds}s`;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-400" />;
      case 'error':
        return <Activity className="w-4 h-4 text-red-400" />;
      default:
        return <Activity className="w-4 h-4 text-gray-400" />;
    }
  };

  if (loading) {
    return (
      <Card className="bg-gradient-to-r from-slate-800/90 to-slate-900/90 backdrop-blur-md border-slate-700/50">
        <CardContent className="p-4">
          <div className="flex items-center justify-center">
            <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mr-2" />
            <span className="text-sm text-gray-300">Loading system data...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    // Return a minimal banner instead of null to prevent disappearing
    return (
      <Card className="bg-gradient-to-r from-slate-800/90 to-slate-900/90 backdrop-blur-md border-slate-700/50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-400" />
                <span className="text-sm font-medium text-white">
                  System Ready
                </span>
              </div>
            </div>
            
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-400" />
                <span className="text-sm text-white">
                  0 New Suggestions
                </span>
              </div>
              
              <div className="flex items-center gap-2">
                <Youtube className="w-4 h-4 text-red-400" />
                <span className="text-sm text-white">
                  0/0 Channels Active
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gradient-to-r from-slate-800/90 to-slate-900/90 backdrop-blur-md border-slate-700/50">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          {/* System Status */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              {getStatusIcon(data.systemStatus)}
              <span className="text-sm font-medium text-white">
                {data.systemStatus === 'healthy' ? 'All Systems Operational' : 
                 data.systemStatus === 'warning' ? 'Minor Issues Detected' : 
                 'System Issues Detected'}
              </span>
              {isDebugUser && (
                <span className="text-xs text-yellow-400 bg-yellow-400/10 px-2 py-1 rounded">
                  DEBUG MODE
                </span>
              )}
            </div>
          </div>

          {/* Pipeline Stats */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-400" />
              <span className="text-sm text-white">
                {data.awaitingReview} New Suggestions
              </span>
            </div>
            
            <div className="flex items-center gap-2">
              <Youtube className="w-4 h-4 text-red-400" />
              <span className="text-sm text-white">
                {data.activeChannels}/{data.totalChannels} Channels Active
              </span>
            </div>

            {data.totalArticles > 0 && (
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-green-400" />
                <span className="text-sm text-white">
                  {data.totalArticles} Articles • {data.successRate}% Success
                </span>
              </div>
            )}
          </div>

          {/* Scan Countdown */}
          {showScanCountdown && data.nextScanTime && (
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-purple-400" />
              <span className="text-sm text-white font-mono">
                Next Scan: {formatTime(data.timeRemaining)}
              </span>
              <span className="text-xs text-gray-400">
                (New Suggestions)
              </span>
              <button 
                onClick={loadBannerData}
                className="ml-2 p-1 hover:bg-gray-700/50 rounded transition-colors"
                title="Refresh scan data"
              >
                <RefreshCw className="w-3 h-3 text-gray-400 hover:text-white" />
              </button>
              
              {/* Manual Scan Trigger - Only for debug user */}
              {isDebugUser && (
                <button 
                  onClick={async () => {
                    try {
                      console.log('🔍 DEBUG USER - Triggering manual scan...');
                      const { error } = await supabase.functions.invoke('cron-youtube-scan', {
                        body: { manual: true, userId: user?.id }
                      });
                      
                      if (error) {
                        console.error('Manual scan error:', error);
                      } else {
                        console.log('✅ Manual scan triggered successfully');
                        // Refresh data after a short delay
                        setTimeout(() => {
                          loadBannerData();
                        }, 2000);
                      }
                    } catch (error) {
                      console.error('Manual scan error:', error);
                    }
                  }}
                  className="ml-2 p-1 hover:bg-blue-700/50 rounded transition-colors"
                  title="Trigger scan now (Debug)"
                >
                  <Zap className="w-3 h-3 text-blue-400 hover:text-blue-300" />
                </button>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default UnifiedDataBanner; 