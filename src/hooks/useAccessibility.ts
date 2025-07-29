import { useState, useEffect, useCallback } from 'react';

export interface AccessibilitySettings {
  highContrast: boolean;
  reducedMotion: boolean;
  fontSize: 'small' | 'medium' | 'large' | 'extra-large';
  keyboardNavigation: boolean;
  screenReaderMode: boolean;
  focusVisible: boolean;
  announcements: boolean;
}

const defaultSettings: AccessibilitySettings = {
  highContrast: false,
  reducedMotion: false,
  fontSize: 'medium',
  keyboardNavigation: true,
  screenReaderMode: false,
  focusVisible: true,
  announcements: true,
};

export const useAccessibility = () => {
  const [settings, setSettings] = useState<AccessibilitySettings>(() => {
    // Load from localStorage or use defaults
    const saved = localStorage.getItem('accessibility-settings');
    if (saved) {
      try {
        return { ...defaultSettings, ...JSON.parse(saved) };
      } catch {
        return defaultSettings;
      }
    }
    return defaultSettings;
  });

  const [announcements, setAnnouncements] = useState<string[]>([]);

  // Save settings to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('accessibility-settings', JSON.stringify(settings));
    applyAccessibilitySettings(settings);
  }, [settings]);

  // Detect system preferences
  useEffect(() => {
    const mediaQueries = {
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)'),
      highContrast: window.matchMedia('(prefers-contrast: high)'),
    };

    const handleMediaChange = () => {
      setSettings(prev => ({
        ...prev,
        reducedMotion: mediaQueries.reducedMotion.matches,
        highContrast: prev.highContrast || mediaQueries.highContrast.matches,
      }));
    };

    // Set initial values
    handleMediaChange();

    // Listen for changes
    mediaQueries.reducedMotion.addEventListener('change', handleMediaChange);
    mediaQueries.highContrast.addEventListener('change', handleMediaChange);

    return () => {
      mediaQueries.reducedMotion.removeEventListener('change', handleMediaChange);
      mediaQueries.highContrast.removeEventListener('change', handleMediaChange);
    };
  }, []);

  // Apply settings to document
  const applyAccessibilitySettings = useCallback((settings: AccessibilitySettings) => {
    const root = document.documentElement;
    
    // High contrast mode
    root.classList.toggle('high-contrast', settings.highContrast);
    
    // Reduced motion
    root.classList.toggle('reduced-motion', settings.reducedMotion);
    
    // Font size
    root.classList.remove('font-small', 'font-medium', 'font-large', 'font-extra-large');
    root.classList.add(`font-${settings.fontSize}`);
    
    // Focus visible
    root.classList.toggle('focus-visible', settings.focusVisible);
    
    // Screen reader mode
    root.classList.toggle('screen-reader-mode', settings.screenReaderMode);
  }, []);

  // Update individual setting
  const updateSetting = useCallback(<K extends keyof AccessibilitySettings>(
    key: K,
    value: AccessibilitySettings[K]
  ) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  }, []);

  // Announce message to screen readers
  const announce = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    if (!settings.announcements) return;

    setAnnouncements(prev => [...prev, message]);
    
    // Create temporary element for screen reader announcement
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', priority);
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'sr-only';
    announcement.textContent = message;
    
    document.body.appendChild(announcement);
    
    // Remove after announcement
    setTimeout(() => {
      document.body.removeChild(announcement);
      setAnnouncements(prev => prev.filter(a => a !== message));
    }, 1000);
  }, [settings.announcements]);

  // Keyboard navigation helpers
  const handleKeyboardNavigation = useCallback((event: KeyboardEvent) => {
    if (!settings.keyboardNavigation) return;

    // Skip links with Alt + S
    if (event.altKey && event.key === 's') {
      event.preventDefault();
      const skipLink = document.querySelector('[data-skip-link]') as HTMLElement;
      skipLink?.focus();
    }

    // Focus management for modals
    if (event.key === 'Escape') {
      const modal = document.querySelector('[role="dialog"][aria-modal="true"]');
      if (modal) {
        const closeButton = modal.querySelector('[data-close-modal]') as HTMLElement;
        closeButton?.click();
      }
    }

    // Tab trapping in modals
    if (event.key === 'Tab') {
      const modal = document.querySelector('[role="dialog"][aria-modal="true"]');
      if (modal) {
        trapFocus(event, modal);
      }
    }
  }, [settings.keyboardNavigation]);

  // Focus trapping utility
  const trapFocus = (event: KeyboardEvent, container: Element) => {
    const focusableElements = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    
    const firstElement = focusableElements[0] as HTMLElement;
    const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

    if (event.shiftKey) {
      if (document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      }
    } else {
      if (document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    }
  };

  // Set up keyboard event listeners
  useEffect(() => {
    document.addEventListener('keydown', handleKeyboardNavigation);
    return () => document.removeEventListener('keydown', handleKeyboardNavigation);
  }, [handleKeyboardNavigation]);

  // Reset to defaults
  const resetSettings = useCallback(() => {
    setSettings(defaultSettings);
  }, []);

  // Get current breakpoint for responsive design
  const [breakpoint, setBreakpoint] = useState<'mobile' | 'tablet' | 'desktop'>('desktop');

  useEffect(() => {
    const updateBreakpoint = () => {
      const width = window.innerWidth;
      if (width < 768) {
        setBreakpoint('mobile');
      } else if (width < 1024) {
        setBreakpoint('tablet');
      } else {
        setBreakpoint('desktop');
      }
    };

    updateBreakpoint();
    window.addEventListener('resize', updateBreakpoint);
    return () => window.removeEventListener('resize', updateBreakpoint);
  }, []);

  // Check if user prefers reduced motion
  const prefersReducedMotion = useCallback(() => {
    return settings.reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, [settings.reducedMotion]);

  // Get appropriate animation duration
  const getAnimationDuration = useCallback((defaultDuration: number) => {
    return prefersReducedMotion() ? 0 : defaultDuration;
  }, [prefersReducedMotion]);

  // Focus management utilities
  const focusManagement = {
    // Focus first focusable element in container
    focusFirst: (container: Element) => {
      const firstFocusable = container.querySelector(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      ) as HTMLElement;
      firstFocusable?.focus();
    },

    // Focus element by selector with fallback
    focusElement: (selector: string, fallbackSelector?: string) => {
      const element = document.querySelector(selector) as HTMLElement;
      if (element) {
        element.focus();
      } else if (fallbackSelector) {
        const fallback = document.querySelector(fallbackSelector) as HTMLElement;
        fallback?.focus();
      }
    },

    // Save and restore focus
    saveFocus: () => document.activeElement as HTMLElement,
    restoreFocus: (element: HTMLElement) => element?.focus(),
  };

  return {
    settings,
    updateSetting,
    resetSettings,
    announce,
    breakpoint,
    prefersReducedMotion,
    getAnimationDuration,
    focusManagement,
    announcements,
  };
};

// Utility function to check if element is visible to screen readers
export const isVisibleToScreenReader = (element: Element): boolean => {
  const style = window.getComputedStyle(element);
  return !(
    style.display === 'none' ||
    style.visibility === 'hidden' ||
    style.opacity === '0' ||
    element.hasAttribute('aria-hidden') ||
    element.getAttribute('aria-hidden') === 'true'
  );
};

// Utility function to generate unique IDs for accessibility
let idCounter = 0;
export const generateAccessibleId = (prefix: string = 'accessible'): string => {
  return `${prefix}-${++idCounter}`;
};

// Utility function to create accessible descriptions
export const createAccessibleDescription = (
  element: HTMLElement,
  description: string
): string => {
  const id = generateAccessibleId('description');
  
  const descriptionElement = document.createElement('div');
  descriptionElement.id = id;
  descriptionElement.className = 'sr-only';
  descriptionElement.textContent = description;
  
  element.parentNode?.appendChild(descriptionElement);
  element.setAttribute('aria-describedby', id);
  
  return id;
};

// Responsive hook
export const useResponsive = () => {
  const [breakpoint, setBreakpoint] = useState<'mobile' | 'tablet' | 'desktop'>('desktop');
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true);

  useEffect(() => {
    const updateBreakpoint = () => {
      const width = window.innerWidth;
      if (width < 768) {
        setBreakpoint('mobile');
        setIsMobile(true);
        setIsTablet(false);
        setIsDesktop(false);
      } else if (width < 1024) {
        setBreakpoint('tablet');
        setIsMobile(false);
        setIsTablet(true);
        setIsDesktop(false);
      } else {
        setBreakpoint('desktop');
        setIsMobile(false);
        setIsTablet(false);
        setIsDesktop(true);
      }
    };

    updateBreakpoint();
    window.addEventListener('resize', updateBreakpoint);
    return () => window.removeEventListener('resize', updateBreakpoint);
  }, []);

  return {
    breakpoint,
    isMobile,
    isTablet,
    isDesktop
  };
};