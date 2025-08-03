import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { YouTubeChannelService } from '@/services/YouTubeChannelService';

interface ProcessingStats {
  newVideosCount: number;
  pendingCount: number;
  processingCount: number;
  completedCount: number;
  totalItems: number;
  activeChannelsCount: number;
  articlesGeneratedThisMonth: number;
}

interface ProcessingStatus {
  isProcessing: boolean;
  progress: number;
  currentStep: string;
  estimatedTime: string;
  stats: ProcessingStats;
  error: string | null;
}

export const useProcessingStatus = () => {
  const [status, setStatus] = useState<ProcessingStatus>({
    isProcessing: false,
    progress: 0,
    currentStep: '',
    estimatedTime: '',
    stats: {
      newVideosCount: 0,
      pendingCount: 0,
      processingCount: 0,
      completedCount: 0,
      totalItems: 0,
      activeChannelsCount: 0,
      articlesGeneratedThisMonth: 0
    },
    error: null
  });

  const [isLoading, setIsLoading] = useState(false);

  // Fetch processing statistics
  const fetchProcessingStats = async () => {
    try {
      setIsLoading(true);
      
      // Get current user to filter articles by user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      
      if (userError || !user) {
        throw new Error('User not authenticated');
      }
      
      // Fetch articles in different states for the current user only
      const { data: newArticles, error: newError } = await supabase
        .from('articles')
        .select('id, status')
        .eq('status', 'new')
        .eq('is_active', true)
        .eq('user_id', user.id);

      const { data: pendingArticles, error: pendingError } = await supabase
        .from('articles')
        .select('id, status')
        .eq('status', 'pending')
        .eq('is_active', true)
        .eq('user_id', user.id);

      const { data: processingArticles, error: processingError } = await supabase
        .from('articles')
        .select('id, status')
        .eq('status', 'processing')
        .eq('is_active', true)
        .eq('user_id', user.id);

      const { data: completedArticles, error: completedError } = await supabase
        .from('articles')
        .select('id, status')
        .eq('status', 'completed')
        .eq('is_active', true)
        .eq('user_id', user.id);

      if (newError || pendingError || processingError || completedError) {
        throw new Error('Failed to fetch processing statistics');
      }

      // Fetch user's active channels count
      const userChannels = await YouTubeChannelService.getUserChannels();
      const activeChannelsCount = userChannels.length;

      // Fetch articles generated this month for the current user
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const { data: monthlyArticles, error: monthlyError } = await supabase
        .from('articles')
        .select('id')
        .eq('user_id', user.id)
        .gte('created_at', startOfMonth.toISOString());

      if (monthlyError) {
        console.warn('Failed to fetch monthly articles count:', monthlyError);
      }

      const stats: ProcessingStats = {
        newVideosCount: newArticles?.length || 0,
        pendingCount: pendingArticles?.length || 0,
        processingCount: processingArticles?.length || 0,
        completedCount: completedArticles?.length || 0,
        totalItems: (newArticles?.length || 0) + (pendingArticles?.length || 0) + 
                   (processingArticles?.length || 0) + (completedArticles?.length || 0),
        activeChannelsCount,
        articlesGeneratedThisMonth: monthlyArticles?.length || 0
      };

      setStatus(prev => ({
        ...prev,
        stats,
        error: null
      }));

    } catch (error) {
      console.error('Error fetching processing stats:', error);
      setStatus(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Unknown error'
      }));
    } finally {
      setIsLoading(false);
    }
  };

  // Start processing
  const startProcessing = async () => {
    try {
      setStatus(prev => ({
        ...prev,
        isProcessing: true,
        progress: 0,
        currentStep: 'Initializing...',
        error: null
      }));

      // Call the processing endpoint
      const response = await fetch('/api/start-processing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        throw new Error('Failed to start processing');
      }

      // Start progress simulation
      simulateProgress();

    } catch (error) {
      console.error('Error starting processing:', error);
      setStatus(prev => ({
        ...prev,
        isProcessing: false,
        error: error instanceof Error ? error.message : 'Failed to start processing'
      }));
    }
  };

  // Pause processing
  const pauseProcessing = async () => {
    try {
      const response = await fetch('/api/pause-processing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        throw new Error('Failed to pause processing');
      }

      setStatus(prev => ({
        ...prev,
        isProcessing: false,
        currentStep: 'Paused'
      }));

    } catch (error) {
      console.error('Error pausing processing:', error);
      setStatus(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to pause processing'
      }));
    }
  };

  // Simulate progress updates
  const simulateProgress = () => {
    const interval = setInterval(() => {
      setStatus(prev => {
        if (prev.progress >= 100) {
          clearInterval(interval);
          return {
            ...prev,
            isProcessing: false,
            progress: 100,
            currentStep: 'Completed'
          };
        }

        const newProgress = prev.progress + Math.random() * 3;
        let currentStep = prev.currentStep;

        if (newProgress < 20) currentStep = 'Analyzing videos...';
        else if (newProgress < 40) currentStep = 'Extracting content...';
        else if (newProgress < 60) currentStep = 'Generating articles...';
        else if (newProgress < 80) currentStep = 'Creating banners...';
        else if (newProgress < 95) currentStep = 'Finalizing...';
        else currentStep = 'Completing...';

        return {
          ...prev,
          progress: newProgress,
          currentStep
        };
      });
    }, 3000);

    return () => clearInterval(interval);
  };

  // Calculate estimated time
  const calculateEstimatedTime = () => {
    const totalItems = status.stats.newVideosCount + status.stats.pendingCount;
    const estimatedMinutes = Math.ceil(totalItems * 2.5); // ~2.5 minutes per item
    const hours = Math.floor(estimatedMinutes / 60);
    const minutes = estimatedMinutes % 60;
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  };

  // Refresh data
  const refresh = async () => {
    await fetchProcessingStats();
  };

  // Auto-refresh every 30 seconds
  useEffect(() => {
    fetchProcessingStats();
    
    const interval = setInterval(fetchProcessingStats, 30000);
    return () => clearInterval(interval);
  }, []);

  // Update estimated time when stats change
  useEffect(() => {
    const estimatedTime = calculateEstimatedTime();
    setStatus(prev => ({
      ...prev,
      estimatedTime
    }));
  }, [status.stats.newVideosCount, status.stats.pendingCount]);

  return {
    ...status,
    isLoading,
    startProcessing,
    pauseProcessing,
    refresh
  };
}; 