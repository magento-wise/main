/**
 * Memory Management Utilities
 * Provides utilities for proper cleanup of intervals, timeouts, and subscriptions
 * to prevent memory leaks in long-running sessions
 */

export interface CleanupFunction {
  (): void;
}

export interface TimerHandle {
  id: NodeJS.Timeout;
  type: 'interval' | 'timeout';
  callback: () => void;
  delay: number;
  created: Date;
}

/**
 * Timer Manager for tracking and cleaning up intervals and timeouts
 */
export class TimerManager {
  private timers = new Map<string, TimerHandle>();
  private isDestroyed = false;

  /**
   * Create a managed interval that will be automatically cleaned up
   */
  setInterval(callback: () => void, delay: number, name?: string): string {
    if (this.isDestroyed) {
      console.warn('TimerManager: Attempted to create interval after destruction');
      return '';
    }

    const id = setTimeout(() => {
      if (!this.isDestroyed) {
        callback();
        // Reschedule the interval
        const handle = this.timers.get(timerId);
        if (handle) {
          handle.id = setTimeout(arguments.callee, delay);
        }
      }
    }, delay);

    const timerId = name || `interval_${Date.now()}_${Math.random()}`;
    
    this.timers.set(timerId, {
      id,
      type: 'interval',
      callback,
      delay,
      created: new Date()
    });

    console.log(`⏰ TimerManager: Created interval "${timerId}" with ${delay}ms delay`);
    return timerId;
  }

  /**
   * Create a managed timeout that will be automatically cleaned up
   */
  setTimeout(callback: () => void, delay: number, name?: string): string {
    if (this.isDestroyed) {
      console.warn('TimerManager: Attempted to create timeout after destruction');
      return '';
    }

    const id = setTimeout(() => {
      if (!this.isDestroyed) {
        callback();
        // Remove from tracking since timeout is one-time
        this.timers.delete(timerId);
      }
    }, delay);

    const timerId = name || `timeout_${Date.now()}_${Math.random()}`;
    
    this.timers.set(timerId, {
      id,
      type: 'timeout',
      callback,
      delay,
      created: new Date()
    });

    console.log(`⏰ TimerManager: Created timeout "${timerId}" with ${delay}ms delay`);
    return timerId;
  }

  /**
   * Clear a specific timer by ID
   */
  clearTimer(timerId: string): boolean {
    const timer = this.timers.get(timerId);
    if (timer) {
      clearTimeout(timer.id);
      this.timers.delete(timerId);
      console.log(`⏰ TimerManager: Cleared ${timer.type} "${timerId}"`);
      return true;
    }
    return false;
  }

  /**
   * Clear all timers and destroy the manager
   */
  destroy(): void {
    if (this.isDestroyed) return;

    console.log(`🧹 TimerManager: Destroying ${this.timers.size} timers`);
    
    for (const [timerId, timer] of this.timers) {
      clearTimeout(timer.id);
      console.log(`⏰ TimerManager: Cleared ${timer.type} "${timerId}"`);
    }
    
    this.timers.clear();
    this.isDestroyed = true;
  }

  /**
   * Get information about active timers (for debugging)
   */
  getActiveTimers(): Array<{ id: string; type: string; delay: number; age: number }> {
    const now = new Date();
    return Array.from(this.timers.entries()).map(([id, timer]) => ({
      id,
      type: timer.type,
      delay: timer.delay,
      age: now.getTime() - timer.created.getTime()
    }));
  }

  /**
   * Check if manager is destroyed
   */
  isDestroyed(): boolean {
    return this.isDestroyed;
  }
}

/**
 * Subscription Manager for tracking and cleaning up event listeners and subscriptions
 */
export class SubscriptionManager {
  private subscriptions = new Map<string, CleanupFunction>();
  private isDestroyed = false;

  /**
   * Add a subscription with cleanup function
   */
  add(name: string, cleanup: CleanupFunction): void {
    if (this.isDestroyed) {
      console.warn('SubscriptionManager: Attempted to add subscription after destruction');
      return;
    }

    // Clean up existing subscription with same name
    this.remove(name);
    
    this.subscriptions.set(name, cleanup);
    console.log(`📡 SubscriptionManager: Added subscription "${name}"`);
  }

  /**
   * Remove a specific subscription
   */
  remove(name: string): boolean {
    const cleanup = this.subscriptions.get(name);
    if (cleanup) {
      try {
        cleanup();
        this.subscriptions.delete(name);
        console.log(`📡 SubscriptionManager: Removed subscription "${name}"`);
        return true;
      } catch (error) {
        console.error(`📡 SubscriptionManager: Error cleaning up subscription "${name}":`, error);
      }
    }
    return false;
  }

