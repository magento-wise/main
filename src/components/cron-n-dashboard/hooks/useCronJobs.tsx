// Updated: Fixed useRef import issue - 2025-01-15
import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';
import { CronJob, CronRun } from '../types/cronTypes';
import CronService from '../services/cronService';
import { formatDateSafe, formatTimeSafe, normalizeJobs } from '@/utils/dateHelpers';
import { 
  DashboardStats, 
  SearchFilterState,
  JobCreationRequest,
  JobUpdateRequest
} from '../types/cronTypes';

// Helper function to explain Supabase errors
function explainSupabaseError(e: any) {
  // supabase-js error shape or fetch/network
  const msg = e?.message ?? "";
  const d   = e?.details ?? "";
  const h   = e?.hint ?? "";
  const n   = e?.name ?? "";
  return [n, msg, d, h].filter(Boolean).join(" | ");
}

const cronService = CronService.getInstance();

export const useCronJobs = () => {
  const queryClient = useQueryClient();
  const [searchFilterState, setSearchFilterState] = useState<SearchFilterState>({
    searchTerm: '',
    statusFilter: 'all',
    sortBy: 'id',
    sortOrder: 'asc'
  });
  
  const [selectedJob, setSelectedJob] = useState<CronJob | null>(null);
  const [lastCheckTime, setLastCheckTime] = useState<Date>(new Date());
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // Next run countdown state for each job
  const [nextRunCountdowns, setNextRunCountdowns] = useState<Record<number, number>>({});
  
  // Main jobs query with real-time updates
  const {
    data: jobs = [],
    isLoading: jobsLoading,
    error: jobsError,
    refetch: refetchJobs
  } = useQuery({
    queryKey: ['cronJobs', searchFilterState],
    queryFn: async () => {
      console.log('🔄 useCronJobs: Fetching jobs with filters:', searchFilterState);
      const response = await cronService.getAllJobs();
      
      if (!response.success) {
        throw new Error(response.error || 'Failed to fetch jobs');
      }

      const filteredJobs = filterJobs(response.data || [], searchFilterState);
      const sortedJobs = sortJobs(filteredJobs, searchFilterState.sortBy, searchFilterState.sortOrder);
      
      // Normalize jobs to ensure safe date handling
      const normalizedJobs = normalizeJobs(sortedJobs);
      
      setLastCheckTime(cronService.getLastCheckTime());
      console.log(`✅ useCronJobs: Fetched ${normalizedJobs.length} jobs`);
      
      return normalizedJobs;
    },
    refetchInterval: 30000, // Refresh every 30 seconds
    refetchIntervalInBackground: true,
    staleTime: 15000, // Consider data stale after 15 seconds
    gcTime: 5 * 60 * 1000, // Keep in cache for 5 minutes
  });
  
  // Dashboard stats query
  const {
    data: stats,
    isLoading: statsLoading,
    error: statsError
  } = useQuery({
    queryKey: ['cronStats'],
    queryFn: async () => {
      console.log('🔄 useCronJobs: Fetching dashboard stats...');
      const response = await cronService.getDashboardStats();
      
      if (!response.success) {
        throw new Error(response.error || 'Failed to fetch stats');
      }

      console.log('✅ useCronJobs: Stats fetched:', response.data);
      return response.data;
    },
    refetchInterval: 15000, // Refresh stats every 15 seconds
    refetchIntervalInBackground: true,
  });
  
  // Job history query
  const {
    data: jobHistory = [],
    isLoading: historyLoading,
    error: historyError,
    refetch: refetchHistory
  } = useQuery({
    queryKey: ['cronJobHistory', selectedJob?.jobid],
    queryFn: async () => {
      if (!selectedJob) return [];
      
      console.log(`🔄 useCronJobs: Fetching history for job ${selectedJob.jobid}...`);
      const response = await cronService.getJobHistory(selectedJob.jobid);
      
      if (!response.success) {
        throw new Error(response.error || 'Failed to fetch job history');
      }

      console.log(`✅ useCronJobs: Fetched ${response.data?.length || 0} history entries`);
      return response.data || [];
    },
    enabled: !!selectedJob,
    refetchInterval: selectedJob ? 10000 : false, // Refresh history every 10 seconds if job is selected
  });
  
  // Mutations
  const toggleJobMutation = useMutation({
    mutationFn: async ({ jobId, active }: { jobId: number; active: boolean }) => {
      console.log(`🔄 useCronJobs: Toggling job ${jobId} to ${active ? 'active' : 'inactive'}...`);
      const response = await cronService.toggleJob(jobId, active);
      
      if (!response.success) {
        throw new Error(response.error || 'Failed to toggle job');
      }

      return response.data;
    },
    onSuccess: () => {
      console.log('✅ useCronJobs: Job toggled successfully');
      queryClient.invalidateQueries({ queryKey: ['cronJobs'] });
      queryClient.invalidateQueries({ queryKey: ['cronStats'] });
      toast({
        title: "Success",
        description: "Job status updated successfully",
      });
    },
    onError: (error: Error) => {
      console.error('❌ useCronJobs: Error toggling job:', error);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  const deleteJobMutation = useMutation({
    mutationFn: async (jobId: number) => {
      console.log(`🔄 useCronJobs: Deleting job ${jobId}...`);
      const response = await cronService.deleteJob(jobId);
      
      if (!response.success) {
        throw new Error(response.error || 'Failed to delete job');
      }

      return response.data;
    },
    onSuccess: () => {
      console.log('✅ useCronJobs: Job deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['cronJobs'] });
      queryClient.invalidateQueries({ queryKey: ['cronStats'] });
      setSelectedJob(null);
      toast({
        title: "Success",
        description: "Job deleted successfully",
      });
    },
    onError: (error: Error) => {
      console.error('❌ useCronJobs: Error deleting job:', error);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  const duplicateJobMutation = useMutation({
    mutationFn: async (jobId: number) => {
      console.log(`🔄 useCronJobs: Duplicating job ${jobId}...`);
      const response = await cronService.duplicateJob(jobId);
      
      if (!response.success) {
        throw new Error(response.error || 'Failed to duplicate job');
      }

      return response.data;
    },
    onSuccess: () => {
      console.log('✅ useCronJobs: Job duplicated successfully');
      queryClient.invalidateQueries({ queryKey: ['cronJobs'] });
      queryClient.invalidateQueries({ queryKey: ['cronStats'] });
      toast({
        title: "Success",
        description: "Job duplicated successfully",
      });
    },
    onError: (error: Error) => {
      console.error('❌ useCronJobs: Error duplicating job:', error);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  const runJobMutation = useMutation({
    mutationFn: async (jobId: number) => {
      console.log(`🔄 useCronJobs: Running job ${jobId}...`);
      const response = await cronService.runJobNow(jobId);
      
      console.log(`📊 useCronJobs: Response from runJobNow:`, response);
      
      if (!response.success) {
        console.error(`❌ useCronJobs: Job execution failed:`, response.error);
        const errorMessage = explainSupabaseError(response.error);
        throw new Error(errorMessage || 'Failed to run job');
      }

      return response.data;
    },
    onSuccess: (data) => {
      console.log('✅ useCronJobs: Job executed successfully:', data);
      queryClient.invalidateQueries({ queryKey: ['cronJobs'] });
      queryClient.invalidateQueries({ queryKey: ['cronJobHistory'] });
      queryClient.invalidateQueries({ queryKey: ['cronStats'] });
      toast({
        title: "Success",
        description: data.message || "Job executed successfully",
      });
    },
    onError: (error: Error) => {
      console.error('❌ useCronJobs: Error running job:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      });
      const errorMessage = error instanceof Error ? error.message : String(error);
      toast({
        title: "Error",
        description: `Failed to run job: ${errorMessage}`,
        variant: "destructive",
      });
    },
  });
  
  // Manual refresh function
  const refreshData = useCallback(async () => {
    console.log('🔄 useCronJobs: Manual refresh triggered...');
    await Promise.all([
      refetchJobs(),
      refetchHistory(),
    ]);
    setLastCheckTime(new Date());
  }, [refetchJobs, refetchHistory]);
  
  // Enhanced refresh with visual feedback
  const refreshWithFeedback = useCallback(async () => {
    toast({
      title: "Refreshing",
      description: "Updating cron job data...",
    });
    
    await refreshData();
    
    toast({
      title: "Updated",
      description: `Last checked: ${formatTimeSafe(lastCheckTime)}`,
    });
  }, [refreshData, lastCheckTime]);
  
  // Filter and sort functions
  const filterJobs = useCallback((jobs: CronJob[], filters: SearchFilterState): CronJob[] => {
    return jobs.filter(job => {
      // Search filter
      if (filters.searchTerm) {
        const searchLower = filters.searchTerm.toLowerCase();
        const matchesSearch = 
          job.jobid.toString().includes(searchLower) ||
          job.command.toLowerCase().includes(searchLower) ||
          job.schedule.toLowerCase().includes(searchLower);
        
        if (!matchesSearch) return false;
      }

      // Status filter
      if (filters.statusFilter !== 'all') {
        switch (filters.statusFilter) {
          case 'active':
            if (!job.active) return false;
            break;
          case 'disabled':
            if (job.active) return false;
            break;
          case 'failed':
            if (job.successRate === undefined || job.successRate >= 100) return false;
            break;
        }
      }

      return true;
    });
  }, []);
  
  const sortJobs = useCallback((jobs: CronJob[], sortBy: string, sortOrder: 'asc' | 'desc'): CronJob[] => {
    return [...jobs].sort((a, b) => {
      let comparison = 0;

      switch (sortBy) {
        case 'id':
          comparison = a.jobid - b.jobid;
          break;
        case 'lastRun':
          const aLastRun = a.lastRun?.getTime() || 0;
          const bLastRun = b.lastRun?.getTime() || 0;
          comparison = aLastRun - bLastRun;
          break;
        case 'nextRun':
          const aNextRun = a.nextRun?.getTime() || 0;
          const bNextRun = b.nextRun?.getTime() || 0;
          comparison = aNextRun - bNextRun;
          break;
        case 'frequency':
          comparison = a.schedule.localeCompare(b.schedule);
          break;
        case 'status':
          comparison = (a.active ? 1 : 0) - (b.active ? 1 : 0);
          break;
        default:
          comparison = 0;
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }, []);
  
  // Search and filter handlers
  const handleSearchChange = useCallback((searchTerm: string) => {
    setSearchFilterState(prev => ({ ...prev, searchTerm }));
  }, []);
  
  const handleStatusFilterChange = useCallback((statusFilter: 'all' | 'active' | 'disabled' | 'failed') => {
    setSearchFilterState(prev => ({ ...prev, statusFilter }));
  }, []);
  
  const handleSortChange = useCallback((sortBy: string, sortOrder: 'asc' | 'desc') => {
    setSearchFilterState(prev => ({ ...prev, sortBy: sortBy as any, sortOrder }));
  }, []);
  
  // Job selection handler
  const handleJobSelect = useCallback((job: CronJob) => {
    setSelectedJob(job);
  }, []);
  
  // Action handlers
  const handleToggleJob = useCallback(async (jobId: number, active: boolean) => {
    await toggleJobMutation.mutateAsync({ jobId, active });
  }, [toggleJobMutation]);
  
  const handleDeleteJob = useCallback(async (jobId: number) => {
    await deleteJobMutation.mutateAsync(jobId);
  }, [deleteJobMutation]);
  
  const handleDuplicateJob = useCallback(async (jobId: number) => {
    await duplicateJobMutation.mutateAsync(jobId);
  }, [duplicateJobMutation]);
  
  const handleRunJob = useCallback(async (jobId: number) => {
    console.log('🔄 handleRunJob called with jobId:', jobId);
    
    // Find the job
    const job = jobs.find(j => j.jobid === jobId);
    if (!job) {
      console.error('❌ Job not found:', jobId);
      toast({
        title: "Error",
        description: "Job not found",
        variant: "destructive",
      });
      return;
    }
    
    console.log('✅ Found job:', job);
    
    // Execute the job directly without countdown
    await runJobMutation.mutateAsync(jobId);
  }, [jobs, runJobMutation]);
  
  // Calculate next run countdown for each job
  const calculateNextRunCountdown = useCallback((job: CronJob): number => {
    try {
      // Parse cron expression to get next run time
      const cronParts = job.schedule.split(' ');
      if (cronParts.length !== 5) return 0;
      
      const [minute, hour, day, month, weekday] = cronParts;
      const now = new Date();
      
      // Simple calculation for next run (this is a basic implementation)
      // In a real implementation, you'd use a proper cron parser
      let nextRun = new Date(now);
      
      // For now, let's assume it runs every hour if minute is 0, every day if hour is 0, etc.
      if (minute === '0' && hour === '*') {
        // Every hour
        nextRun.setMinutes(0, 0, 0);
        nextRun.setHours(nextRun.getHours() + 1);
      } else if (minute === '0' && hour !== '*') {
        // Specific hour
        const targetHour = parseInt(hour);
        nextRun.setMinutes(0, 0, 0);
        nextRun.setHours(targetHour);
        if (nextRun <= now) {
          nextRun.setDate(nextRun.getDate() + 1);
        }
      } else {
        // Default: next minute
        nextRun.setSeconds(0, 0);
        nextRun.setMinutes(nextRun.getMinutes() + 1);
      }
      
      const diffMs = nextRun.getTime() - now.getTime();
      return Math.max(0, Math.floor(diffMs / 1000));
    } catch (error) {
      console.error('Error calculating next run:', error);
      return 0;
    }
  }, []);
  
  // Auto-refresh setup
  useEffect(() => {
    // Set up auto-refresh every 30 seconds
    refreshIntervalRef.current = setInterval(() => {
      console.log('🔄 useCronJobs: Auto-refresh triggered...');
      refetchJobs();
      if (selectedJob) {
        refetchHistory();
      }
      setLastCheckTime(new Date());
    }, 30000);

    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, [refetchJobs, refetchHistory, selectedJob]);

  // Update next run countdowns every second
  useEffect(() => {
    const countdownInterval = setInterval(() => {
      const newCountdowns: Record<number, number> = {};
      jobs.forEach(job => {
        newCountdowns[job.jobid] = calculateNextRunCountdown(job);
      });
      setNextRunCountdowns(newCountdowns);
    }, 1000);

    return () => clearInterval(countdownInterval);
  }, [jobs, calculateNextRunCountdown]);
  
  return {
    // Data
    jobs,
    stats,
    jobHistory,
    selectedJob,
    lastCheckTime,
    
    // Loading states
    jobsLoading,
    statsLoading,
    historyLoading,
    isToggling: toggleJobMutation.isPending,
    isDeleting: deleteJobMutation.isPending,
    isDuplicating: duplicateJobMutation.isPending,
    isRunning: runJobMutation.isPending,
    
    // Errors
    jobsError,
    statsError,
    historyError,
    
    // Actions
    refreshData,
    refreshWithFeedback,
    handleSearchChange,
    handleStatusFilterChange,
    handleSortChange,
    handleJobSelect,
    handleToggleJob,
    handleDeleteJob,
    handleDuplicateJob,
    handleRunJob,
    
    // Next run countdowns
    nextRunCountdowns,
    
    // Search state
    searchFilterState,
  };
};
