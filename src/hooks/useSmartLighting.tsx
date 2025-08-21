import { useEffect, useRef, useState, useCallback } from 'react';

export interface LightingConfig {
  intensity: 'subtle' | 'moderate' | 'bright' | 'maximum';
  color: string;
  duration: number;
  pattern: 'pulse' | 'gradient' | 'flash' | 'breathe' | 'wave' | 'burst';
}

export type LightingEvent = 
  | 'homepage_load'
  | 'hero_scroll'
  | 'cta_hover'
  | 'demo_play'
  | 'pricing_view'
  | 'signup_complete'
  | 'aeo_geo_view'
  | 'youtube_demo'
  | 'authority_build'
  | 'conversion_event'
  | 'demo_mode'
  | 'emergency'
  | 'ambient';

const LIGHTING_CONFIGS: Record<LightingEvent, LightingConfig> = {
  homepage_load: {
    intensity: 'bright',
    color: 'from-blue-400 via-blue-500 to-white',
    duration: 3000,
    pattern: 'pulse'
  },
  hero_scroll: {
    intensity: 'moderate',
    color: 'from-blue-500 via-purple-500 to-indigo-500',
    duration: 2000,
    pattern: 'wave'
  },
  cta_hover: {
    intensity: 'bright',
    color: 'from-green-400 to-green-500',
    duration: 1000,
    pattern: 'pulse'
  },
  demo_play: {
    intensity: 'moderate',
    color: 'from-blue-400 to-blue-600',
    duration: 5000,
    pattern: 'flash'
  },
  pricing_view: {
    intensity: 'bright',
    color: 'from-amber-400 via-yellow-500 to-amber-600',
    duration: 2500,
    pattern: 'breathe'
  },
  signup_complete: {
    intensity: 'maximum',
    color: 'from-green-400 via-white to-purple-500',
    duration: 10000,
    pattern: 'burst'
  },
  aeo_geo_view: {
    intensity: 'moderate',
    color: 'from-red-500 via-blue-500 to-purple-500',
    duration: 4000,
    pattern: 'gradient'
  },
  youtube_demo: {
    intensity: 'moderate',
    color: 'from-red-500 via-orange-500 to-blue-500',
    duration: 3000,
    pattern: 'gradient'
  },
  authority_build: {
    intensity: 'bright',
    color: 'from-gray-600 via-gray-300 to-white',
    duration: 5000,
    pattern: 'pulse'
  },
  conversion_event: {
    intensity: 'maximum',
    color: 'from-green-400 to-green-500',
    duration: 3000,
    pattern: 'burst'
  },
  demo_mode: {
    intensity: 'moderate',
    color: 'from-blue-400 to-purple-500',
    duration: 2000,
    pattern: 'wave'
  },
  emergency: {
    intensity: 'bright',
    color: 'from-red-400 to-red-600',
    duration: 1000,
    pattern: 'flash'
  },
  ambient: {
    intensity: 'subtle',
    color: 'from-blue-400 to-blue-500',
    duration: 3000,
    pattern: 'breathe'
  }
};

const INTENSITY_LEVELS = {
  subtle: 25,
  moderate: 60,
  bright: 85,
  maximum: 100
};