  /**
   * Clean up all subscriptions and destroy the manager
   */
  destroy(): void {
    if (this.isDestroyed) return;

    console.log(`🧹 SubscriptionManager: Destroying ${this.subscriptions.size} subscriptions`);
    
    for (const [name, cleanup] of this.subscriptions) {
      try {
        cleanup();
        console.log(`📡 SubscriptionManager: Cleaned up subscription "${name}"`);
      } catch (error) {
        console.error(`📡 SubscriptionManager: Error cleaning up subscription "${name}":`, error);
      }
    }
    
    this.subscriptions.clear();
    this.isDestroyed = true;
  }

  /**
   * Get active subscription names (for debugging)
   */
  getActiveSubscriptions(): string[] {
    return Array.from(this.subscriptions.keys());
  }
}

/**
 * Combined Memory Manager for comprehensive cleanup
 */
export class MemoryManager {
  private timers = new TimerManager();
  private subscriptions = new SubscriptionManager();
  private isDestroyed = false;

  /**
   * Create a managed interval
   */
  setInterval(callback: () => void, delay: number, name?: string): string {
    return this.timers.setInterval(callback, delay, name);
  }

  /**
   * Create a managed timeout
   */
  setTimeout(callback: () => void, delay: number, name?: string): string {
    return this.timers.setTimeout(callback, delay, name);
  }

  /**
   * Clear a specific timer
   */
  clearTimer(timerId: string): boolean {
    return this.timers.clearTimer(timerId);
  }

  /**
   * Add a subscription
   */
  addSubscription(name: string, cleanup: CleanupFunction): void {
    this.subscriptions.add(name, cleanup);
  }

  /**
   * Remove a subscription
   */
  removeSubscription(name: string): boolean {
    return this.subscriptions.remove(name);
  }

  /**
   * Destroy all managed resources
   */
  destroy(): void {
    if (this.isDestroyed) return;

    console.log('🧹 MemoryManager: Starting cleanup...');
    
    this.timers.destroy();
    this.subscriptions.destroy();
    this.isDestroyed = true;
    
    console.log('✅ MemoryManager: Cleanup complete');
  }

  /**
   * Get debug information about managed resources
   */
  getDebugInfo(): {
    timers: Array<{ id: string; type: string; delay: number; age: number }>;
    subscriptions: string[];
    isDestroyed: boolean;
  } {
    return {
      timers: this.timers.getActiveTimers(),
      subscriptions: this.subscriptions.getActiveSubscriptions(),
      isDestroyed: this.isDestroyed
    };
  }
}

/**
 * Hook for creating a memory manager that automatically cleans up on unmount
 */
import { useEffect, useRef, useCallback } from 'react';

export const useMemoryManager = (): MemoryManager => {
  const managerRef = useRef<MemoryManager | null>(null);
  const detectorRef = useRef<MemoryLeakDetector | null>(null);

  if (!managerRef.current) {
    managerRef.current = new MemoryManager();
    detectorRef.current = MemoryLeakDetector.getInstance();
    
    // Register with leak detector for monitoring
    detectorRef.current.registerManager(managerRef.current);
  }

  useEffect(() => {
    const manager = managerRef.current!;
    const detector = detectorRef.current!;
    
    return () => {
      console.log('🧹 useMemoryManager: Component unmounting, cleaning up...');
      
      // Log debug info before cleanup for development
      if (process.env.NODE_ENV === 'development') {
        const debugInfo = manager.getDebugInfo();
        if (debugInfo.timers.length > 0 || debugInfo.subscriptions.length > 0) {
          console.log('🧹 Cleaning up resources:', debugInfo);
        }
      }
      
      // Unregister from leak detector
      detector.unregisterManager(manager);
      
      // Destroy the manager
      manager.destroy();
    };
  }, []);

  return managerRef.current;
};

/**
 * Utility for creating safe async operations that can be cancelled
 */
export class CancellableOperation {
  private _isCancelled = false;
  private cleanup: CleanupFunction[] = [];

  /**
   * Check if operation was cancelled
   */
  isCancelled(): boolean {
    return this._isCancelled;
  }

  /**
   * Cancel the operation
   */
  cancel(): void {
    if (this._isCancelled) return;
    
    this._isCancelled = true;
    
    // Run all cleanup functions
    for (const cleanup of this.cleanup) {
      try {
        cleanup();
      } catch (error) {
        console.error('CancellableOperation: Error during cleanup:', error);
      }
    }
    
    this.cleanup.length = 0;
  }

  /**
   * Add a cleanup function to run when cancelled
   */
  addCleanup(cleanup: CleanupFunction): void {
    if (this._isCancelled) {
      cleanup();
      return;
    }
    
    this.cleanup.push(cleanup);
  }

  /**
   * Execute an async operation that can be cancelled
   */
  async execute<T>(operation: (signal: AbortSignal) => Promise<T>): Promise<T | null> {
    if (this._isCancelled) return null;
    
    const controller = new AbortController();
    this.addCleanup(() => controller.abort());
    
    try {
      return await operation(controller.signal);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return null; // Operation was cancelled
      }
      throw error;
    }
  }
}

