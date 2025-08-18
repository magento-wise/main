/**
 * Cleanup Verification Utilities
 * Tools for verifying proper cleanup in React components and hooks
 */

export interface CleanupTracker {
  componentName: string;
  mountTime: Date;
  unmountTime?: Date;
  timersCreated: number;
  timersCleanedUp: number;
  subscriptionsCreated: number;
  subscriptionsCleanedUp: number;
  eventListenersCreated: number;
  eventListenersCleanedUp: number;
  isCleanedUp: boolean;
}

export class ComponentCleanupMonitor {
  private static instance: ComponentCleanupMonitor | null = null;
  private trackers = new Map<string, CleanupTracker>();
  private isEnabled = process.env.NODE_ENV === 'development';

  static getInstance(): ComponentCleanupMonitor {
    if (!ComponentCleanupMonitor.instance) {
      ComponentCleanupMonitor.instance = new ComponentCleanupMonitor();
    }
    return ComponentCleanupMonitor.instance;
  }

  /**
   * Register a component for cleanup tracking
   */
  registerComponent(componentName: string, instanceId?: string): string {
    if (!this.isEnabled) return '';

    const trackerId = instanceId || `${componentName}-${Date.now()}-${Math.random()}`;
    
    this.trackers.set(trackerId, {
      componentName,
      mountTime: new Date(),
      timersCreated: 0,
      timersCleanedUp: 0,
      subscriptionsCreated: 0,
      subscriptionsCleanedUp: 0,
      eventListenersCreated: 0,
      eventListenersCleanedUp: 0,
      isCleanedUp: false
    });

    console.log(`📋 CleanupMonitor: Registered ${componentName} (${trackerId})`);
    return trackerId;
  }

  /**
   * Record timer creation
   */
  recordTimerCreated(trackerId: string): void {
    if (!this.isEnabled) return;
    
    const tracker = this.trackers.get(trackerId);
    if (tracker) {
      tracker.timersCreated++;
    }
  }

  /**
   * Record timer cleanup
   */
  recordTimerCleanedUp(trackerId: string): void {
    if (!this.isEnabled) return;
    
    const tracker = this.trackers.get(trackerId);
    if (tracker) {
      tracker.timersCleanedUp++;
    }
  }

  /**
   * Record subscription creation
   */
  recordSubscriptionCreated(trackerId: string): void {
    if (!this.isEnabled) return;
    
    const tracker = this.trackers.get(trackerId);
    if (tracker) {
      tracker.subscriptionsCreated++;
    }
  }

  /**
   * Record subscription cleanup
   */
  recordSubscriptionCleanedUp(trackerId: string): void {
    if (!this.isEnabled) return;
    
    const tracker = this.trackers.get(trackerId);
    if (tracker) {
      tracker.subscriptionsCleanedUp++;
    }
  }

  /**
   * Record event listener creation
   */
  recordEventListenerCreated(trackerId: string): void {
    if (!this.isEnabled) return;
    
    const tracker = this.trackers.get(trackerId);
    if (tracker) {
      tracker.eventListenersCreated++;
    }
  }

  /**
   * Record event listener cleanup
   */
  recordEventListenerCleanedUp(trackerId: string): void {
    if (!this.isEnabled) return;
    
    const tracker = this.trackers.get(trackerId);
    if (tracker) {
      tracker.eventListenersCleanedUp++;
    }
  }

  /**
   * Mark component as unmounted and verify cleanup
   */
  unregisterComponent(trackerId: string): CleanupTracker | null {
    if (!this.isEnabled) return null;
    
    const tracker = this.trackers.get(trackerId);
    if (!tracker) return null;

    tracker.unmountTime = new Date();
    tracker.isCleanedUp = 
      tracker.timersCreated === tracker.timersCleanedUp &&
      tracker.subscriptionsCreated === tracker.subscriptionsCleanedUp &&
      tracker.eventListenersCreated === tracker.eventListenersCleanedUp;

    // Log cleanup status
    if (tracker.isCleanedUp) {
      console.log(`✅ CleanupMonitor: ${tracker.componentName} cleaned up properly`);
    } else {
      console.warn(`⚠️ CleanupMonitor: ${tracker.componentName} has potential memory leaks:`, {
        timersNotCleaned: tracker.timersCreated - tracker.timersCleanedUp,
        subscriptionsNotCleaned: tracker.subscriptionsCreated - tracker.subscriptionsCleanedUp,
        eventListenersNotCleaned: tracker.eventListenersCreated - tracker.eventListenersCleanedUp
      });
    }

    // Remove from tracking after a delay to allow for debugging
    setTimeout(() => {
      this.trackers.delete(trackerId);
    }, 5000);

    return tracker;
  }

