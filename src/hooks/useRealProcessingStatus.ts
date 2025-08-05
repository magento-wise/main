import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useNetworkStatus } from './useNetworkStatus';
import { useRefreshManager } from './useRefreshManager';

export interface ProcessingStatus {
  isProcessing: boolean;
  activeJobs: number;
  currentTask: string | null;
  estimatedTime: string | null;
  progress: number;
  lastActivity: string | null;
}

export interface JobDetails {
  id: string;
  title: string;
  operation: string;
  status: 'processing' | 'generating' | 'enhancing' | 'queued' | 'completed' | 'failed' | 'pending' | 'approved' | 'rejected';
  progress: number;
  estimatedTimeRemaining: string;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  errorMessage?: string;
}

/**
 * Hook to detect REAL background processing for a specific workflow stage
 * Uses actual database tables - no fake loading states
 */
export const useRealProcessingStatus = (stage: string): ProcessingStatus => {
  const [status, setStatus] = useState<ProcessingStatus>({
    isProcessing: false,
    activeJobs: 0,
    currentTask: null,
    estimatedTime: null,
    progress: 0,
    lastActivity: null
  });
  const [retryCount, setRetryCount] = useState(0);
  const [hasErrors, setHasErrors] = useState(false);
  const { isOnline, setReconnecting } = useNetworkStatus();

  const checkRealStatus = async () => {
      try {
        console.log(`🔍 Checking real processing status for stage: ${stage}`);
        
        let isActuallyProcessing = false;
        let activeJobsCount = 0;
        let currentTask = null;
        let lastActivity = null;

        // Check different stages based on actual workflow
        switch (stage) {
          case 'new_suggestions':
            // Check for recent article_previews being created (indicates scanning)
            const { data: recentPreviews } = await supabase
              .from('article_previews')
              .select('id, created_at, video_title')
              .gte('created_at', new Date(Date.now() - 10 * 60 * 1000).toISOString()) // Last 10 min
              .order('created_at', { ascending: false })
              .limit(5);

            isActuallyProcessing = (recentPreviews?.length || 0) > 0;
            activeJobsCount = recentPreviews?.length || 0;
            currentTask = isActuallyProcessing ? 'Scanning channels for new videos' : null;
            
            // Get last activity from most recent preview
            if (recentPreviews?.[0]) {
              lastActivity = new Date(recentPreviews[0].created_at).toLocaleString();
            }
            break;

          case 'awaiting_approval':
            // Check for articles being generated (status transitions)
            const { data: generatingArticles } = await supabase
              .from('articles')
              .select('id, title, workflow_stage, created_at')
              .in('workflow_stage', ['queued_for_generation', 'generating_banner'])
              .gte('created_at', new Date(Date.now() - 30 * 60 * 1000).toISOString()) // Last 30 min
              .order('created_at', { ascending: false });

            isActuallyProcessing = (generatingArticles?.length || 0) > 0;
            activeJobsCount = generatingArticles?.length || 0;
            
            if (generatingArticles?.[0]) {
              const stage = generatingArticles[0].workflow_stage;
              currentTask = stage === 'queued_for_generation' ? 
                `Generating: "${generatingArticles[0].title}"` :
                `Creating banner for: "${generatingArticles[0].title}"`;
              lastActivity = new Date(generatingArticles[0].created_at).toLocaleString();
            }
            break;

          case 'publishing_queue':
            // Check for articles in publishing workflow stages
            const { data: publishingArticles } = await supabase
              .from('articles')
              .select('id, title, workflow_stage, created_at')
              .in('workflow_stage', ['publishing_queue', 'publishing'])
              .gte('created_at', new Date(Date.now() - 30 * 60 * 1000).toISOString())
              .order('created_at', { ascending: false });

            isActuallyProcessing = (publishingArticles?.length || 0) > 0;
            activeJobsCount = publishingArticles?.length || 0;

            if (publishingArticles?.[0]) {
              const stage = publishingArticles[0].workflow_stage;
              currentTask = stage === 'publishing' ? 
                `Publishing: "${publishingArticles[0].title}"` :
                `Queued: "${publishingArticles[0].title}"`;
              lastActivity = new Date(publishingArticles[0].created_at).toLocaleString();
            }
            break;

          default:
            console.warn(`Unknown stage: ${stage}`);
        }

        setStatus({
          isProcessing: isActuallyProcessing,
          activeJobs: activeJobsCount,
          currentTask,
          estimatedTime: calculateEstimatedTime(activeJobsCount, stage),
          progress: calculateOverallProgress(activeJobsCount, stage),
          lastActivity
        });

        // Reset error state on successful query
        setHasErrors(false);
        setRetryCount(0);

        console.log(`📊 Real processing status for ${stage}:`, {
          isProcessing: isActuallyProcessing,
          activeJobs: activeJobsCount,
          currentTask
        });

      } catch (error) {
        console.error('❌ Error in useRealProcessingStatus:', error);
        setHasErrors(true);
        
        // Implement exponential backoff for retries
        if (isOnline && retryCount < 3) {
          const backoffDelay = Math.pow(2, retryCount) * 1000; // 1s, 2s, 4s
          console.log(`🔄 Retrying in ${backoffDelay}ms (attempt ${retryCount + 1}/3)`);
          
          setTimeout(() => {
            setRetryCount(prev => prev + 1);
            setReconnecting(true);
          }, backoffDelay);
        } else {
          // Set safe fallback state on error
          setStatus({
            isProcessing: false,
            activeJobs: 0,
            currentTask: isOnline ? null : 'Offline - Unable to check status',
            estimatedTime: null,
            progress: 0,
            lastActivity: null
          });
          setRetryCount(0);
          setReconnecting(false);
        }
      }
    };

    useEffect(() => {
      // Use refresh manager for smart intervals
      const { refresh } = useRefreshManager(checkRealStatus, {
        isProcessing: status.isProcessing,
        hasErrors,
        isOnline,
        activeJobs: status.activeJobs
      });

      // Initial check
      checkRealStatus();

      // Refresh manager handles the intervals automatically
      // No cleanup needed - handled by useRefreshManager
    }, [stage]);

  return status;
};

