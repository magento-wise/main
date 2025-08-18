/**
 * Memory Management Tests
 * Tests for proper cleanup of intervals, timeouts, and subscriptions
 */

import { TimerManager, SubscriptionManager, MemoryManager, CancellableOperation } from '../memoryManagement';

// Mock timers for testing
jest.useFakeTimers();

describe('TimerManager', () => {
  let timerManager: TimerManager;

  beforeEach(() => {
    timerManager = new TimerManager();
    jest.clearAllTimers();
  });

  afterEach(() => {
    timerManager.destroy();
  });

  test('should create and track intervals', () => {
    const callback = jest.fn();
    const timerId = timerManager.setInterval(callback, 1000, 'test-interval');

    expect(timerId).toBeTruthy();
    expect(timerManager.getActiveTimers()).toHaveLength(1);
    expect(timerManager.getActiveTimers()[0].type).toBe('interval');
  });

  test('should create and track timeouts', () => {
    const callback = jest.fn();
    const timerId = timerManager.setTimeout(callback, 1000, 'test-timeout');

    expect(timerId).toBeTruthy();
    expect(timerManager.getActiveTimers()).toHaveLength(1);
    expect(timerManager.getActiveTimers()[0].type).toBe('timeout');
  });

  test('should clear specific timers', () => {
    const callback = jest.fn();
    const timerId = timerManager.setInterval(callback, 1000, 'test-interval');

    expect(timerManager.getActiveTimers()).toHaveLength(1);
    
    const cleared = timerManager.clearTimer(timerId);
    expect(cleared).toBe(true);
    expect(timerManager.getActiveTimers()).toHaveLength(0);
  });

  test('should destroy all timers', () => {
    const callback = jest.fn();
    timerManager.setInterval(callback, 1000, 'interval-1');
    timerManager.setTimeout(callback, 2000, 'timeout-1');

    expect(timerManager.getActiveTimers()).toHaveLength(2);

    timerManager.destroy();
    expect(timerManager.getActiveTimers()).toHaveLength(0);
    expect(timerManager.isDestroyed()).toBe(true);
  });

  test('should not create timers after destruction', () => {
    const callback = jest.fn();
    timerManager.destroy();

    const timerId = timerManager.setInterval(callback, 1000);
    expect(timerId).toBe('');
    expect(timerManager.getActiveTimers()).toHaveLength(0);
  });
});

describe('SubscriptionManager', () => {
  let subscriptionManager: SubscriptionManager;

  beforeEach(() => {
    subscriptionManager = new SubscriptionManager();
  });

  afterEach(() => {
    subscriptionManager.destroy();
  });

  test('should add and track subscriptions', () => {
    const cleanup = jest.fn();
    subscriptionManager.add('test-subscription', cleanup);

    expect(subscriptionManager.getActiveSubscriptions()).toContain('test-subscription');
  });

  test('should remove specific subscriptions', () => {
    const cleanup = jest.fn();
    subscriptionManager.add('test-subscription', cleanup);

    const removed = subscriptionManager.remove('test-subscription');
    expect(removed).toBe(true);
    expect(cleanup).toHaveBeenCalled();
    expect(subscriptionManager.getActiveSubscriptions()).not.toContain('test-subscription');
  });

  test('should destroy all subscriptions', () => {
    const cleanup1 = jest.fn();
    const cleanup2 = jest.fn();
    
    subscriptionManager.add('subscription-1', cleanup1);
    subscriptionManager.add('subscription-2', cleanup2);

    subscriptionManager.destroy();

    expect(cleanup1).toHaveBeenCalled();
    expect(cleanup2).toHaveBeenCalled();
    expect(subscriptionManager.getActiveSubscriptions()).toHaveLength(0);
  });

  test('should handle cleanup errors gracefully', () => {
    const errorCleanup = jest.fn(() => {
      throw new Error('Cleanup error');
    });
    const normalCleanup = jest.fn();

    subscriptionManager.add('error-subscription', errorCleanup);
    subscriptionManager.add('normal-subscription', normalCleanup);

    // Should not throw
    expect(() => subscriptionManager.destroy()).not.toThrow();
    
    expect(errorCleanup).toHaveBeenCalled();
    expect(normalCleanup).toHaveBeenCalled();
  });
});

