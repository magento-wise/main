import React, { useState, useEffect } from 'react';

interface ActiveCountdownTimerProps {
  lastRun: Date;
  nextRun: Date;
  className?: string;
}

export const ActiveCountdownTimer: React.FC<ActiveCountdownTimerProps> = ({ 
  lastRun, 
  nextRun, 
  className = "" 
}) => {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    console.log('🕐 ActiveCountdownTimer: Setting up interval');
    const interval = setInterval(() => {
      const newTime = new Date();
      console.log('🕐 ActiveCountdownTimer: Updating time to', newTime.toLocaleTimeString());
      setCurrentTime(newTime);
    }, 1000);

    return () => {
      console.log('🕐 ActiveCountdownTimer: Cleaning up interval');
      clearInterval(interval);
    };
  }, []);

  const formatTimeAgo = (date: Date): string => {
    const diffInSeconds = Math.floor((currentTime.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) {
      return `${diffInSeconds} seconds ago`;
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
    } else {
      const days = Math.floor(diffInSeconds / 86400);
      return `${days} day${days !== 1 ? 's' : ''} ago`;
    }
  };

  const formatCountdown = (date: Date): string => {
    const diffInSeconds = Math.floor((date.getTime() - currentTime.getTime()) / 1000);
    
    if (diffInSeconds <= 0) {
      return 'Now';
    }
    
    if (diffInSeconds < 60) {
      return `in ${diffInSeconds} seconds`;
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `in ${minutes} minute${minutes !== 1 ? 's' : ''}`;
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return `in ${hours} hour${hours !== 1 ? 's' : ''}`;
    } else {
      const days = Math.floor(diffInSeconds / 86400);
      return `in ${days} day${days !== 1 ? 's' : ''}`;
    }
  };

  return (
    <div className={`text-xs opacity-75 ${className}`}>
      <div>Last: {formatTimeAgo(lastRun)}</div>
      <div>Next: {formatCountdown(nextRun)}</div>
      <div className="text-green-400 text-xs">🕐 Live</div>
    </div>
  );
};

// Hook version for use in other components
export const useActiveTimer = (lastRun: Date, nextRun: Date) => {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const formatTimeAgo = (date: Date): string => {
    const diffInSeconds = Math.floor((currentTime.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) {
      return `${diffInSeconds} seconds ago`;
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
    } else {
      const days = Math.floor(diffInSeconds / 86400);
      return `${days} day${days !== 1 ? 's' : ''} ago`;
    }
  };

  const formatCountdown = (date: Date): string => {
    const diffInSeconds = Math.floor((date.getTime() - currentTime.getTime()) / 1000);
    
    if (diffInSeconds <= 0) {
      return 'Now';
    }
    
    if (diffInSeconds < 60) {
      return `in ${diffInSeconds} seconds`;
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `in ${minutes} minute${minutes !== 1 ? 's' : ''}`;
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return `in ${hours} hour${hours !== 1 ? 's' : ''}`;
    } else {
      const days = Math.floor(diffInSeconds / 86400);
      return `in ${days} day${days !== 1 ? 's' : ''}`;
    }
  };

  return {
    lastRunFormatted: formatTimeAgo(lastRun),
    nextRunFormatted: formatCountdown(nextRun),
    currentTime
  };
}; 