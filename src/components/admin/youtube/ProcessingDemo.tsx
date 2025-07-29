import React, { useState, useEffect } from 'react';
import ProcessingStatusHeader from './ProcessingStatusHeader';

const ProcessingDemo: React.FC = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [stats, setStats] = useState({
    newVideosCount: 37,
    pendingCount: 18,
    processingCount: 0,
    completedCount: 12
  });

  const handleStartProcessing = () => {
    setIsProcessing(true);
    setStats(prev => ({
      ...prev,
      processingCount: 3
    }));

    // Simulate processing
    const interval = setInterval(() => {
      setStats(prev => {
        if (prev.newVideosCount > 0) {
          return {
            ...prev,
            newVideosCount: prev.newVideosCount - 1,
            processingCount: prev.processingCount + 1
          };
        } else if (prev.processingCount > 0) {
          return {
            ...prev,
            processingCount: prev.processingCount - 1,
            completedCount: prev.completedCount + 1
          };
        } else {
          clearInterval(interval);
          setIsProcessing(false);
          return prev;
        }
      });
    }, 3000);
  };

  const handlePauseProcessing = () => {
    setIsProcessing(false);
    setStats(prev => ({
      ...prev,
      processingCount: 0
    }));
  };

  const handleRefresh = () => {
    setStats({
      newVideosCount: 37,
      pendingCount: 18,
      processingCount: 0,
      completedCount: 12
    });
  };

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-white mb-6">Processing Status Demo</h1>
      
      <ProcessingStatusHeader
        newVideosCount={stats.newVideosCount}
        pendingCount={stats.pendingCount}
        processingCount={stats.processingCount}
        completedCount={stats.completedCount}
        isProcessing={isProcessing}
        onRefresh={handleRefresh}
        onStartProcessing={handleStartProcessing}
        onPauseProcessing={handlePauseProcessing}
      />

      <div className="text-center text-gray-400 text-sm">
        <p>This demo shows the processing status header with real-time updates.</p>
        <p>Click "Start Processing" to see the progress indicators in action.</p>
      </div>
    </div>
  );
};

export default ProcessingDemo; 