describe('MemoryManager', () => {
  let memoryManager: MemoryManager;

  beforeEach(() => {
    memoryManager = new MemoryManager();
    jest.clearAllTimers();
  });

  afterEach(() => {
    memoryManager.destroy();
  });

  test('should manage both timers and subscriptions', () => {
    const callback = jest.fn();
    const cleanup = jest.fn();

    const timerId = memoryManager.setInterval(callback, 1000);
    memoryManager.addSubscription('test-sub', cleanup);

    const debugInfo = memoryManager.getDebugInfo();
    expect(debugInfo.timers).toHaveLength(1);
    expect(debugInfo.subscriptions).toContain('test-sub');
    expect(debugInfo.isDestroyed).toBe(false);
  });

  test('should destroy all managed resources', () => {
    const callback = jest.fn();
    const cleanup = jest.fn();

    memoryManager.setInterval(callback, 1000);
    memoryManager.addSubscription('test-sub', cleanup);

    memoryManager.destroy();

    const debugInfo = memoryManager.getDebugInfo();
    expect(debugInfo.timers).toHaveLength(0);
    expect(debugInfo.subscriptions).toHaveLength(0);
    expect(debugInfo.isDestroyed).toBe(true);
    expect(cleanup).toHaveBeenCalled();
  });
});

describe('CancellableOperation', () => {
  let operation: CancellableOperation;

  beforeEach(() => {
    operation = new CancellableOperation();
  });

  afterEach(() => {
    operation.cancel();
  });

  test('should track cancellation state', () => {
    expect(operation.isCancelled()).toBe(false);
    
    operation.cancel();
    expect(operation.isCancelled()).toBe(true);
  });

  test('should run cleanup functions on cancel', () => {
    const cleanup1 = jest.fn();
    const cleanup2 = jest.fn();

    operation.addCleanup(cleanup1);
    operation.addCleanup(cleanup2);

    operation.cancel();

    expect(cleanup1).toHaveBeenCalled();
    expect(cleanup2).toHaveBeenCalled();
  });

  test('should execute cleanup immediately if already cancelled', () => {
    const cleanup = jest.fn();
    
    operation.cancel();
    operation.addCleanup(cleanup);

    expect(cleanup).toHaveBeenCalled();
  });

  test('should handle async operations with abort signal', async () => {
    const mockOperation = jest.fn().mockImplementation(async (signal: AbortSignal) => {
      return new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => reject(new Error('AbortError')));
        setTimeout(() => resolve('success'), 100);
      });
    });

    // Start operation and cancel immediately
    const resultPromise = operation.execute(mockOperation);
    operation.cancel();

    const result = await resultPromise;
    expect(result).toBeNull(); // Should return null for cancelled operations
    expect(mockOperation).toHaveBeenCalled();
  });

  test('should return null for operations on cancelled instance', async () => {
    operation.cancel();

    const mockOperation = jest.fn().mockResolvedValue('success');
    const result = await operation.execute(mockOperation);

    expect(result).toBeNull();
    expect(mockOperation).not.toHaveBeenCalled();
  });
});

describe('Memory Leak Prevention', () => {
  test('should prevent memory leaks in long-running sessions', () => {
    const managers: MemoryManager[] = [];
    const callbacks: jest.Mock[] = [];

    // Simulate creating many managers (like multiple component mounts)
    for (let i = 0; i < 100; i++) {
      const manager = new MemoryManager();
      const callback = jest.fn();
      
      manager.setInterval(callback, 1000, `interval-${i}`);
      manager.addSubscription(`subscription-${i}`, jest.fn());
      
      managers.push(manager);
      callbacks.push(callback);
    }

    // Verify all managers are tracking resources
    managers.forEach((manager, index) => {
      const debugInfo = manager.getDebugInfo();
      expect(debugInfo.timers).toHaveLength(1);
      expect(debugInfo.subscriptions).toHaveLength(1);
      expect(debugInfo.timers[0].id).toBe(`interval-${index}`);
    });

    // Destroy all managers (simulate component unmounts)
    managers.forEach(manager => manager.destroy());

    // Verify all resources are cleaned up
    managers.forEach(manager => {
      const debugInfo = manager.getDebugInfo();
      expect(debugInfo.timers).toHaveLength(0);
      expect(debugInfo.subscriptions).toHaveLength(0);
      expect(debugInfo.isDestroyed).toBe(true);
    });
  });

  test('should handle rapid create/destroy cycles', () => {
    const managers: MemoryManager[] = [];

    // Rapidly create and destroy managers
    for (let i = 0; i < 50; i++) {
      const manager = new MemoryManager();
      manager.setInterval(jest.fn(), 100);
      manager.addSubscription('test', jest.fn());
      
      managers.push(manager);
      
      // Destroy every other manager immediately
      if (i % 2 === 0) {
        manager.destroy();
      }
    }

    // Destroy remaining managers
    managers.forEach(manager => {
      if (!manager.getDebugInfo().isDestroyed) {
        manager.destroy();
      }
    });

    // Verify all are destroyed
    managers.forEach(manager => {
      expect(manager.getDebugInfo().isDestroyed).toBe(true);
    });
  });
});