/**
 * Hook to get detailed job queue information for a specific stage
 */
export const useJobQueue = (stage: string) => {
  const [jobs, setJobs] = useState<JobDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        // Get current user and their customer ID
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Get customer ID for current user
        const { data: customer } = await supabase
          .from('customers')
          .select('id')
          .eq('user_id', user.id)
          .single();

        if (!customer) return;

        let query;
        
        switch (stage) {
          case 'new_suggestions':
            query = supabase
              .from('article_previews')
                              .select('id, video_title, status, created_at, user_id')
              .eq('user_id', customer.user_id) // Filter by current user's customer
              .order('created_at', { ascending: false })
              .limit(20);
            break;
          case 'awaiting_approval':
            query = supabase
              .from('articles')
              .select('id, title, workflow_stage, status, created_at')
              .in('workflow_stage', ['queued_for_generation', 'generating_banner', 'awaiting_final_approval'])
              .order('created_at', { ascending: false })
              .limit(20);
            break;
          case 'publishing_queue':
            query = supabase
              .from('articles')
              .select('id, title, workflow_stage, status, created_at')
              .in('workflow_stage', ['publishing_queue', 'publishing'])
              .order('created_at', { ascending: false })
              .limit(20);
            break;
          default:
            query = supabase
              .from('articles')
              .select('id, title, workflow_stage, status, created_at')
              .neq('workflow_stage', 'published')
              .order('created_at', { ascending: false })
              .limit(20);
        }

        const { data, error } = await query;
        if (error) throw error;

        const jobDetails: JobDetails[] = (data || []).map(job => {
          const workflow = job.workflow_stage || job.status;
          const createdAt = new Date(job.created_at);
          const now = new Date();
          const ageMinutes = (now.getTime() - createdAt.getTime()) / (1000 * 60);
          
          let estimatedTimeRemaining = 'Unknown';
          let progress = 0;
          
          switch (workflow) {
            case 'queued_for_generation':
              progress = Math.min(10, ageMinutes * 2);
              estimatedTimeRemaining = Math.max(0, 12 - ageMinutes) > 1 ? `${Math.round(12 - ageMinutes)} min` : 'Almost done';
              break;
            case 'generating_banner':
              progress = Math.min(80, 10 + ageMinutes * 3);
              estimatedTimeRemaining = Math.max(0, 8 - ageMinutes) > 1 ? `${Math.round(8 - ageMinutes)} min` : 'Almost done';
              break;
            case 'awaiting_final_approval':
              progress = 90;
              estimatedTimeRemaining = 'Awaiting review';
              break;
            case 'publishing':
              progress = Math.min(99, 95 + ageMinutes);
              estimatedTimeRemaining = Math.max(0, 5 - ageMinutes) > 1 ? `${Math.round(5 - ageMinutes)} min` : 'Almost done';
              break;
            default:
              progress = Math.min(50, ageMinutes * 2);
              estimatedTimeRemaining = `${Math.round(10 - ageMinutes)} min`;
          }

          return {
            id: job.id,
            title: job.title || job.video_title || 'Untitled Job',
            operation: getOperationFromWorkflow(workflow),
            status: mapWorkflowToStatus(workflow),
            progress: Math.round(progress),
            estimatedTimeRemaining,
            createdAt: job.created_at,
            startedAt: job.created_at,
            completedAt: workflow === 'published' ? job.created_at : undefined,
            errorMessage: undefined
          };
        });

        setJobs(jobDetails);
      } catch (error) {
        console.error('❌ Error fetching job queue:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchJobs();
    const interval = setInterval(fetchJobs, 15000); // Refresh every 15 seconds

    return () => clearInterval(interval);
  }, [stage]);

  // Helper function to map workflow stages to job status
  const mapWorkflowToStatus = (workflow: string): JobDetails['status'] => {
    switch (workflow) {
      case 'queued_for_generation':
        return 'queued';
      case 'generating_banner':
      case 'publishing':
        return 'processing';
      case 'awaiting_final_approval':
      case 'published':
        return 'completed';
      case 'failed':
        return 'failed';
      // Handle article_previews statuses
      case 'pending':
        return 'pending';
      case 'approved':
        return 'approved';
      case 'rejected':
        return 'rejected';
      default:
        return 'queued';
    }
  };

  // Helper function to get operation description from workflow
  const getOperationFromWorkflow = (workflow: string): string => {
    switch (workflow) {
      case 'queued_for_generation':
        return 'Queued for generation';
      case 'generating_banner':
        return 'Generating banner';
      case 'awaiting_final_approval':
        return 'Awaiting approval';
      case 'publishing_queue':
        return 'Queued for publishing';
      case 'publishing':
        return 'Publishing to WordPress';
      case 'published':
        return 'Published successfully';
      // Handle article_previews statuses
      case 'pending':
        return 'Video suggestion pending review';
      case 'approved':
        return 'Approved for article generation';
      case 'rejected':
        return 'Suggestion rejected';
      default:
        return 'Processing';
    }
  };

  return { jobs, isLoading };
};

