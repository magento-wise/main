import { useState, useCallback } from 'react';
import { toast } from '@/hooks/use-toast';

interface TimeFrameOption {
  value: string;
  label: string;
  days: number;
}

interface ProcessingState {
  isProcessing: boolean;
  isError: boolean;
  isSuccess: boolean;
  message: string;
  progress: number;
  currentTimeFrame: string;
}

const DEFAULT_TIME_FRAMES: TimeFrameOption[] = [
  { value: '1week', label: 'Last Week', days: 7 },
  { value: '1month', label: 'Last Month', days: 30 },
  { value: '3months', label: 'Last 3 Months', days: 90 },
  { value: '6months', label: 'Last 6 Months', days: 180 },
  { value: '1year', label: 'Last Year', days: 365 },
  { value: 'alltime', label: 'All Time', days: 0 }
];

export const useTimeFrameProcessing = () => {
  const [processingState, setProcessingState] = useState<ProcessingState>({
    isProcessing: false,
    isError: false,
    isSuccess: false,
    message: '',
    progress: 0,
    currentTimeFrame: '1month'
  });

  const [selectedTimeFrame, setSelectedTimeFrame] = useState<string>('1month');

  const startProcessing = useCallback(async (timeFrame: string) => {
    const timeFrameOption = DEFAULT_TIME_FRAMES.find(tf => tf.value === timeFrame);
    if (!timeFrameOption) return;

    setProcessingState({
      isProcessing: true,
      isError: false,
      isSuccess: false,
      message: `Processing article data for ${timeFrameOption.label}...`,
      progress: 0,
      currentTimeFrame: timeFrame
    });

    setSelectedTimeFrame(timeFrame);

    // Simulate processing with progress updates
    const simulateProcessing = async () => {
      try {
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        setProcessingState(prev => ({
          ...prev,
          progress: 25,
          message: `Analyzing article patterns for ${timeFrameOption.label}...`
        }));

        await new Promise(resolve => setTimeout(resolve, 1500));
        
        setProcessingState(prev => ({
          ...prev,
          progress: 50,
          message: `Calculating article amounts for ${timeFrameOption.label}...`
        }));

        await new Promise(resolve => setTimeout(resolve, 1000));
        
        setProcessingState(prev => ({
          ...prev,
          progress: 75,
          message: `Finalizing data for ${timeFrameOption.label}...`
        }));

        await new Promise(resolve => setTimeout(resolve, 500));
        
        setProcessingState(prev => ({
          ...prev,
          progress: 100,
          message: `Successfully processed article data for ${timeFrameOption.label}`,
          isProcessing: false,
          isSuccess: true
        }));

        // Auto-hide success message after 3 seconds
        setTimeout(() => {
          setProcessingState(prev => ({
            ...prev,
            isSuccess: false,
            message: ''
          }));
        }, 3000);

      } catch (error) {
        console.error('Error processing time frame:', error);
        setProcessingState(prev => ({
          ...prev,
          isProcessing: false,
          isError: true,
          message: `Failed to process article data for ${timeFrameOption.label}. Please try again.`
        }));
      }
    };

    simulateProcessing();
  }, []);

  const handleTimeFrameChange = useCallback((newTimeFrame: string) => {
    if (processingState.isProcessing) {
      toast({
        title: "Processing in Progress",
        description: "Please wait for the current processing to complete before changing time frames.",
        variant: "destructive"
      });
      return;
    }

    startProcessing(newTimeFrame);
  }, [processingState.isProcessing, startProcessing]);

  const retryProcessing = useCallback(() => {
    if (processingState.currentTimeFrame) {
      startProcessing(processingState.currentTimeFrame);
    }
  }, [processingState.currentTimeFrame, startProcessing]);

  const cancelProcessing = useCallback(() => {
    setProcessingState(prev => ({
      ...prev,
      isProcessing: false,
      isError: false,
      isSuccess: false,
      message: '',
      progress: 0
    }));
  }, []);

  const resetProcessing = useCallback(() => {
    setProcessingState({
      isProcessing: false,
      isError: false,
      isSuccess: false,
      message: '',
      progress: 0,
      currentTimeFrame: selectedTimeFrame
    });
  }, [selectedTimeFrame]);

  return {
    processingState,
    selectedTimeFrame,
    timeFrameOptions: DEFAULT_TIME_FRAMES,
    handleTimeFrameChange,
    retryProcessing,
    cancelProcessing,
    resetProcessing,
    startProcessing
  };
}; 