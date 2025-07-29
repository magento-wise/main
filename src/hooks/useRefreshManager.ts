import { useState, useEffect, useRef } from 'react';

interface RefreshConfig {
  processing: number;    // 10 seconds when jobs are actively processing
  idle: number;         // 60 seconds when system is idle
  error: number;        // 30 seconds when errors detected
  offline: number;      // 30 seconds when offline
}

interface RefreshManagerOptions {
  isProcessing: boolean;
  hasErrors: boolean;
  isOnline: boolean;
  activeJobs: number;
  config?: Partial<RefreshConfig>;
}

const DEFAULT_CONFIG: RefreshConfig = {
  processing: 10000,  // 10 seconds
  idle: 60000,        // 1 minute
  error: 30000,       // 30 seconds
  offline: 30000      // 30 seconds
};

export const useRefreshManager = (
  callback: () => void | Promise<void>,
  options: RefreshManagerOptions
) => {
  const [currentInterval, setCurrentInterval] = useState<number>(DEFAULT_CONFIG.idle);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const callbackRef = useRef(callback);
  
  // Update callback ref when it changes
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  // Calculate optimal refresh interval based on system state
  const calculateInterval = (options: RefreshManagerOptions): number => {
    const config = { ...DEFAULT_CONFIG, ...options.config };
    
    if (!options.isOnline) {
      return config.offline;
    }
    
    if (options.hasErrors) {
      return config.error;
    }
    
    if (options.isProcessing && options.activeJobs > 0) {
      return config.processing;
    }
    
    return config.idle;
  };

  // Update interval when options change
  useEffect(() => {
    const newInterval = calculateInterval(options);
    
    if (newInterval !== currentInterval) {
      console.log(`🔄 Refresh interval changed: ${currentInterval}ms → ${newInterval}ms`);
      setCurrentInterval(newInterval);
      
      // Clear existing interval
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      
      // Set new interval
      intervalRef.current = setInterval(() => {
        callbackRef.current();
      }, newInterval);
    }
  }, [options.isProcessing, options.hasErrors, options.isOnline, options.activeJobs, currentInterval]);

  // Initial setup
  useEffect(() => {
    const interval = calculateInterval(options);
    setCurrentInterval(interval);
    
    intervalRef.current = setInterval(() => {
      callbackRef.current();
    }, interval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []); // Only run on mount

  // Manual refresh function
  const refresh = () => {
    callbackRef.current();
  };

  return {
    currentInterval,
    refresh
  };
};