/**
 * Calculate estimated completion time based on active jobs and stage
 */
const calculateEstimatedTime = (activeJobs: number, stage: string): string | null => {
  if (activeJobs === 0) return null;
  
  let avgTimePerJob = 10; // Default 10 minutes
  
  switch (stage) {
    case 'new_suggestions':
      avgTimePerJob = 5; // Article preview generation is faster
      break;
    case 'awaiting_approval':
      avgTimePerJob = 12; // Full article generation takes longer
      break;
    case 'publishing_queue':
      avgTimePerJob = 3; // Publishing is relatively quick
      break;
  }
  
  const totalMinutes = activeJobs * avgTimePerJob;
  
  if (totalMinutes < 60) {
    return `${totalMinutes} minutes`;
  } else {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours}h ${minutes}m`;
  }
};

/**
 * Calculate overall progress based on active jobs and stage
 */
const calculateOverallProgress = (activeJobs: number, stage: string): number => {
  if (activeJobs === 0) return 0;
  
  // Base progress on the assumption that jobs are in various stages of completion
  // This is a rough estimate since we don't have individual job progress
  switch (stage) {
    case 'new_suggestions':
      return Math.min(75, activeJobs * 15); // Preview generation is usually quick
    case 'awaiting_approval':
      return Math.min(60, activeJobs * 10); // Full generation takes time
    case 'publishing_queue':
      return Math.min(90, 80 + activeJobs * 5); // Publishing is near completion
    default:
      return Math.min(50, activeJobs * 8);
  }
};

/**
 * Hook for channel scanning status (New Suggestions stage)
 */
export const useChannelScanStatus = () => {
  const [scanStatus, setScanStatus] = useState({
    isScanning: false,
    channelsBeingScanned: 0,
    nextScanIn: 'Unknown',
    lastActivity: null as string | null,
    newVideosFound: 0
  });

  useEffect(() => {
    let isMounted = true; // Prevent state updates after unmount
    
    const checkScanStatus = async () => {
      if (!isMounted) return;
      try {
        // Check for recently processed videos (indicates scanning activity)
        const { data: recentPreviews } = await supabase
          .from('article_previews')
          .select('*, youtube_channels(channel_name)')
          .gte('created_at', new Date(Date.now() - 60 * 60 * 1000).toISOString()) // Last hour
          .order('created_at', { ascending: false });

        // Check active channels
        const { data: activeChannels } = await supabase
          .from('youtube_channels')
          .select('*')
          .eq('active_status', true);

        // Check for channels that haven't been processed recently (might be scanning)
        const { data: channelsNeedingUpdate } = await supabase
          .from('youtube_channels')
          .select('*')
          .eq('active_status', true)
          .lt('last_checked_at', new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString()); // 4 hours ago

        const isScanning = (channelsNeedingUpdate?.length || 0) > 0;
        const newVideosFound = recentPreviews?.length || 0;

        // Calculate next scan time (every 4 hours for active channels)
        const lastScan = activeChannels?.reduce((latest, channel) => {
          const channelTime = new Date(channel.last_checked_at || 0);
          return channelTime > latest ? channelTime : latest;
        }, new Date(0));

        const nextScanTime = lastScan ? new Date(lastScan.getTime() + 4 * 60 * 60 * 1000) : new Date();
        const now = new Date();
        const diffMinutes = Math.max(0, Math.floor((nextScanTime.getTime() - now.getTime()) / (1000 * 60)));

        let nextScanIn = 'Now';
        if (diffMinutes > 0) {
          if (diffMinutes < 60) {
            nextScanIn = `${diffMinutes} minutes`;
          } else {
            const hours = Math.floor(diffMinutes / 60);
            const minutes = diffMinutes % 60;
            nextScanIn = `${hours}h ${minutes}m`;
          }
        }

        if (isMounted) {
          setScanStatus({
            isScanning,
            channelsBeingScanned: channelsNeedingUpdate?.length || 0,
            nextScanIn,
            lastActivity: recentPreviews?.[0]?.created_at || null,
            newVideosFound,
          });
        }
      } catch (error) {
        console.error('❌ Error in checkScanStatus:', error);
        
        // Set safe fallback state on error
        if (isMounted) {
          setScanStatus({
            isScanning: false,
            channelsBeingScanned: 0,
            nextScanIn: 'Unknown',
            lastActivity: null,
            newVideosFound: 0,
          });
        }
      }
    };

    checkScanStatus();
    const interval = setInterval(checkScanStatus, 30000); // Check every 30 seconds

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  return scanStatus;
};

/**
 * Hook for system health monitoring
 */
export const useSystemHealth = () => {
  const [systemHealth, setSystemHealth] = useState({
    status: 'healthy' as 'healthy' | 'warning' | 'error',
    activeJobs: 0,
    activeChannels: 0,
    totalChannels: 0,
    lastUpdate: 'Just now',
    issues: [] as string[]
  });

  const refresh = async () => {
    try {
      // Count active jobs (articles being processed)
      const { data: processingArticles } = await supabase
        .from('articles')
        .select('id')
        .in('workflow_stage', ['queued_for_generation', 'generating_banner', 'publishing'])
        .is('published_at', null);

      // Count active article previews being generated
      const { data: processingPreviews } = await supabase
        .from('article_previews')
        .select('id')
        .in('status', ['pending']);

      // Count active channels
      const { data: channels } = await supabase
        .from('youtube_channels')
        .select('id, active_status');

      const totalActiveJobs = (processingArticles?.length || 0) + (processingPreviews?.length || 0);
      const activeChannels = channels?.filter(c => c.active_status).length || 0;
      const totalChannels = channels?.length || 0;

      // Check for system issues
      const issues: string[] = [];
      if (activeChannels === 0) issues.push('No active channels');
      if (totalActiveJobs > 20) issues.push('High job queue');

      // Determine system health status
      let status: 'healthy' | 'warning' | 'error' = 'healthy';
      if (totalActiveJobs > 20) {
        status = 'warning'; // High load
      }
      if (activeChannels === 0) {
        status = 'error'; // No active channels
      }

      setSystemHealth({
        status,
        activeJobs: totalActiveJobs,
        activeChannels,
        totalChannels,
        lastUpdate: 'Just now',
        issues
      });

    } catch (error) {
      console.error('❌ Error checking system health:', error);
      
      // Set error state with meaningful message
      setSystemHealth(prev => ({
        ...prev,
        status: 'error',
        activeJobs: 0,
        activeChannels: 0,
        lastUpdate: 'Error',
        issues: ['Database connection failed', 'Unable to fetch system status']
      }));
    }
  };

  useEffect(() => {
    let isMounted = true;
    
    const safeRefresh = async () => {
      if (!isMounted) return;
      await refresh();
    };
    
    safeRefresh();
    const interval = setInterval(safeRefresh, 60000); // Refresh every minute

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  return { ...systemHealth, refresh };
};