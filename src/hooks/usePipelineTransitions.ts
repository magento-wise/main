import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';

interface TransitionState {
  isTransitioning: boolean;
  progress: number;
  currentStage: string;
  previousStage?: string;
  error?: string;
}

interface PipelineTransitionHook {
  transitionState: TransitionState;
  initiateTransition: (fromStage: string, toStage: string) => void;
  updateProgress: (progress: number) => void;
  completeTransition: () => void;
  resetTransition: () => void;
}

export const usePipelineTransitions = (
  initialStage: string,
  onStageChange?: (newStage: string, oldStage: string) => void
): PipelineTransitionHook => {
  const { toast } = useToast();
  
  const [transitionState, setTransitionState] = useState<TransitionState>({
    isTransitioning: false,
    progress: 0,
    currentStage: initialStage,
    previousStage: undefined,
    error: undefined
  });

  const initiateTransition = useCallback((fromStage: string, toStage: string) => {
    setTransitionState(prev => ({
      ...prev,
      isTransitioning: true,
      progress: 0,
      previousStage: fromStage,
      currentStage: toStage,
      error: undefined
    }));

    // Show transition toast
    toast({
      title: "Stage Transition",
      description: `Moving from ${fromStage} to ${toStage}`,
      duration: 2000,
    });

    // Simulate progress updates
    let progress = 0;
    const progressInterval = setInterval(() => {
      progress += Math.random() * 20;
      if (progress >= 100) {
        clearInterval(progressInterval);
        progress = 100;
      }
      
      setTransitionState(prev => ({
        ...prev,
        progress: Math.min(progress, 100)
      }));
    }, 200);

    // Auto-complete after progress reaches 100%
    setTimeout(() => {
      clearInterval(progressInterval);
      setTransitionState(prev => ({
        ...prev,
        isTransitioning: false,
        progress: 100
      }));
      
      onStageChange?.(toStage, fromStage);
      
      toast({
        title: "Transition Complete",
        description: `Successfully moved to ${toStage}`,
        duration: 1500,
      });
    }, 2000);
  }, [toast, onStageChange]);

  const updateProgress = useCallback((progress: number) => {
    setTransitionState(prev => ({
      ...prev,
      progress: Math.max(0, Math.min(100, progress))
    }));
  }, []);

  const completeTransition = useCallback(() => {
    setTransitionState(prev => ({
      ...prev,
      isTransitioning: false,
      progress: 100,
      previousStage: undefined
    }));
  }, []);

  const resetTransition = useCallback(() => {
    setTransitionState(prev => ({
      ...prev,
      isTransitioning: false,
      progress: 0,
      previousStage: undefined,
      error: undefined
    }));
  }, []);

  return {
    transitionState,
    initiateTransition,
    updateProgress,
    completeTransition,
    resetTransition
  };
};