  /**
   * Get all active trackers
   */
  getActiveTrackers(): CleanupTracker[] {
    return Array.from(this.trackers.values()).filter(t => !t.unmountTime);
  }

  /**
   * Get cleanup report for all components
   */
  getCleanupReport(): {
    totalComponents: number;
    activeComponents: number;
    cleanedUpProperly: number;
    potentialLeaks: number;
    details: CleanupTracker[];
  } {
    const allTrackers = Array.from(this.trackers.values());
    const activeComponents = allTrackers.filter(t => !t.unmountTime).length;
    const unmountedComponents = allTrackers.filter(t => t.unmountTime);
    const cleanedUpProperly = unmountedComponents.filter(t => t.isCleanedUp).length;
    const potentialLeaks = unmountedComponents.filter(t => !t.isCleanedUp).length;

    return {
      totalComponents: allTrackers.length,
      activeComponents,
      cleanedUpProperly,
      potentialLeaks,
      details: allTrackers
    };
  }

  /**
   * Clear all tracking data
   */
  clear(): void {
    this.trackers.clear();
  }
}

/**
 * Hook for automatic cleanup tracking in components
 */
import { useEffect, useRef } from 'react';

export const useCleanupTracking = (componentName: string) => {
  const trackerIdRef = useRef<string>('');
  const monitor = ComponentCleanupMonitor.getInstance();

  useEffect(() => {
    // Register component on mount
    trackerIdRef.current = monitor.registerComponent(componentName);

    return () => {
      // Unregister component on unmount
      if (trackerIdRef.current) {
        monitor.unregisterComponent(trackerIdRef.current);
      }
    };
  }, [componentName, monitor]);

  return {
    trackerId: trackerIdRef.current,
    recordTimerCreated: () => monitor.recordTimerCreated(trackerIdRef.current),
    recordTimerCleanedUp: () => monitor.recordTimerCleanedUp(trackerIdRef.current),
    recordSubscriptionCreated: () => monitor.recordSubscriptionCreated(trackerIdRef.current),
    recordSubscriptionCleanedUp: () => monitor.recordSubscriptionCleanedUp(trackerIdRef.current),
    recordEventListenerCreated: () => monitor.recordEventListenerCreated(trackerIdRef.current),
    recordEventListenerCleanedUp: () => monitor.recordEventListenerCleanedUp(trackerIdRef.current)
  };
};

/**
 * Enhanced memory manager with cleanup tracking
 */
import { useMemoryManager, useComponentCleanup, useEnhancedDashboardCleanup } from './memoryManagement';

export const useTrackedMemoryManager = (componentName: string) => {
  const memoryManager = useMemoryManager();
  const cleanupTracker = useCleanupTracking(componentName);

  // Wrap memory manager methods to track usage
  const trackedManager = {
    setInterval: (callback: () => void, delay: number, name?: string) => {
      cleanupTracker.recordTimerCreated();
      const timerId = memoryManager.setInterval(callback, delay, name);
      
      // The cleanup will be tracked when the memory manager is destroyed
      return timerId;
    },

    setTimeout: (callback: () => void, delay: number, name?: string) => {
      cleanupTracker.recordTimerCreated();
      const timerId = memoryManager.setTimeout(callback, delay, name);
      
      // Timeouts auto-cleanup, so record cleanup immediately after execution
      const wrappedCallback = () => {
        callback();
        cleanupTracker.recordTimerCleanedUp();
      };
      
      return memoryManager.setTimeout(wrappedCallback, delay, name);
    },

    clearTimer: (timerId: string) => {
      const result = memoryManager.clearTimer(timerId);
      if (result) {
        cleanupTracker.recordTimerCleanedUp();
      }
      return result;
    },

    addSubscription: (name: string, cleanup: () => void) => {
      cleanupTracker.recordSubscriptionCreated();
      
      const wrappedCleanup = () => {
        cleanup();
        cleanupTracker.recordSubscriptionCleanedUp();
      };
      
      memoryManager.addSubscription(name, wrappedCleanup);
    },

    removeSubscription: (name: string) => {
      const result = memoryManager.removeSubscription(name);
      if (result) {
        cleanupTracker.recordSubscriptionCleanedUp();
      }
      return result;
    },

    destroy: () => {
      // Record cleanup for all remaining resources
      const debugInfo = memoryManager.getDebugInfo();
      for (let i = 0; i < debugInfo.timers.length; i++) {
        cleanupTracker.recordTimerCleanedUp();
      }
      for (let i = 0; i < debugInfo.subscriptions.length; i++) {
        cleanupTracker.recordSubscriptionCleanedUp();
      }
      
      memoryManager.destroy();
    },

    getDebugInfo: () => memoryManager.getDebugInfo()
  };

  return trackedManager;
};