/**
 * Hook for creating cancellable operations that automatically cancel on unmount
 */
export const useCancellableOperation = (): CancellableOperation => {
  const operationRef = useRef<CancellableOperation | null>(null);

  if (!operationRef.current) {
    operationRef.current = new CancellableOperation();
  }

  useEffect(() => {
    const operation = operationRef.current!;
    
    return () => {
      console.log('🚫 useCancellableOperation: Component unmounting, cancelling operations...');
      operation.cancel();
    };
  }, []);

  return operationRef.current;
};

/**
 * Enhanced timeout utility that can be cancelled
 */
export const createCancellableTimeout = (callback: () => void, delay: number): (() => void) => {
  let timeoutId: NodeJS.Timeout | null = null;
  let isCancelled = false;

  timeoutId = setTimeout(() => {
    if (!isCancelled) {
      callback();
    }
  }, delay);

  return () => {
    isCancelled = true;
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  };
};

/**
 * Hook for creating safe timeouts that automatically clean up on unmount
 */
export const useSafeTimeout = () => {
  const timeoutsRef = useRef<Set<() => void>>(new Set());

  const createTimeout = useCallback((callback: () => void, delay: number): (() => void) => {
    const cancel = createCancellableTimeout(callback, delay);
    timeoutsRef.current.add(cancel);
    
    // Return a cancel function that also removes from tracking
    return () => {
      cancel();
      timeoutsRef.current.delete(cancel);
    };
  }, []);

  useEffect(() => {
    return () => {
      console.log(`🧹 useSafeTimeout: Cleaning up ${timeoutsRef.current.size} timeouts`);
      timeoutsRef.current.forEach(cancel => cancel());
      timeoutsRef.current.clear();
    };
  }, []);

  return createTimeout;
};

/**
 * Hook for managing component mount state safely
 */
export const useMountedRef = () => {
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  return isMountedRef;
};

/**
 * Hook for creating safe async operations that check mount state
 */
export const useSafeAsync = () => {
  const isMountedRef = useMountedRef();
  const cancellableOperation = useCancellableOperation();

  const safeAsync = useCallback(async <T>(
    operation: () => Promise<T>,
    onSuccess?: (result: T) => void,
    onError?: (error: Error) => void
  ): Promise<T | null> => {
    if (!isMountedRef.current || cancellableOperation.isCancelled()) {
      return null;
    }

    try {
      const result = await operation();
      
      if (isMountedRef.current && !cancellableOperation.isCancelled()) {
        onSuccess?.(result);
        return result;
      }
      
      return null;
    } catch (error) {
      if (isMountedRef.current && !cancellableOperation.isCancelled()) {
        onError?.(error as Error);
      }
      throw error;
    }
  }, [isMountedRef, cancellableOperation]);

  return safeAsync;
};

/**
 * Enhanced memory leak detector for development
 */
export class MemoryLeakDetector {
  private static instance: MemoryLeakDetector | null = null;
  private managers = new Set<MemoryManager>();
  private componentManagers = new Set<ComponentCleanupManager>();
  private checkInterval: NodeJS.Timeout | null = null;
  private isEnabled = process.env.NODE_ENV === 'development';
  private sessionStartTime = Date.now();

  static getInstance(): MemoryLeakDetector {
    if (!MemoryLeakDetector.instance) {
      MemoryLeakDetector.instance = new MemoryLeakDetector();
    }
    return MemoryLeakDetector.instance;
  }

  registerManager(manager: MemoryManager): void {
    if (!this.isEnabled) return;
    
    this.managers.add(manager);
    
    if (!this.checkInterval && (this.managers.size > 0 || this.componentManagers.size > 0)) {
      this.startMonitoring();
    }
  }

  unregisterManager(manager: MemoryManager): void {
    if (!this.isEnabled) return;
    
    this.managers.delete(manager);
    
    if (this.managers.size === 0 && this.componentManagers.size === 0 && this.checkInterval) {
      this.stopMonitoring();
    }
  }

  registerComponentManager(manager: ComponentCleanupManager): void {
    if (!this.isEnabled) return;
    
    this.componentManagers.add(manager);
    
    if (!this.checkInterval && (this.managers.size > 0 || this.componentManagers.size > 0)) {
      this.startMonitoring();
    }
  }

  unregisterComponentManager(manager: ComponentCleanupManager): void {
    if (!this.isEnabled) return;
    
    this.componentManagers.delete(manager);
    
    if (this.managers.size === 0 && this.componentManagers.size === 0 && this.checkInterval) {
      this.stopMonitoring();
    }
  }

