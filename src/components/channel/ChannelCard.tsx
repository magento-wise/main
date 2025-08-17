import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Youtube, Trash2, ExternalLink, Users, Video, History, Clock, CheckCircle, AlertTriangle, Loader2, RefreshCcw, XCircle, Lightbulb, Zap, Info, RefreshCw, Database } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { ProcessingConfirmModal } from './ProcessingConfirmModal';
import { DuplicateProcessingModal } from './DuplicateProcessingModal';
import UnprocessedVideosTracker from './UnprocessedVideosTracker';
interface ProcessingStatus {
  lastRange: string;
  lastProcessedAt: string;
  videosProcessed: number;
  status: 'completed' | 'failed' | 'processing' | 'idle';
  errorMessage?: string;
}

interface ProcessingHistoryItem {
  id: string;
  time_range: string;
  time_range_label: string;
  videos_processed: number;
  status: 'completed' | 'failed' | 'processing';
  processing_completed_at?: string;
  error_message?: string;
  created_at: string;
  updated_at: string;
}

interface TimeRangeOption {
  value: string;
  label: string;
  days: number;
  isProcessed: boolean;
  videosProcessed?: number;
  totalVideos?: number;
  lastProcessedAt?: string;
}

interface YouTubeChannel {
  id: string;
  channel_url: string;
  channel_name: string;
  channel_id: string;
  subscriber_count: number;
  active_status: boolean;
  articles_generated: number;
  created_at: string;
  video_count?: number;
  avatar_url?: string;
  channel_title?: string;
  avatar_extracted_at?: string;
  processed_videos_count?: number;
  last_processed_at?: string;
  user_id: string;
  processing_status?: ProcessingStatus;
  metadata?: {
    historical_processing?: {
      status: 'pending' | 'processing' | 'completed' | 'failed';
      requested: boolean;
      requested_at: string;
      requested_by: string;
      target_months: number;
      processed_videos: number;
      total_videos: number;
      started_at?: string;
      completed_at?: string;
      error?: string;
    };
  };
}
interface ChannelCardProps {
  channel: YouTubeChannel;
  onToggle: (channelId: string, active: boolean) => void;
  onRemove: (channelId: string) => void;
  onChannelsUpdated?: () => void;
}
const ChannelCard = ({
  channel,
  onToggle,
  onRemove,
  onChannelsUpdated
}: ChannelCardProps) => {
  const { user } = useAuth();
  const [selectedTimeRange, setSelectedTimeRange] = useState('1month');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processedCount, setProcessedCount] = useState(0);
  const [videoCount, setVideoCount] = useState(0);
  const [estimatedVideos, setEstimatedVideos] = useState(0);
  const [filterableVideos, setFilterableVideos] = useState(0);
  const [videoCountsByRange, setVideoCountsByRange] = useState<{[key: string]: number}>({});
  const [processingProgress, setProcessingProgress] = useState(0);
  const [durationSettings, setDurationSettings] = useState({
    min_duration_seconds: 480, // 8 minutes default
    max_duration_seconds: 7200, // 2 hours default
    exclude_shorts: false,
    shorts_max_duration_seconds: 60
  });

  // Load duration settings
  useEffect(() => {
    const loadDurationSettings = async () => {
      try {
        const { data, error } = await supabase
          .from('youtube_duration_settings')
          .select('*')
          .limit(1)
          .single();
        
        if (data && !error) {
          setDurationSettings({
            min_duration_seconds: data.min_duration_seconds || 480,
            max_duration_seconds: data.max_duration_seconds || 7200,
            exclude_shorts: data.exclude_shorts || false,
            shorts_max_duration_seconds: data.shorts_max_duration_seconds || 60
          });
        }
      } catch (error) {
        console.error('Error loading duration settings:', error);
      }
    };

    loadDurationSettings();
  }, []);
  const [processingStatus, setProcessingStatus] = useState<ProcessingStatus | null>(
    channel.processing_status || null
  );
  const [processingHistory, setProcessingHistory] = useState<ProcessingHistoryItem[]>([]);
  const [timeRangeOptions, setTimeRangeOptions] = useState<TimeRangeOption[]>([]);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [pendingProcessing, setPendingProcessing] = useState<{
    videoCount: number;
    timeRangeLabel: string;
  } | null>(null);
  const [duplicateProcessingInfo, setDuplicateProcessingInfo] = useState<{
    timeRangeLabel: string;
    lastProcessedAt: string;
    videosProcessed: number;
  } | null>(null);

  // Load processed videos count, user preferences, and processing history
  useEffect(() => {
    loadProcessedVideosCount();
    loadUserPreferences();
    loadProcessingHistory();
            // Individual refresh removed - use Sync Channels button instead
    estimateVideoCount(); // Add video count estimation
  }, [channel.id, user?.id]);

  // Estimate video count when time range changes
  useEffect(() => {
    estimateVideoCount();
  }, [selectedTimeRange]);

  // Re-estimate video count when duration settings change
  useEffect(() => {
    estimateVideoCount();
  }, [durationSettings.exclude_shorts, durationSettings.min_duration_seconds, durationSettings.max_duration_seconds]);

  // Fetch video counts for all ranges when component mounts
  useEffect(() => {
    if (user?.id && channel.channel_id) {
      fetchVideoCountsForAllRanges();
    }
  }, [user?.id, channel.channel_id]);

  // Individual refresh functionality removed - use Sync Channels button instead

  const getRecentVideoCount = async (days: number) => {
    if (!channel.channel_id) return 0;
    
    try {
      console.log(`🔍 Getting real video count for channel ${channel.channel_name} (${days} days)`);
      
      // Use the new database function to get REAL video count based on upload dates
      const { data: videoStats, error } = await supabase.rpc('get_video_count_with_fallback', {
        p_channel_id: channel.channel_id,
        p_user_id: channel.user_id,
        p_days: days
      });

      if (error) {
        console.error(`❌ Error getting video count for ${channel.channel_name}:`, error);
        return 0;
      }

      if (!videoStats) {
        console.log(`📊 No video stats found for ${channel.channel_name}`);
        return 0;
      }

      console.log(`✅ Real video stats for ${channel.channel_name}:`, videoStats);
      
      // Return the actual filtered video count (excluding shorts)
      const realCount = videoStats.filtered_videos || videoStats.total_videos || 0;
      
      console.log(`📊 Channel ${channel.channel_name}: ${realCount} real videos for ${days} days`);
      
      return realCount;
    } catch (error) {
      console.error(`❌ Error getting recent video count for ${channel.channel_name}:`, error);
      return 0;
    }
  };

  const fetchVideoCountsForAllRanges = async () => {
    if (!channel.channel_id || !user?.id) return;
    
    try {
      console.log(`🔍 Fetching video counts for all time ranges for ${channel.channel_name}`);
      
      const timeRanges = [
        { key: '1week', days: 7 },
        { key: '1month', days: 30 },
        { key: '3months', days: 90 },
        { key: '6months', days: 180 },
        { key: '1year', days: 365 },
        { key: 'all', days: 3650 } // ~10 years for "all time"
      ];
      
      const counts: {[key: string]: number} = {};
      
      for (const range of timeRanges) {
        try {
          const { data: videoStats, error } = await supabase.rpc('get_video_count_with_fallback', {
            p_channel_id: channel.channel_id,
            p_user_id: user.id,
            p_days: range.days
          });

          if (error) {
            console.error(`❌ Error getting video count for ${range.key}:`, error);
            counts[range.key] = 0;
          } else if (videoStats) {
            const realCount = videoStats.filtered_videos || videoStats.total_videos || 0;
            counts[range.key] = realCount;
            console.log(`📊 ${range.key}: ${realCount} videos`);
          } else {
            counts[range.key] = 0;
          }
        } catch (error) {
          console.error(`❌ Error fetching ${range.key} count:`, error);
          counts[range.key] = 0;
        }
      }
      
      setVideoCountsByRange(counts);
      console.log(`✅ Video counts for all ranges:`, counts);
      
    } catch (error) {
      console.error(`❌ Error fetching video counts for all ranges:`, error);
    }
  };

  const loadProcessedVideosCount = async () => {
    try {
      const { count, error } = await supabase
        .from('article_previews')
        .select('*', { count: 'exact', head: true })
        .eq('channel_name', channel.channel_name);

      if (!error) {
        setProcessedCount(count || 0);
      }
    } catch (error) {
      console.error('Error loading processed videos count:', error);
    }
  };

  const loadUserPreferences = async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('channel_preferences')
        .select('historical_processing_time_range')
        .eq('user_id', user.id)
        .eq('channel_id', channel.channel_id)
        .maybeSingle();

      if (data && !error) {
        setSelectedTimeRange(data.historical_processing_time_range);
      }
    } catch (error) {
      console.error('Error loading user preferences:', error);
    }
  };

  const loadProcessingHistory = async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('historical_processing_log')
        .select('*')
        .eq('user_id', user.id)
        .eq('channel_id', channel.channel_id)
        .order('created_at', { ascending: false });

      if (data && !error) {
        const typedData = data.map(item => ({
          ...item,
          status: item.status as 'completed' | 'failed' | 'processing'
        }));
        setProcessingHistory(typedData);
        updateTimeRangeOptions(typedData);
      }
    } catch (error) {
      console.error('Error loading processing history:', error);
    }
  };

  const updateTimeRangeOptions = (history: ProcessingHistoryItem[]) => {
    const baseOptions = [
      { value: '1week', label: 'Last Week', days: 7 },
      { value: '1month', label: 'Last Month', days: 30 },
      { value: '3months', label: 'Last 3 Months', days: 90 },
      { value: '6months', label: 'Last 6 Months', days: 180 },
      { value: '1year', label: 'Last Year', days: 365 },
      { value: 'all', label: 'All Time', days: 0 }
    ];

    const optionsWithStatus = baseOptions.map(option => {
      const historyItem = history.find(h => h.time_range === option.value && h.status === 'completed');
      
      // Estimate total videos for this time range based on channel data
      let estimatedTotalVideos = 0;
      if (channel.video_count && channel.subscriber_count) {
        const totalVideos = channel.video_count;
        const subscriberCount = channel.subscriber_count;
        
        // Calculate posting frequency based on channel size
        let postingFrequency = 0;
        if (subscriberCount > 1000000) {
          postingFrequency = 0.15; // 15% of total videos in recent period
        } else if (subscriberCount > 100000) {
          postingFrequency = 0.12; // 12% of total videos in recent period
        } else if (subscriberCount > 10000) {
          postingFrequency = 0.08; // 8% of total videos in recent period
        } else {
          postingFrequency = 0.05; // 5% of total videos in recent period
        }
        
        // Adjust for time period
        let timeMultiplier = 1;
        if (option.days <= 7) {
          timeMultiplier = 0.25; // Last Week - 25% of monthly rate
        } else if (option.days <= 30) {
          timeMultiplier = 1; // Last Month - full rate
        } else if (option.days <= 90) {
          timeMultiplier = 2.5; // Last 3 Months - 2.5x monthly rate
        } else if (option.days <= 180) {
          timeMultiplier = 6; // Last 6 Months - 6x monthly rate
        } else if (option.days <= 365) {
          timeMultiplier = 12; // Last Year - 12x monthly rate
        } else {
          timeMultiplier = 24; // All Time - 24x monthly rate
        }
        
        estimatedTotalVideos = Math.round(totalVideos * postingFrequency * timeMultiplier);
        estimatedTotalVideos = Math.max(1, Math.min(estimatedTotalVideos, 1000)); // Cap at 1000
      }
      
      return {
        ...option,
        isProcessed: !!historyItem,
        videosProcessed: historyItem?.videos_processed || 0,
        totalVideos: estimatedTotalVideos,
        lastProcessedAt: historyItem?.processing_completed_at
      };
    });

    setTimeRangeOptions(optionsWithStatus);
  };

  const getCurrentProcessingStatus = () => {
    if (!processingHistory.length) return null;
    
    const sortedHistory = processingHistory.sort((a, b) => {
      const dateA = a.created_at ? new Date(a.created_at) : new Date(0);
      const dateB = b.created_at ? new Date(b.created_at) : new Date(0);
      return dateB.getTime() - dateA.getTime();
    });
    
    const lastProcessed = sortedHistory.find(h => h.status === 'completed');
    const currentProcessing = sortedHistory.find(h => h.status === 'processing');
    
    if (currentProcessing) {
      return {
        type: 'processing',
        label: `Processing: ${currentProcessing.time_range_label}...`,
        timeRange: currentProcessing.time_range_label
      };
    }
    
    if (lastProcessed) {
      return {
        type: 'completed',
        label: `Already Processed: ${lastProcessed.time_range_label}`,
        timeRange: lastProcessed.time_range_label,
        videosProcessed: lastProcessed.videos_processed,
        processedAt: lastProcessed.processing_completed_at
      };
    }
    
    return {
      type: 'never',
      label: 'Never Processed',
      timeRange: null
    };
  };

  const getSuggestedNextRange = () => {
    if (!timeRangeOptions.length) return null;
    
    const processedRanges = timeRangeOptions.filter(opt => opt.isProcessed);
    if (!processedRanges.length) return timeRangeOptions[0]; // Suggest first if none processed
    
    // Find the largest processed range and suggest the next logical step
    const largestProcessed = processedRanges.reduce((largest, current) => 
      current.days > largest.days ? current : largest
    );
    
    const nextRangeIndex = timeRangeOptions.findIndex(opt => opt.value === largestProcessed.value) + 1;
    return nextRangeIndex < timeRangeOptions.length ? timeRangeOptions[nextRangeIndex] : null;
  };

  const saveUserPreferences = async (timeRange: string) => {
    if (!user?.id) return;

    try {
      console.log('🔧 Saving user preferences:', { 
        user_id: user.id, 
        channel_id: channel.channel_id, 
        timeRange 
      });

      const { error } = await supabase
        .from('channel_preferences')
        .upsert({
          user_id: user.id,
          channel_id: channel.channel_id,
          historical_processing_time_range: timeRange
        }, {
          onConflict: 'user_id,channel_id'
        });

      if (error) {
        console.error('❌ Error saving user preferences:', error);
        toast({
          title: "Error saving preferences",
          description: "Failed to save your channel preferences. Please try again.",
          variant: "destructive"
        });
      } else {
        console.log('✅ User preferences saved successfully');
      }
    } catch (error) {
      console.error('❌ Error saving user preferences:', error);
      toast({
        title: "Error saving preferences", 
        description: "Failed to save your channel preferences. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleTimeRangeChange = (newTimeRange: string) => {
    setSelectedTimeRange(newTimeRange);
    saveUserPreferences(newTimeRange);
    
    // Reset processing status if user changes time range
    if (processingStatus && processingStatus.lastRange !== getTimeRangeLabel(newTimeRange)) {
      setProcessingStatus(null);
    }
    
    // Recalculate estimated video count for the new time range
    estimateVideoCount();
  };

  const getTimeRangeLabel = (range: string) => {
    switch (range) {
      case '1week': return 'Last Week';
      case '1month': return 'Last Month';
      case '3months': return 'Last 3 Months';
      case '6months': return 'Last 6 Months';
      case '1year': return 'Last Year';
      case 'all': return 'All Time';
      default: return 'Last 6 Months';
    }
  };

  const getTimeRangeDays = (range: string) => {
    switch (range) {
      case '1week': return 7;
      case '1month': return 30;
      case '3months': return 90;
      case '6months': return 180;
      case '1year': return 365;
      case 'all': return 0; // 0 means all time
      default: return 180;
    }
  };

  const estimateVideoCount = async () => {
    if (!user?.id || !channel.channel_id) return;
    
    try {
      const days = getTimeRangeDays(selectedTimeRange);
      
      // Load current duration settings from the system
      try {
        const { data: durationSettings, error: settingsError } = await supabase
          .from('youtube_duration_settings')
          .select('*')
          .limit(1)
          .single();

        if (settingsError) {
          console.error('Error loading duration settings:', settingsError);
          // Fallback to system_controls table
          const { data: systemSettings, error: systemError } = await supabase
            .from('system_controls')
            .select('setting_key, setting_value')
            .in('setting_key', [
              'youtube_min_duration_seconds',
              'youtube_shorts_max_duration_seconds',
              'youtube_max_duration_seconds',
              'youtube_exclude_shorts'
            ]);

          if (systemError) {
            console.error('Error loading system settings:', systemError);
            // Use default settings if both tables fail
            setDurationSettings({
              min_duration_seconds: 240,
              max_duration_seconds: 7200,
              exclude_shorts: false,
              shorts_max_duration_seconds: 60
            });
            return;
          }

          // Parse system settings
          const settingsMap: any = {};
          systemSettings?.forEach(item => {
            if (item.setting_key === 'youtube_exclude_shorts') {
              settingsMap[item.setting_key] = String(item.setting_value) === 'true';
            } else {
              settingsMap[item.setting_key] = parseInt(String(item.setting_value));
            }
          });

          // Update duration settings with system values
          setDurationSettings({
            min_duration_seconds: settingsMap.youtube_min_duration_seconds || 240,
            max_duration_seconds: settingsMap.youtube_max_duration_seconds || 7200,
            exclude_shorts: settingsMap.youtube_exclude_shorts || false,
            shorts_max_duration_seconds: settingsMap.youtube_shorts_max_duration_seconds || 60
          });
        } else {
          // Use settings from youtube_duration_settings table
          setDurationSettings({
            min_duration_seconds: durationSettings.min_duration_seconds,
            max_duration_seconds: durationSettings.max_duration_seconds,
            exclude_shorts: durationSettings.exclude_shorts,
            shorts_max_duration_seconds: durationSettings.shorts_max_duration_seconds
          });
        }
      } catch (error) {
        console.error('Error loading duration settings:', error);
        // Use default settings if all else fails
        setDurationSettings({
          min_duration_seconds: 240,
          max_duration_seconds: 7200,
          exclude_shorts: false,
          shorts_max_duration_seconds: 60
        });
      }

      // First, try to get cached data
      const cachedData = await getCachedVideoData(channel.channel_id, days);
      if (cachedData && cachedData.length > 0) {
        console.log('✅ Using cached video data:', cachedData.length, 'videos');
        
        // Apply duration filtering to cached data
        const filteredData = applyDurationFiltering(cachedData, durationSettings);
        
        setEstimatedVideos(filteredData.length);
        setFilterableVideos(filteredData.length);
        
        console.log('📊 Cached data results:', {
          channel: channel.channel_name,
          timeRange: selectedTimeRange,
          totalVideos: cachedData.length,
          filteredVideos: filteredData.length,
          settings: durationSettings
        });
        
        return;
      }

      // Use the new database function for ALL channels with upload date filtering
      console.log('🔍 Using database function for video count:', channel.channel_id, 'time range:', selectedTimeRange);
      
      const { data: videoStats, error: videoError } = await supabase.rpc('get_video_count_with_fallback', {
        p_channel_id: channel.channel_id,
        p_user_id: user.id,
        p_days: days
      });

      if (videoError) {
        console.error(`Channel ${channel.channel_name}: Error fetching video data:`, videoError);
        // Use channel-specific fallback estimation
        const fallbackCount = await getRecentVideoCount(days);
        setEstimatedVideos(fallbackCount);
        setFilterableVideos(Math.round(fallbackCount * 0.7)); // Estimate 70% meet criteria
        console.log(`Channel ${channel.channel_name}: Using fallback estimation: ${fallbackCount} videos`);
        return;
      }

      if (videoStats) {
        const totalVideos = videoStats.total_videos || 0;
        const filteredVideos = videoStats.filtered_videos || 0;
        const shortsCount = videoStats.shorts_count || 0;
        const regularVideos = videoStats.regular_videos || 0;

        console.log('📊 Database video stats received:', {
          channel: channel.channel_name,
          timeRange: selectedTimeRange,
          totalVideos,
          filteredVideos,
          shortsCount,
          regularVideos,
          message: videoStats.message
        });

        // If the database function returns 0 videos, provide a reasonable fallback estimate
        let estimatedCount = filteredVideos;
        
        console.log(`📊 Debug video count for ${channel.channel_name}:`, {
          timeRange: selectedTimeRange,
          days,
          filteredVideos,
          totalVideos,
          channelVideoCount: channel.video_count,
          subscriberCount: channel.subscriber_count,
          willUseFallback: filteredVideos === 0
        });
        
        if (filteredVideos === 0) {
          // Provide a fallback estimate based on channel activity or reasonable defaults
          const channelSize = channel.video_count || 100; // Default to 100 if unknown
          const subscriberCount = channel.subscriber_count || 1000; // Default to 1K if unknown
          
          // Estimate posting frequency based on channel size
          let weeklyPostingRate = 1; // Default 1 video per week
          if (subscriberCount > 1000000) {
            weeklyPostingRate = 3; // Large channels: ~3 videos per week
          } else if (subscriberCount > 100000) {
            weeklyPostingRate = 2; // Medium channels: ~2 videos per week
          } else if (subscriberCount > 10000) {
            weeklyPostingRate = 1.5; // Small channels: ~1.5 videos per week
          }
          
          // Calculate estimate for the time range
          const weeks = Math.ceil(days / 7);
          const rawEstimate = Math.round(weeklyPostingRate * weeks);
          
          // Cap the estimate to reasonable bounds, but ensure minimum of 1
          estimatedCount = Math.max(1, Math.min(rawEstimate, Math.floor(channelSize * 0.1), 50));
          
          console.log(`📊 Using fallback estimate for ${channel.channel_name}:`, {
            timeRange: selectedTimeRange,
            days,
            weeks,
            weeklyPostingRate,
            rawEstimate,
            finalEstimate: estimatedCount,
            channelSize,
            subscriberCount,
            reason: 'Database function returned 0 - using intelligent fallback'
          });
        }

        setEstimatedVideos(estimatedCount);
        setFilterableVideos(estimatedCount);

        // Show detailed stats
        if (totalVideos > 0) {
          console.log(`📊 Channel: ${channel.channel_name}`);
          console.log(`📊 Time Range: ${getTimeRangeLabel(selectedTimeRange)}`);
          console.log(`📊 Total Videos: ${totalVideos}`);
          console.log(`📊 Shorts Excluded: ${shortsCount}`);
          console.log(`📊 Regular Videos: ${regularVideos}`);
          console.log(`📊 Final Count: ${filteredVideos}`);
        }
      } else {
        // No data available, use fallback
        console.log(`Channel ${channel.channel_name}: No video data available, using fallback estimation`);
        const fallbackCount = await getRecentVideoCount(days);
        setEstimatedVideos(fallbackCount);
        setFilterableVideos(Math.round(fallbackCount * 0.7));
        console.log(`Channel ${channel.channel_name}: Fallback estimation: ${fallbackCount} videos`);
      }

    } catch (error) {
      console.error('Error estimating video count:', error);
      // Set safe fallback values
      setEstimatedVideos(0);
      setFilterableVideos(0);
    }
  };

  const getCachedVideoData = async (channelId: string, days: number) => {
    try {
      // Use article_previews table instead of youtube_videos (which doesn't exist)
      const { data: cachedVideos, error: cacheError } = await supabase
        .from('article_previews')
        .select('*')
        .eq('channel_name', channel.channel_name)
        .gte('created_at', new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false });

      if (cacheError) {
        console.error('Error querying cache:', cacheError);
        return [];
      }

      if (!cachedVideos || cachedVideos.length === 0) {
        return [];
      }

      return cachedVideos;
    } catch (error) {
      console.error('Error getting cached video data:', error);
      return [];
    }
  };

  const applyDurationFiltering = (videos: any[], settings: any) => {
    if (!settings) return videos;

    return videos.filter(video => {
      const durationInSeconds = parseDuration(video.duration);
      
      // Apply minimum duration filter
      if (durationInSeconds < settings.min_duration_seconds) {
        return false;
      }
      
      // Apply maximum duration filter
      if (settings.max_duration_seconds > 0 && durationInSeconds > settings.max_duration_seconds) {
        return false;
      }
      
      // Apply shorts exclusion
      if (settings.exclude_shorts && durationInSeconds <= settings.shorts_max_duration_seconds) {
        return false;
      }
      
      return true;
    });
  };

  const parseDuration = (duration: string): number => {
    const matches = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!matches) return 0;
    
    const hours = parseInt(matches[1] || '0', 10);
    const minutes = parseInt(matches[2] || '0', 10);
    const seconds = parseInt(matches[3] || '0', 10);
    
    return hours * 3600 + minutes * 60 + seconds;
  };

  const checkForDuplicateProcessing = async (timeRange: string) => {
    if (!user?.id) return null;

    try {
      const { data, error } = await supabase
        .from('historical_processing_log')
        .select('*')
        .eq('user_id', user.id)
        .eq('channel_id', channel.channel_id)
        .eq('time_range', timeRange)
        .eq('status', 'completed')
        .order('processing_completed_at', { ascending: false })
        .limit(1);

      if (error) {
        console.error('Error checking for duplicate processing:', error);
        return null;
      }

      return data && data.length > 0 ? data[0] : null;
    } catch (error) {
      console.error('Error checking for duplicate processing:', error);
      return null;
    }
  };

  const handleProcessHistoricalVideos = async () => {
    const days = getTimeRangeDays(selectedTimeRange);
    const timeRangeLabel = getTimeRangeLabel(selectedTimeRange);
    
    // Always allow processing - the actual video count will be determined by the YouTube API
    console.log(`🔄 Starting historical processing for ${channel.channel_name}:`, {
      timeRange: selectedTimeRange,
      days,
      estimatedVideos,
      message: 'Processing will use real YouTube data regardless of estimate'
    });

    // Check for duplicate processing first
    const existingProcessing = await checkForDuplicateProcessing(selectedTimeRange);
    if (existingProcessing) {
      // Show duplicate processing modal
      setDuplicateProcessingInfo({
        timeRangeLabel,
        lastProcessedAt: existingProcessing.processing_completed_at || existingProcessing.created_at,
        videosProcessed: existingProcessing.videos_processed
      });
      setShowDuplicateModal(true);
      return;
    }

    // Show confirmation modal - use estimated count or default message for unknown counts
    const displayCount = Math.max(1, filterableVideos > 0 ? filterableVideos : estimatedVideos);
    setPendingProcessing({
      videoCount: displayCount,
      timeRangeLabel
    });
    setShowConfirmModal(true);
  };

  const handleConfirmProcessing = async () => {
    if (!pendingProcessing) return;
    
    setShowConfirmModal(false);
    setIsProcessing(true);
    setProcessingProgress(0);

    const days = getTimeRangeDays(selectedTimeRange);
    const timeRangeLabel = getTimeRangeLabel(selectedTimeRange);

    // Retry mechanism with exponential backoff
    const maxRetries = 3;
    let retryCount = 0;
    let lastError: any = null;

    while (retryCount < maxRetries) {
      try {
        // For large batches, process in smaller chunks
        if (estimatedVideos > 10) {
          await processInBatches(days, timeRangeLabel);
        } else {
          await processSingleBatch(days, timeRangeLabel);
        }

        // Refresh the processed count
        loadProcessedVideosCount();
        
        // Success - break out of retry loop
        break;

      } catch (error) {
        lastError = error;
        retryCount++;
        
        console.error(`Processing attempt ${retryCount} failed:`, error);
        
        // Don't retry for certain types of errors
        const errorMessage = error.message || '';
        if (errorMessage.includes('API key') || 
            errorMessage.includes('Channel not found') || 
            errorMessage.includes('quota') ||
            errorMessage.includes('not authenticated')) {
          // These errors won't be fixed by retrying
          break;
        }
        
        if (retryCount < maxRetries) {
          // Show retry notification
          toast({
            title: "Retrying Processing",
            description: `Attempt ${retryCount + 1} of ${maxRetries}. Retrying in ${retryCount * 2} seconds...`,
            variant: "default",
            duration: 3000
          });
          
          // Wait before retrying (exponential backoff)
          await new Promise(resolve => setTimeout(resolve, retryCount * 2000));
        } else {
          // Final failure
          toast({
            title: "Processing Failed",
            description: `Failed after ${maxRetries} attempts. ${errorMessage}`,
            variant: "destructive",
            duration: 10000
          });
        }
      }
    }

    // If all retries failed, show the last error
    if (retryCount >= maxRetries && lastError) {
      console.error('All processing attempts failed:', lastError);
      toast({
        title: "Processing Error",
        description: "An error occurred while processing videos. Some videos may have been processed successfully.",
        variant: "destructive"
      });
    }
    
    setIsProcessing(false);
    setProcessingProgress(0);
  };

  const handleCancelProcessing = () => {
    setShowConfirmModal(false);
    setPendingProcessing(null);
  };

  const processSingleBatch = async (days: number, timeRangeLabel: string) => {
    console.log('🔄 Starting single batch processing:', {
      channel_id: channel.channel_id,
      channel_user_id: channel.user_id,
      current_user_id: user?.id,
      time_range_days: days,
      channel_name: channel.channel_name,
      estimatedVideos: estimatedVideos
    });

    try {
      // First, check if we have the necessary data
      if (!user?.id) {
        throw new Error('User not authenticated. Please log in again.');
      }

      if (!channel.channel_id) {
        throw new Error('Channel ID is missing. Please refresh the channel data.');
      }

      const { data, error } = await supabase.functions.invoke('process-historical-videos', {
        body: {
          channel_id: channel.channel_id,
          user_id: user?.id,
          time_range_days: days,
          channel_name: channel.channel_name,
          batch_mode: true,
          max_videos_per_batch: 10,
          debugMode: true // Enable debug mode to see detailed logs
        }
      });

      console.log('📊 Process response:', { data, error });

      if (error) {
        console.error('Historical processing error:', error);
        console.error('Error details:', {
          message: error.message,
          status: error.status,
          details: error.details,
          context: {
            channel_id: channel.channel_id,
            user_id: user?.id,
            time_range_days: days,
            channel_name: channel.channel_name
          }
        });
        
        // Update processing status with error
        setProcessingStatus({
          lastRange: timeRangeLabel,
          lastProcessedAt: new Date().toISOString(),
          videosProcessed: 0,
          status: 'failed',
          errorMessage: error.message || 'Unknown error occurred'
        });
        
        // Show detailed error toast with more context
        const errorMessage = error.message || 'Unknown error';
        let description = `Error: ${errorMessage}`;
        let suggestion = '';
        
        // Provide specific guidance based on error type
        if (errorMessage.includes('API key') || errorMessage.includes('YouTube API')) {
          suggestion = 'Please check YouTube API keys in admin settings.';
          description += '. This is likely a YouTube API configuration issue.';
        } else if (errorMessage.includes('Channel not found') || errorMessage.includes('channel')) {
          suggestion = 'Please verify channel ID and user permissions.';
          description += '. The channel may not be accessible or may have been removed.';
        } else if (errorMessage.includes('quota') || errorMessage.includes('limit')) {
          suggestion = 'YouTube API quota exceeded. Please try again later or contact support.';
          description += '. YouTube API limits have been reached.';
        } else if (errorMessage.includes('network') || errorMessage.includes('timeout')) {
          suggestion = 'Network connection issue. Please check your internet connection and try again.';
          description += '. This appears to be a network connectivity problem.';
        } else {
          suggestion = 'Please check the console for details and contact support if the issue persists.';
          description += '. An unexpected error occurred during processing.';
        }
        
        toast({
          title: "Processing Error",
          description: `${description} ${suggestion}`,
          variant: "destructive",
          duration: 15000
        });
        
        throw new Error(errorMessage);
      }

      // Check if the response indicates success
      if (!data || !data.success) {
        const errorMsg = data?.error || 'Processing failed without specific error';
        console.error('Processing failed:', data);
        
        setProcessingStatus({
          lastRange: timeRangeLabel,
          lastProcessedAt: new Date().toISOString(),
          videosProcessed: 0,
          status: 'failed',
          errorMessage: errorMsg
        });
        
        toast({
          title: "Processing Failed",
          description: `Processing failed: ${errorMsg}. Please try again or contact support.`,
          variant: "destructive",
          duration: 10000
        });
        
        throw new Error(errorMsg);
      }

      // Update processing status with success
      const newStatus: ProcessingStatus = {
        lastRange: timeRangeLabel,
        lastProcessedAt: new Date().toISOString(),
        videosProcessed: data.processed_count || 0,
        status: 'completed'
      };
      setProcessingStatus(newStatus);

      console.log('✅ Processing completed:', data);
      
      if (data.processed_count === 0) {
        toast({
          title: "No Videos Processed",
          description: data.message || "No videos met the processing criteria. This could be due to duration filters or the time range selected.",
          variant: "default"
        });
      } else {
        toast({
          title: "Processing Complete",
          description: `Successfully processed ${data.processed_count} videos from ${channel.channel_name}`,
          variant: "default"
        });
      }

    } catch (error: any) {
      console.error('❌ Processing failed with exception:', error);
      
      // Update processing status
      setProcessingStatus({
        lastRange: timeRangeLabel,
        lastProcessedAt: new Date().toISOString(),
        videosProcessed: 0,
        status: 'failed',
        errorMessage: error.message || 'Unknown error occurred'
      });
      
      toast({
        title: "Processing Failed",
        description: `Exception: ${error.message || 'Unknown error occurred'}. Please try again or contact support.`,
        variant: "destructive",
        duration: 10000
      });
      throw error;
    }
  };

  const processInBatches = async (days: number, timeRangeLabel: string) => {
    const batchSize = 8; // Process 8 videos per batch to avoid timeouts
    let totalProcessed = 0;
    let batchNumber = 1;
    let hasMoreVideos = true;
    let startDate = new Date();
    
    if (days > 0) {
      startDate.setDate(startDate.getDate() - days);
    }

    while (hasMoreVideos && batchNumber <= 10) { // Limit to 10 batches max
      try {
        setProcessingProgress(Math.min((batchNumber - 1) * 10, 90));
        
        console.log(`Processing batch ${batchNumber} for channel ${channel.channel_name}`);
        
        const { data, error } = await supabase.functions.invoke('process-historical-videos', {
          body: {
            channel_id: channel.channel_id,
            user_id: user?.id,
            time_range_days: days,
            channel_name: channel.channel_name,
            batch_mode: true,
            max_videos_per_batch: batchSize,
            batch_number: batchNumber
          }
        });

        if (error) {
          console.error(`Batch ${batchNumber} processing error:`, error);
          // Continue with next batch instead of failing completely
          if (batchNumber === 1) {
            throw new Error(error.message || "Failed to process videos");
          }
          hasMoreVideos = false;
          break;
        }

        totalProcessed += data.processed_count || 0;
        hasMoreVideos = (data.processed_count || 0) >= batchSize;
        
        // Intelligent delay between batches to prevent system overload and API rate limits
        if (hasMoreVideos) {
          // Progressive delay: longer delays for later batches and larger processing loads
          const baseDelay = 3000; // Base 3 seconds between batches
          const progressiveDelay = (batchNumber - 1) * 1000; // +1s for each subsequent batch
          const loadBasedDelay = Math.min(2000, totalProcessed * 100); // +100ms per processed video, max 2s
          const totalDelay = baseDelay + progressiveDelay + loadBasedDelay;
          
          console.log(`🕒 Applying ${totalDelay}ms delay before batch ${batchNumber} (processed: ${totalProcessed} videos)`);
          await new Promise(resolve => setTimeout(resolve, totalDelay));
        }
        
        batchNumber++;
        
      } catch (error) {
        console.error(`Error in batch ${batchNumber}:`, error);
        if (batchNumber === 1) {
          throw error; // Fail if first batch fails
        }
        break; // Stop processing but don't fail completely
      }
    }

    setProcessingProgress(100);
    
    // Update processing status with batch completion
    const newStatus: ProcessingStatus = {
      lastRange: timeRangeLabel,
      lastProcessedAt: new Date().toISOString(),
      videosProcessed: totalProcessed,
      status: 'completed'
    };
    setProcessingStatus(newStatus);
    
    toast({
      title: "Batch Processing Complete!",
      description: `Successfully processed ${totalProcessed} videos from ${channel.channel_name} in ${batchNumber - 1} batches`,
    });
  };

  const handleToggle = async (checked: boolean) => {
    try {
      const {
        supabase
      } = await import('@/integrations/supabase/client');
      const {
        error
      } = await supabase.from('youtube_channels').update({
        active_status: checked
      }).eq('id', channel.id);
      if (error) throw error;
      onToggle(channel.id, checked);
      toast({
        title: checked ? "Channel activated" : "Channel paused",
        description: checked ? "Content generation resumed for this channel" : "Content generation paused for this channel"
      });
    } catch (error: any) {
      console.error('Error toggling channel:', error);
      toast({
        title: "Error updating channel",
        description: error.message,
        variant: "destructive"
      });
    }
  };
  const handleRemove = async () => {
    try {
      const { supabase } = await import('@/integrations/supabase/client');
      
      // Get current user from auth context
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        throw new Error('User not authenticated');
      }

      // Enhanced confirmation dialog
      const channelName = channel.channel_title || channel.channel_name || channel.channel_id || 'Unknown Channel';
      const confirmed = window.confirm(
        `Are you sure you want to remove "${channelName}"?\n\n` +
        `This will stop monitoring this channel for new videos. ` +
        `This action cannot be undone.`
      );

      if (!confirmed) {
        return;
      }

      // Simple direct deletion approach (like main branch)
      console.log('🔍 Debug - Attempting direct deletion for channel:', channel.id);
      
      const { error: deleteError } = await supabase
        .from('youtube_channels')
        .delete()
        .eq('id', channel.id);
      
      if (deleteError) {
        console.log('🔍 Debug - Deletion failed:', deleteError);
        throw new Error(`Failed to delete channel: ${deleteError.message}`);
      }
      
      console.log('🔍 Debug - Deletion succeeded');

      // Success - no need for RPC function since direct deletion worked

      // Success feedback
      onRemove(channel.id);
      toast({
        title: "Channel removed successfully",
        description: `"${channelName}" has been removed from your account.`,
        duration: 4000
      });

      // Trigger a reload of channels to ensure consistency
      setTimeout(() => {
        if (onRemove) onRemove(channel.id);
      }, 500);

      // Optional: Track analytics
      console.log('Channel deleted successfully:', {
        channel_id: channel.channel_id,
        title: channel.channel_name
      });

    } catch (error: any) {
      console.error('Error removing channel:', error);
      
      // User-friendly error messages
      const errorMessage = error.message.includes('access denied') 
        ? 'You do not have permission to delete this channel'
        : error.message.includes('not found')
        ? 'Channel not found or already deleted'
        : `Failed to remove channel: ${error.message}`;
      
      toast({
        title: "Error removing channel",
        description: errorMessage,
        variant: "destructive",
        duration: 6000
      });
    }
  };
  const handleVisitChannel = () => {
    window.open(channel.channel_url, '_blank');
  };

  // Get channel avatar URL (prefer stored avatar_url, fallback to generated URL)
  const getAvatarUrl = () => {
    if (channel.avatar_url) {
      return channel.avatar_url;
    }
    // Fallback to YouTube thumbnail URL
    return `https://yt3.googleusercontent.com/ytc/${channel.channel_id}=s800-c-k-c0x00ffffff-no-rj`;
  };

  // Format numbers for display
  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };



  return <Card className="bg-white/5 backdrop-blur-md border-white/10 h-full flex flex-col" data-channel-card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 flex-1 min-w-0">
            <Avatar className="w-10 h-10 flex-shrink-0">
              <AvatarImage src={getAvatarUrl()} alt={`${channel.channel_name} icon`} onError={e => {
              console.error(`❌ Failed to load avatar for ${channel.channel_name}:`, getAvatarUrl());
              console.log('Channel data:', {
                name: channel.channel_name,
                id: channel.channel_id,
                avatar_url: channel.avatar_url,
                extracted_at: channel.avatar_extracted_at
              });
            }} />
              <AvatarFallback className="bg-red-500/20">
                <Youtube className="w-5 h-5 text-red-500" />
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <Youtube className="w-4 h-4 text-red-500 flex-shrink-0" />
                <CardTitle className="text-white text-base leading-tight break-words truncate">
                  {channel.channel_title || channel.channel_name}
                </CardTitle>
              </div>
              
                      {/* Historical Processing Status Badge - Available for all users */}
        {channel.metadata?.historical_processing && (
                <Badge 
                  variant="outline" 
                  className={`text-xs px-2 py-1 mt-1 ${
                    channel.metadata.historical_processing.status === 'completed' 
                      ? 'bg-green-500/10 text-green-400 border-green-500/30' :
                    channel.metadata.historical_processing.status === 'processing' 
                      ? 'bg-blue-500/10 text-blue-400 border-blue-500/30' :
                    channel.metadata.historical_processing.status === 'failed' 
                      ? 'bg-red-500/10 text-red-400 border-red-500/30' :
                      'bg-yellow-500/10 text-yellow-400 border-yellow-500/30'
                  }`}
                >
                  {channel.metadata.historical_processing.status === 'completed' && <CheckCircle className="w-3 h-3 mr-1" />}
                  {channel.metadata.historical_processing.status === 'processing' && <Loader2 className="w-3 h-3 mr-1 animate-spin" />}
                  {channel.metadata.historical_processing.status === 'failed' && <XCircle className="w-3 h-3 mr-1" />}
                  {channel.metadata.historical_processing.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                  Historical: {channel.metadata.historical_processing.status}
                  {channel.metadata.historical_processing.processed_videos > 0 && 
                    ` (${channel.metadata.historical_processing.processed_videos}/${channel.metadata.historical_processing.total_videos})`
                  }
                </Badge>
              )}
            </div>
          </div>
          <Switch checked={channel.active_status} onCheckedChange={handleToggle} className="ml-2 text-gray-950 flex-shrink-0" />
        </div>
      </CardHeader>
      <CardContent className="pt-0 flex-1 flex flex-col">
        <div className="space-y-4 flex-1">
        {/* Channel Stats */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-2 text-gray-300 min-w-0">
              <Users className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">Subscribers:</span>
            </div>
            <span className="text-white font-medium flex-shrink-0 ml-2">
              {channel.subscriber_count ? formatNumber(channel.subscriber_count) : 'Unknown'}
            </span>
          </div>
          
          {channel.video_count && <div className="flex items-center justify-between text-sm">
              <div className="flex items-center space-x-2 text-gray-300 min-w-0">
                <Video className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">Total Videos:</span>
              </div>
              <span className="text-white font-medium flex-shrink-0 ml-2">
                {formatNumber(channel.video_count)}
              </span>
            </div>}
          
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-300 truncate">Already Processed:</span>
            <span className="text-white font-medium flex-shrink-0 ml-2">{processedCount}</span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-300 truncate">Remaining:</span>
              <span className="text-white font-medium flex-shrink-0 ml-2">
                {channel.video_count ? Math.max(0, channel.video_count - processedCount) : 'Unknown'}
              </span>
            </div>
            
            {/* Progress Bar */}
            {channel.video_count && channel.video_count > 0 && (
              <div className="w-full">
                <Progress 
                  value={Math.min(100, (processedCount / channel.video_count) * 100)} 
                  className="h-2 bg-white/10"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span className="truncate">{processedCount} processed</span>
                  <span className="flex-shrink-0 ml-2">{Math.round((processedCount / channel.video_count) * 100)}% complete</span>
                </div>
                {processedCount > 0 && (
                  <div className="text-xs text-blue-400 mt-1 truncate">
                    {Math.max(0, channel.video_count - processedCount)} videos remaining
                  </div>
                )}
              </div>
            )}
          </div>
          
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-300 truncate">Status</span>
            <span className={`px-2 py-1 rounded text-xs flex-shrink-0 ml-2 ${channel.active_status ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-black'}`}>
              {channel.active_status ? 'Active' : 'Paused'}
            </span>
          </div>
        </div>

        <Separator className="bg-white/10" />

        {/* Monitoring Status */}
        <div className="flex items-center gap-2 text-sm">
          <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
          <span className="text-gray-300 truncate">Monitoring:</span>
          <span className="text-green-400 flex-shrink-0 ml-1">New videos (automatic)</span>
        </div>

        {/* Historical Processing Section */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm">
            <History className="w-4 h-4 text-blue-400 flex-shrink-0" />
            <span className="text-white font-medium truncate">Historical Processing:</span>
          </div>

          {/* Status Indicator */}
          {(() => {
            const status = getCurrentProcessingStatus();
            if (status) {
              return (
                <Badge 
                  variant="secondary" 
                  className={`text-xs px-2 py-1 ${
                    status.type === 'completed' ? 'bg-green-500/10 text-green-400 border-green-500/20' :
                    status.type === 'processing' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                    'bg-gray-500/10 text-gray-400 border-gray-500/20'
                  }`}
                >
                  {status.type === 'completed' && <CheckCircle className="w-3 h-3 mr-1" />}
                  {status.type === 'processing' && <Loader2 className="w-3 h-3 mr-1 animate-spin" />}
                  {status.type === 'never' && <Clock className="w-3 h-3 mr-1" />}
                  {status.label}
                </Badge>
              );
            }
            return null;
          })()}

          <div className="space-y-2">
            <Select value={selectedTimeRange} onValueChange={handleTimeRangeChange}>
              <SelectTrigger className="bg-white/5 border-white/10 text-white">
                <SelectValue placeholder="Select time range" />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-white/10">
                {timeRangeOptions.length > 0 ? timeRangeOptions.map((option) => {
                  // Calculate progress for this time range
                  const totalVideos = option.totalVideos || 0;
                  const processedVideos = option.isProcessed ? (option.videosProcessed || 0) : 0;
                  const progressPercentage = totalVideos > 0 ? (processedVideos / totalVideos) * 100 : 0;
                  
                  return (
                    <SelectItem 
                      key={option.value} 
                      value={option.value}
                      className={`${
                        option.isProcessed 
                          ? 'text-green-400 hover:bg-green-500/10' 
                          : 'text-white hover:bg-white/10'
                      }`}
                    >
                      <div className="flex flex-col gap-2 w-full">
                        <div className="flex items-center gap-2">
                          {option.isProcessed ? (
                            <CheckCircle className="w-3 h-3 text-green-400" />
                          ) : (
                            <div className="w-3 h-3 border border-gray-400 rounded-sm" />
                          )}
                          <span>{option.label}</span>
                          {option.isProcessed && (
                            <span className="text-xs text-gray-400 ml-auto">
                              ({option.videosProcessed} videos)
                            </span>
                          )}
                        </div>
                        
                        {/* Progress Bar for Remaining Videos */}
                        <div className="w-full">
                          <div className="flex justify-between text-xs text-gray-400 mb-1">
                            <span>Remaining:</span>
                            <span>{Math.max(0, totalVideos - processedVideos)} videos</span>
                          </div>
                          <Progress 
                            value={progressPercentage} 
                            className="h-1.5 bg-white/10"
                          />
                          <div className="flex justify-between text-xs text-gray-400 mt-1">
                            <span>{processedVideos} processed</span>
                            <span>{Math.round(progressPercentage)}% complete</span>
                          </div>
                        </div>
                      </div>
                    </SelectItem>
                  );
                }) : (
                  <>
                    <SelectItem value="1week">
                      <div className="flex flex-col gap-2 w-full">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 border border-gray-400 rounded-sm" />
                          <span>Last Week</span>
                        </div>
                        <div className="w-full">
                          <div className="flex justify-between text-xs text-gray-400 mb-1">
                            <span>Remaining:</span>
                            <span>{videoCountsByRange['1week'] || 0} videos</span>
                          </div>
                          <Progress 
                            value={0} 
                            className="h-1.5 bg-white/10"
                          />
                          <div className="flex justify-between text-xs text-gray-400 mt-1">
                            <span>0 processed</span>
                            <span>0% complete</span>
                          </div>
                        </div>
                      </div>
                    </SelectItem>
                    <SelectItem value="1month">
                      <div className="flex flex-col gap-2 w-full">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 border border-gray-400 rounded-sm" />
                          <span>Last Month</span>
                        </div>
                        <div className="w-full">
                          <div className="flex justify-between text-xs text-gray-400 mb-1">
                            <span>Remaining:</span>
                            <span>{videoCountsByRange['1month'] || 0} videos</span>
                          </div>
                          <Progress 
                            value={0} 
                            className="h-1.5 bg-white/10"
                          />
                          <div className="flex justify-between text-xs text-gray-400 mt-1">
                            <span>0 processed</span>
                            <span>0% complete</span>
                          </div>
                        </div>
                      </div>
                    </SelectItem>
                    <SelectItem value="3months">
                      <div className="flex flex-col gap-2 w-full">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 border border-gray-400 rounded-sm" />
                          <span>Last 3 Months</span>
                        </div>
                        <div className="w-full">
                          <div className="flex justify-between text-xs text-gray-400 mb-1">
                            <span>Remaining:</span>
                            <span>{videoCountsByRange['3months'] || 0} videos</span>
                          </div>
                          <Progress 
                            value={0} 
                            className="h-1.5 bg-white/10"
                          />
                          <div className="flex justify-between text-xs text-gray-400 mt-1">
                            <span>0 processed</span>
                            <span>0% complete</span>
                          </div>
                        </div>
                      </div>
                    </SelectItem>
                    <SelectItem value="6months">
                      <div className="flex flex-col gap-2 w-full">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 border border-gray-400 rounded-sm" />
                          <span>Last 6 Months</span>
                        </div>
                        <div className="w-full">
                          <div className="flex justify-between text-xs text-gray-400 mb-1">
                            <span>Remaining:</span>
                            <span>{videoCountsByRange['6months'] || 0} videos</span>
                          </div>
                          <Progress 
                            value={0} 
                            className="h-1.5 bg-white/10"
                          />
                          <div className="flex justify-between text-xs text-gray-400 mt-1">
                            <span>0 processed</span>
                            <span>0% complete</span>
                          </div>
                        </div>
                      </div>
                    </SelectItem>
                    <SelectItem value="1year">
                      <div className="flex flex-col gap-2 w-full">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 border border-gray-400 rounded-sm" />
                          <span>Last Year</span>
                        </div>
                        <div className="w-full">
                          <div className="flex justify-between text-xs text-gray-400 mb-1">
                            <span>Remaining:</span>
                            <span>{videoCountsByRange['1year'] || 0} videos</span>
                          </div>
                          <Progress 
                            value={0} 
                            className="h-1.5 bg-white/10"
                          />
                          <div className="flex justify-between text-xs text-gray-400 mt-1">
                            <span>0 processed</span>
                            <span>0% complete</span>
                          </div>
                        </div>
                      </div>
                    </SelectItem>
                    <SelectItem value="all">
                      <div className="flex flex-col gap-2 w-full">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 border border-gray-400 rounded-sm" />
                          <span>All Time</span>
                        </div>
                        <div className="w-full">
                          <div className="flex justify-between text-xs text-gray-400 mb-1">
                            <span>Remaining:</span>
                            <span>{videoCountsByRange['all'] || 0} videos</span>
                          </div>
                          <Progress 
                            value={0} 
                            className="h-1.5 bg-white/10"
                          />
                          <div className="flex justify-between text-xs text-gray-400 mt-1">
                            <span>0 processed</span>
                            <span>0% complete</span>
                          </div>
                        </div>
                      </div>
                    </SelectItem>
                  </>
                )}
                
                {/* Suggested Next Range */}
                {(() => {
                  const suggested = getSuggestedNextRange();
                  if (suggested && !suggested.isProcessed) {
                    return (
                      <div className="p-2 mx-1 mt-1 bg-purple-500/10 border border-purple-500/20 rounded">
                        <div className="flex items-center gap-2 text-xs text-purple-300">
                          <Lightbulb className="w-3 h-3" />
                          <span>💡 Suggested: {suggested.label}</span>
                          <span className="text-gray-400">
                            (~{Math.round(estimatedVideos)} videos)
                          </span>
                        </div>
                      </div>
                    );
                  }
                  return null;
                })()}
              </SelectContent>
            </Select>

            {estimatedVideos > 0 && (
              <div className="space-y-3 mt-4 pt-3 border-t border-white/10">
                <div className="text-xs text-blue-300 flex items-start gap-2">
                  <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                  <span className="leading-relaxed">
                    Found {estimatedVideos} videos from {getTimeRangeLabel(selectedTimeRange)} (meeting duration criteria)
                  </span>
                </div>
                
                {/* Show fallback estimation notice */}
                {(() => {
                  // Check if we're using a fallback estimate (when original database count was 0)
                  const isUsingFallback = estimatedVideos > 0 && channel.video_count && channel.video_count > 0;
                  
                  if (isUsingFallback) {
                    return (
                      <div className="text-xs text-amber-300 flex items-start gap-2">
                        <Info className="w-3 h-3 mt-0.5 flex-shrink-0" />
                        <span className="leading-relaxed">
                          ⚠️ Estimated count (database may need historical data refresh). Actual processing will use real YouTube data.
                        </span>
                      </div>
                    );
                  }
                  return null;
                })()}
                
                {filterableVideos !== estimatedVideos && (
                  <div className="text-xs text-amber-300 flex items-start gap-2">
                    <Info className="w-3 h-3 mt-0.5 flex-shrink-0" />
                    <span className="leading-relaxed">
                      ~{filterableVideos} videos estimated to meet duration criteria 
                      (min: {Math.floor(durationSettings.min_duration_seconds / 60)}min, max: {Math.floor(durationSettings.max_duration_seconds / 60)}min{durationSettings.exclude_shorts ? ', no Shorts' : ''})
                    </span>
                  </div>
                )}
              </div>
            )}

            {estimatedVideos > 500 && (
              <div className="text-xs text-yellow-300 flex items-start gap-2 mt-4 pt-3 border-t border-white/10">
                <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                <span className="leading-relaxed">⚠️ Large batch ({estimatedVideos}+ videos). This may take several hours.</span>
              </div>
            )}

            {isProcessing && (
              <div className="space-y-3 mt-4 pt-3 border-t border-white/10">
                <Progress value={processingProgress} className="h-2" />
                <div className="text-xs text-blue-300 flex items-start gap-2">
                  <Loader2 className="w-3 h-3 mt-0.5 animate-spin flex-shrink-0" />
                  <span className="leading-relaxed">Processing videos... ({Math.round(processingProgress)}%)</span>
                </div>
              </div>
            )}

            {/* Processing Status Display (when completed/failed) */}
            {processingStatus && processingStatus.status !== 'processing' && !isProcessing && (
              <div className="space-y-2 mt-4 pt-3 border-t border-white/10">
                {processingStatus.status === 'completed' ? (
                  <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3 space-y-2">
                    <div className="flex items-center gap-2 text-sm text-green-400">
                      <CheckCircle className="w-4 h-4" />
                      <span>Processed {processingStatus.videosProcessed} videos from {processingStatus.lastRange}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-green-300">
                      <Clock className="w-3 h-3" />
                      <span>Last processed: {processingStatus.lastProcessedAt ? new Date(processingStatus.lastProcessedAt).toLocaleDateString() : 'Unknown'}</span>
                    </div>
                    <Button
                      onClick={() => setProcessingStatus(null)}
                      variant="outline"
                      size="sm"
                      className="w-full mt-2 bg-green-500/10 border-green-500/30 text-green-400 hover:bg-green-500/20"
                    >
                      <RefreshCcw className="w-3 h-3 mr-2" />
                      Reprocess
                    </Button>
                  </div>
                ) : processingStatus.status === 'failed' ? (
                  <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 space-y-2">
                    <div className="flex items-center gap-2 text-sm text-red-400">
                      <XCircle className="w-4 h-4" />
                      <span>❌ Processing failed for {processingStatus.lastRange}</span>
                    </div>
                    {processingStatus.errorMessage && (
                      <div className="text-xs text-red-300">
                        Error: {processingStatus.errorMessage}
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-xs text-red-300">
                      <Clock className="w-3 h-3" />
                      <span>Last processed: {processingStatus.lastProcessedAt ? new Date(processingStatus.lastProcessedAt).toLocaleDateString() : 'Unknown'}</span>
                    </div>
                    <Button
                      onClick={() => setProcessingStatus(null)}
                      variant="outline"
                      size="sm"
                      className="w-full mt-2 bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20"
                    >
                      <RefreshCcw className="w-3 h-3 mr-2" />
                      Retry Processing
                    </Button>
                  </div>
                ) : null}
              </div>
            )}


          </div>
        </div>
        </div>
        
                {/* Bottom section with aligned buttons */}
        <div className="mt-6 pt-4 border-t border-white/10 space-y-3">
          {/* Processing Button - Always present for consistent alignment */}
          <div>
            {(!processingStatus || processingStatus.status === 'processing' || isProcessing) ? (
              <Button
                onClick={handleProcessHistoricalVideos}
                disabled={isProcessing}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                size="sm"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {estimatedVideos > 10 ? 'Batch Processing...' : 'Processing...'}
                  </>
                ) : (
                  <>
                    <History className="w-4 h-4 mr-2" />
                    {(() => {
                      // Always show a processing option, even if estimate is 0
                      const videoCount = Math.max(1, filterableVideos > 0 ? filterableVideos : estimatedVideos);
                      const isBatched = videoCount > 10;
                      
                      if (estimatedVideos === 0) {
                        return `Process Historical Videos (${getTimeRangeLabel(selectedTimeRange)})`;
                      }
                      
                      return `Process ${videoCount} Videos${isBatched ? ' (Batched)' : ''}`;
                    })()}
                  </>
                )}
              </Button>
            ) : (
              <div className="h-9 flex items-center justify-center text-xs text-gray-400">
                Processing completed
              </div>
            )}
          </div>
          
          <div className="flex space-x-2">
            <Button onClick={handleVisitChannel} variant="outline" size="sm" className="flex-1 bg-white/5 border-white/20 text-white hover:bg-white/10" title={`Visit ${channel.channel_name} on YouTube`}>
              <ExternalLink className="w-4 h-4 mr-2" />
              Visit
            </Button>
            {/* Individual refresh button removed - use Sync Channels button instead */}
            <Button onClick={handleRemove} variant="outline" size="sm" className="bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20 w-10 h-8 p-0" title="Remove Channel">
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardContent>

      <ProcessingConfirmModal
        isOpen={showConfirmModal}
        onClose={handleCancelProcessing}
        onConfirm={handleConfirmProcessing}
        videoCount={pendingProcessing?.videoCount || 0}
        timeRangeLabel={pendingProcessing?.timeRangeLabel || ''}
      />

      <DuplicateProcessingModal
        isOpen={showDuplicateModal}
        onClose={() => setShowDuplicateModal(false)}
        onConfirm={() => {
          setShowDuplicateModal(false);
          // Proceed with normal processing flow
          setPendingProcessing({
            videoCount: filterableVideos > 0 ? filterableVideos : estimatedVideos,
            timeRangeLabel: duplicateProcessingInfo?.timeRangeLabel || getTimeRangeLabel(selectedTimeRange)
          });
          setShowConfirmModal(true);
        }}
        timeRangeLabel={duplicateProcessingInfo?.timeRangeLabel || ''}
        channelName={channel.channel_name}
        lastProcessedAt={duplicateProcessingInfo?.lastProcessedAt || ''}
        videosProcessedLast={duplicateProcessingInfo?.videosProcessed || 0}
      />

      {/* Unprocessed Videos Tracker */}
      <UnprocessedVideosTracker
        channelId={channel.id}
        channelName={channel.channel_name}
        customerId={channel.user_id}
        onRefresh={() => {
          // Refresh the channel data when a video is processed
          loadProcessedVideosCount();
          estimateVideoCount();
        }}
      />
    </Card>;
};
export default ChannelCard;