
import { useEffect, useRef, useCallback } from 'react';
import { StrategySettings } from './types';
import { debounce } from 'lodash';

interface UseAutoSaveProps {
  settings: StrategySettings;
  onSave: () => Promise<void>;
  delay?: number;
  enabled?: boolean;
}

export const useAutoSave = ({ 
  settings, 
  onSave, 
  delay = 2000, 
  enabled = true 
}: UseAutoSaveProps) => {
  const previousSettings = useRef<StrategySettings | null>(null);
  const isInitialMount = useRef(true);

  // Create a debounced save function
  const debouncedSave = useCallback(
    debounce(async () => {
      if (!enabled) return;
      
      try {
        await onSave();
        console.log('Auto-save completed');
      } catch (error) {
        console.error('Auto-save failed:', error);
      }
    }, delay),
    [onSave, delay, enabled]
  );

  useEffect(() => {
    // Skip auto-save on initial mount
    if (isInitialMount.current) {
      isInitialMount.current = false;
      previousSettings.current = settings;
      return;
    }

    // Check if settings have actually changed
    if (previousSettings.current && JSON.stringify(previousSettings.current) !== JSON.stringify(settings)) {
      console.log('Settings changed, triggering auto-save...');
      debouncedSave();
    }

    previousSettings.current = settings;
  }, [settings, debouncedSave]);

  // Cleanup debounced function on unmount
  useEffect(() => {
    return () => {
      debouncedSave.cancel();
    };
  }, [debouncedSave]);

  return {
    triggerSave: debouncedSave,
    cancelSave: debouncedSave.cancel
  };
};