  private startMonitoring(): void {
    console.log('🔍 MemoryLeakDetector: Starting enhanced monitoring');
    
    this.checkInterval = setInterval(() => {
      this.checkForLeaks();
    }, 30000); // Check every 30 seconds
  }

  private stopMonitoring(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
      console.log('🔍 MemoryLeakDetector: Stopped monitoring');
    }
  }

  private checkForLeaks(): void {
    let totalTimers = 0;
    let totalSubscriptions = 0;
    let totalComponentTimers = 0;
    let totalComponentListeners = 0;
    let totalComponentSubscriptions = 0;

    const managerDetails: Array<{
      type: 'memory' | 'component';
      timers: number;
      subscriptions: number;
      listeners?: number;
      details: any;
    }> = [];

    // Check memory managers
    for (const manager of this.managers) {
      const debugInfo = manager.getDebugInfo();
      totalTimers += debugInfo.timers.length;
      totalSubscriptions += debugInfo.subscriptions.length;
      
      managerDetails.push({
        type: 'memory',
        timers: debugInfo.timers.length,
        subscriptions: debugInfo.subscriptions.length,
        details: debugInfo
      });
    }

    // Check component cleanup managers
    for (const manager of this.componentManagers) {
      const debugInfo = manager.getDebugInfo();
      totalComponentTimers += debugInfo.timers;
      totalComponentListeners += debugInfo.eventListeners;
      totalComponentSubscriptions += debugInfo.subscriptions;
      
      managerDetails.push({
        type: 'component',
        timers: debugInfo.timers,
        subscriptions: debugInfo.subscriptions,
        listeners: debugInfo.eventListeners,
        details: debugInfo
      });
    }

    const totalAllTimers = totalTimers + totalComponentTimers;
    const totalAllSubscriptions = totalSubscriptions + totalComponentSubscriptions;
    const sessionDurationMinutes = (Date.now() - this.sessionStartTime) / (1000 * 60);

    // Enhanced leak detection with session duration consideration
    const timerThreshold = Math.max(20, Math.floor(sessionDurationMinutes / 5)); // Increase threshold over time
    const subscriptionThreshold = Math.max(10, Math.floor(sessionDurationMinutes / 10));

    // Log warning if too many resources are active
    if (totalAllTimers > timerThreshold || totalAllSubscriptions > subscriptionThreshold) {
      console.warn('⚠️ MemoryLeakDetector: High resource usage detected', {
        sessionDurationMinutes: Math.round(sessionDurationMinutes),
        totalManagers: this.managers.size,
        totalComponentManagers: this.componentManagers.size,
        totalTimers: totalAllTimers,
        totalSubscriptions: totalAllSubscriptions,
        totalEventListeners: totalComponentListeners,
        thresholds: { timers: timerThreshold, subscriptions: subscriptionThreshold },
        details: managerDetails
      });
    }

    // Log info periodically for monitoring (less frequent for long sessions)
    const logInterval = Math.min(5, Math.max(1, Math.floor(sessionDurationMinutes / 10))); // Log every 1-5 checks
    if ((totalAllTimers > 0 || totalAllSubscriptions > 0) && Math.floor(sessionDurationMinutes) % logInterval === 0) {
      console.log('🔍 MemoryLeakDetector: Resource usage', {
        sessionDurationMinutes: Math.round(sessionDurationMinutes),
        memoryManagers: this.managers.size,
        componentManagers: this.componentManagers.size,
        timers: totalAllTimers,
        subscriptions: totalAllSubscriptions,
        eventListeners: totalComponentListeners
      });
    }
  }

  getGlobalStats(): {
    sessionDurationMinutes: number;
    activeMemoryManagers: number;
    activeComponentManagers: number;
    totalTimers: number;
    totalSubscriptions: number;
    totalEventListeners: number;
    details: Array<{ type: string; timers: number; subscriptions: number; listeners?: number; details: any }>;
  } {
    let totalTimers = 0;
    let totalSubscriptions = 0;
    let totalComponentTimers = 0;
    let totalComponentListeners = 0;
    let totalComponentSubscriptions = 0;
    const details: Array<{ type: string; timers: number; subscriptions: number; listeners?: number; details: any }> = [];

    // Check memory managers
    for (const manager of this.managers) {
      const debugInfo = manager.getDebugInfo();
      totalTimers += debugInfo.timers.length;
      totalSubscriptions += debugInfo.subscriptions.length;
      
      details.push({
        type: 'memory',
        timers: debugInfo.timers.length,
        subscriptions: debugInfo.subscriptions.length,
        details: debugInfo
      });
    }

    // Check component cleanup managers
    for (const manager of this.componentManagers) {
      const debugInfo = manager.getDebugInfo();
      totalComponentTimers += debugInfo.timers;
      totalComponentListeners += debugInfo.eventListeners;
      totalComponentSubscriptions += debugInfo.subscriptions;
      
      details.push({
        type: 'component',
        timers: debugInfo.timers,
        subscriptions: debugInfo.subscriptions,
        listeners: debugInfo.eventListeners,
        details: debugInfo
      });
    }

    return {
      sessionDurationMinutes: Math.round((Date.now() - this.sessionStartTime) / (1000 * 60)),
      activeMemoryManagers: this.managers.size,
      activeComponentManagers: this.componentManagers.size,
      totalTimers: totalTimers + totalComponentTimers,
      totalSubscriptions: totalSubscriptions + totalComponentSubscriptions,
      totalEventListeners: totalComponentListeners,
      details
    };
  }

  /**
   * Force cleanup of all managed resources (for testing or emergency cleanup)
   */
  forceCleanupAll(): void {
    console.log('🧹 MemoryLeakDetector: Force cleanup of all resources');
    
    for (const manager of this.managers) {
      try {
        manager.destroy();
      } catch (error) {
        console.error('Error during force cleanup of memory manager:', error);
      }
    }

    for (const manager of this.componentManagers) {
      try {
        manager.destroy();
      } catch (error) {
        console.error('Error during force cleanup of component manager:', error);
      }
    }

    this.managers.clear();
    this.componentManagers.clear();
    this.stopMonitoring();
  }
}

