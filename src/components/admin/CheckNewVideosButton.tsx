import React from 'react';
import { Button } from '@/components/ui/button';
import { Play, Loader } from 'lucide-react';
import { useYouTubeMonitoring } from '@/hooks/admin/useYouTubeMonitoring';

const CheckNewVideosButton = () => {
  const { isRunning, runMonitoring, lastResult } = useYouTubeMonitoring();

  const handleCheckVideos = async () => {
    await runMonitoring();
  };

  return (
    <div className="space-y-4">
      <Button 
        onClick={handleCheckVideos}
        disabled={isRunning}
        className="w-full"
      >
        {isRunning ? (
          <>
            <Loader className="w-4 h-4 mr-2 animate-spin" />
            Checking for new videos...
          </>
        ) : (
          <>
            <Play className="w-4 h-4 mr-2" />
            Check for New Videos
          </>
        )}
      </Button>

      {lastResult && (
        <div className="p-4 bg-gray-100 rounded-lg">
          <h3 className="font-medium mb-2">Last Check Results:</h3>
          <p className="text-sm text-gray-600">
            Status: {lastResult.success ? 'Success' : 'Failed'}
          </p>
          {lastResult.success && (
            <>
              <p className="text-sm text-gray-600">
                Articles Created: {lastResult.articlesCreated || 0}
              </p>
              <p className="text-sm text-gray-600">
                Videos Processed: {lastResult.processed || 0}
              </p>
            </>
          )}
          {lastResult.error && (
            <p className="text-sm text-red-600">
              Error: {lastResult.error}
            </p>
          )}
          <p className="text-xs text-gray-400 mt-2">
            Duration: {lastResult.duration} | {lastResult.timestamp}
          </p>
        </div>
      )}
    </div>
  );
};

export default CheckNewVideosButton;