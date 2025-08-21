import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, Play, X, Clock } from 'lucide-react';
import { CronJob } from '../types/cronTypes';

interface CountdownTimerProps {
  job: CronJob;
  countdownSeconds: number;
  onExecute: () => void;
  onCancel: () => void;
  isVisible: boolean;
}

const CountdownTimer: React.FC<CountdownTimerProps> = ({
  job,
  countdownSeconds,
  onExecute,
  onCancel,
  isVisible
}) => {
  const [timeLeft, setTimeLeft] = useState(countdownSeconds);
  const [isCountingDown, setIsCountingDown] = useState(false);

  // Format time as mm:ss
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Start countdown
  const startCountdown = useCallback(() => {
    setIsCountingDown(true);
    setTimeLeft(countdownSeconds);
  }, [countdownSeconds]);

  // Reset countdown
  const resetCountdown = useCallback(() => {
    setIsCountingDown(false);
    setTimeLeft(countdownSeconds);
  }, [countdownSeconds]);

  // Handle cancel
  const handleCancel = useCallback(() => {
    resetCountdown();
    onCancel();
  }, [resetCountdown, onCancel]);

  // Handle execute
  const handleExecute = useCallback(() => {
    setIsCountingDown(false);
    onExecute();
  }, [onExecute]);

  // Countdown effect
  useEffect(() => {
    if (!isVisible) {
      resetCountdown();
      return;
    }

    if (isCountingDown && timeLeft > 0) {
      const timer = setTimeout(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);

      return () => clearTimeout(timer);
    } else if (isCountingDown && timeLeft === 0) {
      // Auto-execute when countdown reaches 0
      handleExecute();
    }
  }, [isVisible, isCountingDown, timeLeft, handleExecute, resetCountdown]);

  // Start countdown when component becomes visible
  useEffect(() => {
    if (isVisible && !isCountingDown) {
      startCountdown();
    }
  }, [isVisible, isCountingDown, startCountdown]);

  if (!isVisible) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50">
      <Card className="w-full max-w-md bg-gray-900 border-red-500/50 shadow-2xl">
        <CardHeader className="text-center pb-4">
          <div className="flex items-center justify-center mb-2">
            <AlertTriangle className="w-8 h-8 text-red-500 mr-2" />
            <CardTitle className="text-red-400">⚠️ Job Execution Warning</CardTitle>
          </div>
          <p className="text-gray-300 text-sm">
            You are about to execute a cron job manually
          </p>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Job Info */}
          <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
            <h3 className="font-semibold text-white mb-2">{job.jobname}</h3>
            <div className="space-y-1 text-sm text-gray-300">
              <p><span className="text-gray-400">Job ID:</span> {job.jobid}</p>
              <p><span className="text-gray-400">Schedule:</span> <code className="bg-gray-700 px-1 rounded">{job.schedule}</code></p>
              <p><span className="text-gray-400">Command:</span></p>
              <pre className="bg-gray-700 p-2 rounded text-xs overflow-x-auto">
                {job.command}
              </pre>
            </div>
          </div>

          {/* Countdown Display */}
          <div className="text-center">
            <div className="flex items-center justify-center mb-4">
              <Clock className="w-6 h-6 text-red-400 mr-2" />
              <span className="text-2xl font-bold text-red-400">
                {formatTime(timeLeft)}
              </span>
            </div>
            
            <div className="w-full bg-gray-700 rounded-full h-2 mb-4">
              <div 
                className="bg-gradient-to-r from-red-500 to-orange-500 h-2 rounded-full transition-all duration-1000 ease-linear"
                style={{ 
                  width: `${((countdownSeconds - timeLeft) / countdownSeconds) * 100}%` 
                }}
              />
            </div>
            
            <p className="text-gray-400 text-sm">
              {timeLeft > 0 
                ? `Job will execute in ${timeLeft} second${timeLeft !== 1 ? 's' : ''}`
                : 'Executing job...'
              }
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              onClick={handleCancel}
              variant="outline"
              className="flex-1 bg-gray-800 border-gray-600 text-white hover:bg-gray-700"
            >
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
            
            <Button
              onClick={handleExecute}
              className="flex-1 bg-red-600 hover:bg-red-700 text-white"
              disabled={timeLeft > 0}
            >
              <Play className="w-4 h-4 mr-2" />
              Execute Now
            </Button>
          </div>

          {/* Warning Message */}
          <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-3">
            <p className="text-red-300 text-xs">
              ⚠️ <strong>Warning:</strong> This will execute the job immediately. 
              Make sure you understand what this job does before proceeding.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CountdownTimer;