/**
 * Hook for global memory leak detection (development only)
 */
export const useMemoryLeakDetection = () => {
  const detector = MemoryLeakDetector.getInstance();
  
  return {
    getStats: () => detector.getGlobalStats(),
    isEnabled: process.env.NODE_ENV === 'development'
  };
};

/**
 * Global memory manager instance for components that can't use hooks
 */
export const globalMemoryManager = new MemoryManager();

/**
 * Enhanced cleanup utilities for components
 */
export class ComponentCleanupManager {
  private static instances = new Map<string, ComponentCleanupManager>();
  private timers = new Set<NodeJS.Timeout>();
  private eventListeners = new Map<string, { element: EventTarget; event: string; handler: EventListener }>();
  private subscriptions = new Map<string, () => void>();
  private isDestroyed = false;

  static getInstance(componentId: string): ComponentCleanupManager {
    if (!ComponentCleanupManager.instances.has(componentId)) {
      ComponentCleanupManager.instances.set(componentId, new ComponentCleanupManager());
    }
    return ComponentCleanupManager.instances.get(componentId)!;
  }

  /**
   * Add a timeout that will be automatically cleaned up
   */
  addTimeout(callback: () => void, delay: number): NodeJS.Timeout {
    if (this.isDestroyed) {
      console.warn('ComponentCleanupManager: Attempted to add timeout after destruction');
      return setTimeout(() => {}, 0);
    }

    const timeoutId = setTimeout(() => {
      if (!this.isDestroyed) {
        callback();
        this.timers.delete(timeoutId);
      }
    }, delay);

    this.timers.add(timeoutId);
    return timeoutId;
  }

  /**
   * Add an interval that will be automatically cleaned up
   */
  addInterval(callback: () => void, delay: number): NodeJS.Timeout {
    if (this.isDestroyed) {
      console.warn('ComponentCleanupManager: Attempted to add interval after destruction');
      return setInterval(() => {}, delay);
    }

    const intervalId = setInterval(() => {
      if (!this.isDestroyed) {
        callback();
      }
    }, delay);

    this.timers.add(intervalId);
    return intervalId;
  }

  /**
   * Add an event listener that will be automatically cleaned up
   */
  addEventListener(element: EventTarget, event: string, handler: EventListener, options?: AddEventListenerOptions): void {
    if (this.isDestroyed) {
      console.warn('ComponentCleanupManager: Attempted to add event listener after destruction');
      return;
    }

    const listenerId = `${event}_${Date.now()}_${Math.random()}`;
    element.addEventListener(event, handler, options);
    
    this.eventListeners.set(listenerId, { element, event, handler });
  }

  /**
   * Add a subscription that will be automatically cleaned up
   */
  addSubscription(name: string, cleanup: () => void): void {
    if (this.isDestroyed) {
      console.warn('ComponentCleanupManager: Attempted to add subscription after destruction');
      cleanup();
      return;
    }

    // Clean up existing subscription with same name
    this.removeSubscription(name);
    this.subscriptions.set(name, cleanup);
  }

  /**
   * Remove a specific subscription
   */
  removeSubscription(name: string): void {
    const cleanup = this.subscriptions.get(name);
    if (cleanup) {
      try {
        cleanup();
        this.subscriptions.delete(name);
      } catch (error) {
        console.error(`Error cleaning up subscription "${name}":`, error);
      }
    }
  }

  /**
   * Clear a specific timer
   */
  clearTimer(timerId: NodeJS.Timeout): void {
    if (this.timers.has(timerId)) {
      clearTimeout(timerId);
      this.timers.delete(timerId);
    }
  }