export const useSmartLighting = () => {
  const [currentLighting, setCurrentLighting] = useState<LightingConfig | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [trafficLevel, setTrafficLevel] = useState<'low' | 'medium' | 'high'>('medium');
  const timeoutRef = useRef<NodeJS.Timeout>();
  const overlayRef = useRef<HTMLDivElement | null>(null);

  // Initialize lighting overlay
  useEffect(() => {
    if (!overlayRef.current) {
      const overlay = document.createElement('div');
      overlay.id = 'smart-lighting-overlay';
      overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        pointer-events: none;
        z-index: 9999;
        opacity: 0;
        transition: all 0.3s ease;
      `;
      document.body.appendChild(overlay);
      overlayRef.current = overlay;
    }

    return () => {
      if (overlayRef.current) {
        document.body.removeChild(overlayRef.current);
        overlayRef.current = null;
      }
    };
  }, []);

  const applyLighting = useCallback((config: LightingConfig) => {
    if (!overlayRef.current) return;

    const overlay = overlayRef.current;
    const intensity = INTENSITY_LEVELS[config.intensity];
    
    // Clear any existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Apply the lighting effect
    overlay.className = `bg-gradient-to-br ${config.color}`;
    overlay.style.opacity = `${intensity / 100 * 0.3}`; // Max 30% opacity for overlay
    
    // Add pattern-specific animations
    switch (config.pattern) {
      case 'pulse':
        overlay.style.animation = `smart-pulse ${config.duration / 2}ms ease-in-out infinite`;
        break;
      case 'breathe':
        overlay.style.animation = `smart-breathe ${config.duration}ms ease-in-out infinite`;
        break;
      case 'flash':
        overlay.style.animation = `smart-flash ${config.duration / 5}ms ease-in-out infinite`;
        break;
      case 'wave':
        overlay.style.animation = `smart-wave ${config.duration}ms ease-in-out`;
        break;
      case 'burst':
        overlay.style.animation = `smart-burst ${config.duration}ms ease-in-out`;
        break;
      case 'gradient':
        overlay.style.animation = `smart-gradient ${config.duration}ms ease-in-out`;
        break;
    }

    setIsActive(true);
    setCurrentLighting(config);

    // Auto-fade after duration
    timeoutRef.current = setTimeout(() => {
      overlay.style.opacity = '0';
      overlay.style.animation = 'none';
      setIsActive(false);
      setCurrentLighting(null);
    }, config.duration);
  }, []);

  const triggerLighting = useCallback((event: LightingEvent, customConfig?: Partial<LightingConfig>) => {
    const baseConfig = LIGHTING_CONFIGS[event];
    const config = customConfig ? { ...baseConfig, ...customConfig } : baseConfig;
    
    // Adjust intensity based on traffic level
    let adjustedConfig = { ...config };
    if (event === 'ambient') {
      switch (trafficLevel) {
        case 'high':
          adjustedConfig.intensity = 'moderate';
          adjustedConfig.duration = 2000;
          break;
        case 'low':
          adjustedConfig.intensity = 'subtle';
          adjustedConfig.duration = 4000;
          break;
      }
    }

    applyLighting(adjustedConfig);
  }, [applyLighting, trafficLevel]);

  const setAmbientMode = useCallback((traffic: 'low' | 'medium' | 'high') => {
    setTrafficLevel(traffic);
    // Apply immediate ambient lighting
    triggerLighting('ambient');
  }, [triggerLighting]);

  const emergencyLighting = useCallback((issueType: 'error' | 'loading' | 'warning') => {
    const colorMap = {
      error: 'from-red-400 to-red-600',
      loading: 'from-orange-400 to-orange-600',
      warning: 'from-yellow-400 to-yellow-600'
    };
    
    triggerLighting('emergency', {
      color: colorMap[issueType],
      pattern: issueType === 'loading' ? 'pulse' : 'flash'
    });
  }, [triggerLighting]);

  const stopLighting = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    if (overlayRef.current) {
      overlayRef.current.style.opacity = '0';
      overlayRef.current.style.animation = 'none';
    }
    setIsActive(false);
    setCurrentLighting(null);
  }, []);

  return {
    triggerLighting,
    setAmbientMode,
    emergencyLighting,
    stopLighting,
    isActive,
    currentLighting,
    trafficLevel
  };
};

// CSS for animations (to be added to index.css)
export const LIGHTING_ANIMATIONS = `
@keyframes smart-pulse {
  0%, 100% { opacity: 0.1; }
  50% { opacity: 0.3; }
}

@keyframes smart-breathe {
  0%, 100% { opacity: 0.1; transform: scale(1); }
  50% { opacity: 0.25; transform: scale(1.02); }
}

@keyframes smart-flash {
  0%, 100% { opacity: 0; }
  50% { opacity: 0.4; }
}

@keyframes smart-wave {
  0% { opacity: 0; transform: translateX(-100%); }
  50% { opacity: 0.3; }
  100% { opacity: 0; transform: translateX(100%); }
}

@keyframes smart-burst {
  0% { opacity: 0; transform: scale(0.8); }
  25% { opacity: 0.5; transform: scale(1.1); }
  50% { opacity: 0.3; transform: scale(1.05); }
  75% { opacity: 0.4; transform: scale(1.02); }
  100% { opacity: 0; transform: scale(1); }
}

@keyframes smart-gradient {
  0% { opacity: 0; filter: hue-rotate(0deg); }
  25% { opacity: 0.3; filter: hue-rotate(90deg); }
  50% { opacity: 0.25; filter: hue-rotate(180deg); }
  75% { opacity: 0.3; filter: hue-rotate(270deg); }
  100% { opacity: 0; filter: hue-rotate(360deg); }
}
`;