/**
 * Enhanced dashboard memory manager with comprehensive tracking
 */
export const useTrackedEnhancedDashboardCleanup = (componentName: string) => {
  const enhancedCleanup = useEnhancedDashboardCleanup();
  const cleanupTracker = useCleanupTracking(componentName);

  return {
    ...enhancedCleanup,
    
    // Tracked memory manager methods
    createTrackedInterval: (callback: () => void, delay: number, name?: string) => {
      cleanupTracker.recordTimerCreated();
      return enhancedCleanup.memoryManager.setInterval(
        enhancedCleanup.createSafeCallback(callback), 
        delay, 
        name
      );
    },

    createTrackedTimeout: (callback: () => void, delay: number, name?: string) => {
      cleanupTracker.recordTimerCreated();
      return enhancedCleanup.memoryManager.setTimeout(
        enhancedCleanup.createSafeCallback(() => {
          callback();
          cleanupTracker.recordTimerCleanedUp();
        }), 
        delay, 
        name
      );
    },

    addTrackedSubscription: (name: string, cleanup: () => void) => {
      cleanupTracker.recordSubscriptionCreated();
      enhancedCleanup.memoryManager.addSubscription(name, () => {
        cleanup();
        cleanupTracker.recordSubscriptionCleanedUp();
      });
    },

    addTrackedEventListener: (element: EventTarget, event: string, handler: EventListener, options?: AddEventListenerOptions) => {
      cleanupTracker.recordEventListenerCreated();
      enhancedCleanup.componentCleanup.addEventListener(element, event, (...args) => {
        if (enhancedCleanup.isMountedRef.current && !enhancedCleanup.cancellableOperation.isCancelled()) {
          handler(...args);
        }
      }, options);
    }
  };
};

/**
 * Utility for checking cleanup status of all components
 */
export const checkComponentCleanup = (): void => {
  if (process.env.NODE_ENV !== 'development') return;

  const monitor = ComponentCleanupMonitor.getInstance();
  const report = monitor.getCleanupReport();

  console.group('🧹 Component Cleanup Report');
  console.log('📊 Summary:', {
    totalComponents: report.totalComponents,
    activeComponents: report.activeComponents,
    cleanedUpProperly: report.cleanedUpProperly,
    potentialLeaks: report.potentialLeaks
  });

  if (report.potentialLeaks > 0) {
    const leakyComponents = report.details.filter(t => t.unmountTime && !t.isCleanedUp);
    console.warn('⚠️ Components with potential leaks:', leakyComponents);
  }

  if (report.activeComponents > 10) {
    console.warn('⚠️ High number of active components. Consider component optimization.');
  }

  console.groupEnd();
};

// Global cleanup monitoring for development
if (process.env.NODE_ENV === 'development') {
  // Expose cleanup utilities globally for debugging
  (window as any).cleanupUtils = {
    check: checkComponentCleanup,
    getReport: () => ComponentCleanupMonitor.getInstance().getCleanupReport(),
    clear: () => ComponentCleanupMonitor.getInstance().clear()
  };

  // Periodic cleanup checking
  setInterval(() => {
    const monitor = ComponentCleanupMonitor.getInstance();
    const report = monitor.getCleanupReport();
    
    // Only log if there are issues
    if (report.potentialLeaks > 0 || report.activeComponents > 15) {
      checkComponentCleanup();
    }
  }, 300000); // Check every 5 minutes
}