  /**
   * Destroy all managed resources
   */
  destroy(): void {
    if (this.isDestroyed) return;

    console.log(`🧹 ComponentCleanupManager: Destroying ${this.timers.size} timers, ${this.eventListeners.size} listeners, ${this.subscriptions.size} subscriptions`);

    // Clear all timers
    for (const timerId of this.timers) {
      clearTimeout(timerId);
    }
    this.timers.clear();

    // Remove all event listeners
    for (const [listenerId, { element, event, handler }] of this.eventListeners) {
      try {
        element.removeEventListener(event, handler);
      } catch (error) {
        console.error(`Error removing event listener "${listenerId}":`, error);
      }
    }
    this.eventListeners.clear();

    // Clean up all subscriptions
    for (const [name, cleanup] of this.subscriptions) {
      try {
        cleanup();
      } catch (error) {
        console.error(`Error cleaning up subscription "${name}":`, error);
      }
    }
    this.subscriptions.clear();

    this.isDestroyed = true;
  }

  /**
   * Get debug information
   */
  getDebugInfo() {
    return {
      timers: this.timers.size,
      eventListeners: this.eventListeners.size,
      subscriptions: this.subscriptions.size,
      isDestroyed: this.isDestroyed
    };
  }
}

/**
 * Hook for component-level cleanup management
 */
export const useComponentCleanup = (componentId?: string) => {
  const id = componentId || `component_${Date.now()}_${Math.random()}`;
  const cleanupManagerRef = useRef<ComponentCleanupManager | null>(null);

  if (!cleanupManagerRef.current) {
    cleanupManagerRef.current = ComponentCleanupManager.getInstance(id);
  }

  useEffect(() => {
    const manager = cleanupManagerRef.current!;
    
    return () => {
      console.log(`🧹 useComponentCleanup: Component "${id}" unmounting, cleaning up...`);
      manager.destroy();
      ComponentCleanupManager.instances.delete(id);
    };
  }, [id]);

  return cleanupManagerRef.current;
};

/**
 * Enhanced timeout utility with automatic cleanup
 */
export const useSafeTimeout = () => {
  const cleanup = useComponentCleanup();
  
  const createTimeout = useCallback((callback: () => void, delay: number): NodeJS.Timeout => {
    return cleanup.addTimeout(callback, delay);
  }, [cleanup]);

  const clearTimeout = useCallback((timerId: NodeJS.Timeout): void => {
    cleanup.clearTimer(timerId);
  }, [cleanup]);

  return { createTimeout, clearTimeout };
};

/**
 * Enhanced interval utility with automatic cleanup
 */
export const useSafeInterval = () => {
  const cleanup = useComponentCleanup();
  
  const createInterval = useCallback((callback: () => void, delay: number): NodeJS.Timeout => {
    return cleanup.addInterval(callback, delay);
  }, [cleanup]);

  const clearInterval = useCallback((intervalId: NodeJS.Timeout): void => {
    cleanup.clearTimer(intervalId);
  }, [cleanup]);

  return { createInterval, clearInterval };
};

/**
 * Enhanced event listener utility with automatic cleanup
 */
export const useSafeEventListener = () => {
  const cleanup = useComponentCleanup();
  
  const addEventListener = useCallback((
    element: EventTarget, 
    event: string, 
    handler: EventListener, 
    options?: AddEventListenerOptions
  ): void => {
    cleanup.addEventListener(element, event, handler, options);
  }, [cleanup]);

  return { addEventListener };
};

/**
 * Utility to ensure all enhanced dashboard hooks have proper cleanup
 */
export const useEnhancedDashboardCleanup = () => {
  const memoryManager = useMemoryManager();
  const componentCleanup = useComponentCleanup('enhanced-dashboard');
  const isMountedRef = useMountedRef();
  const cancellableOperation = useCancellableOperation();

  // Enhanced cleanup function that combines all cleanup mechanisms
  const createSafeCallback = useCallback(<T extends (...args: any[]) => any>(callback: T): T => {
    return ((...args: any[]) => {
      if (isMountedRef.current && !cancellableOperation.isCancelled()) {
        try {
          return callback(...args);
        } catch (error) {
          console.error('Enhanced dashboard callback error:', error);
        }
      }
    }) as T;
  }, [isMountedRef, cancellableOperation]);

  // Safe async callback wrapper
  const createSafeAsyncCallback = useCallback(<T extends (...args: any[]) => Promise<any>>(callback: T): T => {
    return (async (...args: any[]) => {
      if (isMountedRef.current && !cancellableOperation.isCancelled()) {
        try {
          return await cancellableOperation.execute(async () => callback(...args));
        } catch (error) {
          if (isMountedRef.current && !cancellableOperation.isCancelled()) {
            console.error('Enhanced dashboard async callback error:', error);
          }
        }
      }
    }) as T;
  }, [isMountedRef, cancellableOperation]);

  return {
    memoryManager,
    componentCleanup,
    isMountedRef,
    cancellableOperation,
    createSafeCallback,
    createSafeAsyncCallback
  };
};

