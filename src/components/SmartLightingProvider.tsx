import React, { createContext, useContext, useEffect } from 'react';
import { useSmartLighting, LightingEvent } from '@/hooks/useSmartLighting';

interface SmartLightingContextType {
  triggerLighting: (event: LightingEvent) => void;
  setAmbientMode: (traffic: 'low' | 'medium' | 'high') => void;
  emergencyLighting: (issueType: 'error' | 'loading' | 'warning') => void;
  stopLighting: () => void;
  isActive: boolean;
}

const SmartLightingContext = createContext<SmartLightingContextType | undefined>(undefined);

export const useSmartLightingContext = () => {
  const context = useContext(SmartLightingContext);
  if (!context) {
    throw new Error('useSmartLightingContext must be used within SmartLightingProvider');
  }
  return context;
};

interface SmartLightingProviderProps {
  children: React.ReactNode;
}

export const SmartLightingProvider: React.FC<SmartLightingProviderProps> = ({ children }) => {
  const {
    triggerLighting,
    setAmbientMode,
    emergencyLighting,
    stopLighting,
    isActive
  } = useSmartLighting();

  // Initialize ambient lighting on mount
  useEffect(() => {
    // Start with homepage load sequence
    triggerLighting('homepage_load');
    
    // Set ambient mode after 5 seconds
    const ambientTimer = setTimeout(() => {
      setAmbientMode('medium');
    }, 5000);

    return () => clearTimeout(ambientTimer);
  }, [triggerLighting, setAmbientMode]);

  return (
    <SmartLightingContext.Provider
      value={{
        triggerLighting,
        setAmbientMode,
        emergencyLighting,
        stopLighting,
        isActive
      }}
    >
      {children}
    </SmartLightingContext.Provider>
  );
};