/**
 * Enhanced hook specifically for dashboard processing status hooks
 * Provides comprehensive memory management for database queries and intervals
 */
export const useDashboardProcessingCleanup = (hookName: string) => {
  const memoryManager = useMemoryManager();
  const cancellableOperation = useCancellableOperation();
  const isMountedRef = useMountedRef();
  const componentCleanup = useComponentCleanup(`dashboard-${hookName}`);

  // Track active database queries for cleanup
  const activeQueriesRef = useRef(new Set<string>());

  // Safe database query wrapper with automatic cleanup
  const createSafeQuery = useCallback(<T>(
    queryName: string,
    queryFn: () => Promise<T>
  ): Promise<T | null> => {
    return cancellableOperation.execute(async (signal) => {
      if (!isMountedRef.current) return null;

      const queryId = `${hookName}-${queryName}-${Date.now()}`;
      activeQueriesRef.current.add(queryId);

      try {
        console.log(`🔍 ${hookName}: Starting query "${queryName}"`);
        
        // Check if cancelled before executing
        if (signal.aborted || !isMountedRef.current) {
          return null;
        }

        const result = await queryFn();
        
        // Check if cancelled after executing
        if (signal.aborted || !isMountedRef.current) {
          return null;
        }

        console.log(`✅ ${hookName}: Query "${queryName}" completed successfully`);
        return result;
      } catch (error) {
        if (signal.aborted || !isMountedRef.current) {
          console.log(`🚫 ${hookName}: Query "${queryName}" cancelled`);
          return null;
        }
        
        console.error(`❌ ${hookName}: Query "${queryName}" failed:`, error);
        throw error;
      } finally {
        activeQueriesRef.current.delete(queryId);
      }
    });
  }, [hookName, cancellableOperation, isMountedRef]);

  // Safe state update wrapper
  const createSafeStateUpdate = useCallback(<T>(
    stateName: string,
    updateFn: (value: T) => void
  ) => {
    return (value: T) => {
      if (isMountedRef.current && !cancellableOperation.isCancelled()) {
        try {
          console.log(`📊 ${hookName}: Updating state "${stateName}"`);
          updateFn(value);
        } catch (error) {
          console.error(`❌ ${hookName}: Error updating state "${stateName}":`, error);
        }
      } else {
        console.log(`🚫 ${hookName}: Skipped state update "${stateName}" - component unmounted or cancelled`);
      }
    };
  }, [hookName, isMountedRef, cancellableOperation]);

  // Safe interval creation with automatic cleanup
  const createSafeInterval = useCallback((
    intervalName: string,
    callback: () => void | Promise<void>,
    delay: number
  ): string => {
    const safeCallback = async () => {
      if (isMountedRef.current && !cancellableOperation.isCancelled()) {
        try {
          console.log(`⏰ ${hookName}: Executing interval "${intervalName}"`);
          await callback();
        } catch (error) {
          console.error(`❌ ${hookName}: Error in interval "${intervalName}":`, error);
        }
      }
    };

    const intervalId = memoryManager.setInterval(safeCallback, delay, `${hookName}-${intervalName}`);
    console.log(`⏰ ${hookName}: Created interval "${intervalName}" with ${delay}ms delay`);
    
    return intervalId;
  }, [hookName, memoryManager, isMountedRef, cancellableOperation]);

  // Safe timeout creation with automatic cleanup
  const createSafeTimeout = useCallback((
    timeoutName: string,
    callback: () => void | Promise<void>,
    delay: number
  ): string => {
    const safeCallback = async () => {
      if (isMountedRef.current && !cancellableOperation.isCancelled()) {
        try {
          console.log(`⏰ ${hookName}: Executing timeout "${timeoutName}"`);
          await callback();
        } catch (error) {
          console.error(`❌ ${hookName}: Error in timeout "${timeoutName}":`, error);
        }
      }
    };

    const timeoutId = memoryManager.setTimeout(safeCallback, delay, `${hookName}-${timeoutName}`);
    console.log(`⏰ ${hookName}: Created timeout "${timeoutName}" with ${delay}ms delay`);
    
    return timeoutId;
  }, [hookName, memoryManager, isMountedRef, cancellableOperation]);

  // Get debug information for monitoring
  const getDebugInfo = useCallback(() => {
    const memoryDebug = memoryManager.getDebugInfo();
    const componentDebug = componentCleanup.getDebugInfo();
    
    return {
      hookName,
      isMounted: isMountedRef.current,
      isCancelled: cancellableOperation.isCancelled(),
      activeQueries: activeQueriesRef.current.size,
      memoryManager: memoryDebug,
      componentCleanup: componentDebug,
      activeQueriesList: Array.from(activeQueriesRef.current)
    };
  }, [hookName, memoryManager, componentCleanup, isMountedRef, cancellableOperation]);

  // Cleanup function for manual cleanup if needed
  const forceCleanup = useCallback(() => {
    console.log(`🧹 ${hookName}: Force cleanup initiated`);
    
    // Cancel all operations
    cancellableOperation.cancel();
    
    // Clear active queries tracking
    activeQueriesRef.current.clear();
    
    console.log(`✅ ${hookName}: Force cleanup completed`);
  }, [hookName, cancellableOperation]);

  // Log cleanup on unmount for debugging
  useEffect(() => {
    return () => {
      const debugInfo = getDebugInfo();
      if (process.env.NODE_ENV === 'development') {
        console.log(`🧹 ${hookName}: Component unmounting, cleanup info:`, debugInfo);
      }
      
      // Clear active queries tracking
      activeQueriesRef.current.clear();
    };
  }, [hookName, getDebugInfo]);

  return {
    memoryManager,
    componentCleanup,
    isMountedRef,
    cancellableOperation,
    createSafeQuery,
    createSafeStateUpdate,
    createSafeInterval,
    createSafeTimeout,
    getDebugInfo,
    forceCleanup
  };
};

/**
 * Hook for monitoring memory usage in enhanced dashboard components
 */
export const useDashboardMemoryMonitor = (componentName: string) => {
  const detector = MemoryLeakDetector.getInstance();
  const [memoryStats, setMemoryStats] = useState<any>(null);
  const memoryManager = useMemoryManager();
  const isMountedRef = useMountedRef();

  // Update memory stats periodically
  useEffect(() => {
    const updateStats = () => {
      if (isMountedRef.current) {
        const stats = detector.getGlobalStats();
        setMemoryStats({
          ...stats,
          componentName,
          timestamp: new Date().toISOString()
        });
      }
    };

    // Initial update
    updateStats();

    // Update every 30 seconds
    const intervalId = memoryManager.setInterval(updateStats, 30000, `memory-monitor-${componentName}`);

    return () => {
      memoryManager.clearTimer(intervalId);
    };
  }, [componentName, detector, memoryManager, isMountedRef]);

  // Check for potential memory leaks
  const checkForLeaks = useCallback(() => {
    if (!memoryStats) return { hasLeaks: false, warnings: [] };

    const warnings: string[] = [];
    let hasLeaks = false;

    // Check for high resource usage
    if (memoryStats.totalTimers > 50) {
      warnings.push(`High timer count: ${memoryStats.totalTimers}`);
      hasLeaks = true;
    }

    if (memoryStats.totalSubscriptions > 25) {
      warnings.push(`High subscription count: ${memoryStats.totalSubscriptions}`);
      hasLeaks = true;
    }

    if (memoryStats.sessionDurationMinutes > 60 && memoryStats.totalTimers > 20) {
      warnings.push(`Long session with high resource usage`);
      hasLeaks = true;
    }

    return { hasLeaks, warnings };
  }, [memoryStats]);

  return {
    memoryStats,
    checkForLeaks,
    isEnabled: process.env.NODE_ENV === 'development'
  };
};

/**
 * Global cleanup function for emergency situations
 */
export const performEmergencyCleanup = () => {
  console.warn('🚨 Performing emergency memory cleanup...');
  
  try {
    // Force cleanup of global memory manager
    globalMemoryManager.destroy();
    
    // Force cleanup of leak detector
    const detector = MemoryLeakDetector.getInstance();
    detector.forceCleanupAll();
    
    console.log('✅ Emergency cleanup completed');
  } catch (error) {
    console.error('❌ Error during emergency cleanup:', error);
  }
};

/**
 * Hook for automatic emergency cleanup on critical memory usage
 */
export const useEmergencyCleanup = (thresholds = { timers: 100, subscriptions: 50 }) => {
  const detector = MemoryLeakDetector.getInstance();
  const memoryManager = useMemoryManager();
  const isMountedRef = useMountedRef();

  useEffect(() => {
    const checkMemoryUsage = () => {
      if (!isMountedRef.current) return;

      const stats = detector.getGlobalStats();
      
      if (stats.totalTimers > thresholds.timers || stats.totalSubscriptions > thresholds.subscriptions) {
        console.warn('🚨 Critical memory usage detected, performing emergency cleanup', stats);
        performEmergencyCleanup();
      }
    };

    // Check every 2 minutes
    const intervalId = memoryManager.setInterval(checkMemoryUsage, 120000, 'emergency-cleanup-monitor');

    return () => {
      memoryManager.clearTimer(intervalId);
    };
  }, [detector, memoryManager, isMountedRef, thresholds]);
};