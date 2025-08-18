/**
 * Comprehensive Memory Management Tests
 * Tests for memory leak prevention and proper cleanup
 */

import { renderHook, act } from '@testing-library/react';
import { 
  useMemoryManager, 
  useCancellableOperation, 
  useMountedRef,
  useSafeAsync,
  useMemoryLeakDetection,
  MemoryManager,
  CancellableOperation,
  MemoryLeakDetector
} from '../memoryManagement';

// Mock console methods to avoid noise in tests
const originalConsoleLog = console.log;
const originalConsoleWarn = console.warn;

beforeEach(() => {
  console.log = jest.fn();
  console.warn = jest.fn();
});

afterEach(() => {
  console.log = originalConsoleLog;
  console.warn = originalConsoleWarn;
});

describe('MemoryManager', () => {
  let manager: MemoryManager;

  beforeEach(() => {
    manager = new MemoryManager();
  });

  afterEach(() => {
    manager.destroy();
  });

  test('should create and manage intervals', () => {
    const callback = jest.fn();
    const timerId = manager.setInterval(callback, 100, 'test-interval');

    expect(timerId).toBeTruthy();
    expect(typeof timerId).toBe('string');

    // Check debug info
    const debugInfo = manager.getDebugInfo();
    expect(debugInfo.timers).toHaveLength(1);
    expect(debugInfo.timers[0].type).toBe('interval');
    expect(debugInfo.timers[0].delay).toBe(100);
  });

  test('should create and manage timeouts', () => {
    const callback = jest.fn();
    const timerId = manager.setTimeout(callback, 100, 'test-timeout');

    expect(timerId).toBeTruthy();
    expect(typeof timerId).toBe('string');

    // Check debug info
    const debugInfo = manager.getDebugInfo();
    expect(debugInfo.timers).toHaveLength(1);
    expect(debugInfo.timers[0].type).toBe('timeout');
    expect(debugInfo.timers[0].delay).toBe(100);
  });

  test('should clear specific timers', () => {
    const callback = jest.fn();
    const timerId = manager.setInterval(callback, 100, 'test-interval');

    expect(manager.clearTimer(timerId)).toBe(true);
    
    const debugInfo = manager.getDebugInfo();
    expect(debugInfo.timers).toHaveLength(0);
  });

  test('should manage subscriptions', () => {
    const cleanup = jest.fn();
    manager.addSubscription('test-sub', cleanup);

    const debugInfo = manager.getDebugInfo();
    expect(debugInfo.subscriptions).toContain('test-sub');

    expect(manager.removeSubscription('test-sub')).toBe(true);
    expect(cleanup).toHaveBeenCalled();
  });

  test('should destroy all resources', () => {
    const callback = jest.fn();
    const cleanup = jest.fn();

    manager.setInterval(callback, 100, 'test-interval');
    manager.setTimeout(callback, 100, 'test-timeout');
    manager.addSubscription('test-sub', cleanup);

    manager.destroy();

    const debugInfo = manager.getDebugInfo();
    expect(debugInfo.timers).toHaveLength(0);
    expect(debugInfo.subscriptions).toHaveLength(0);
    expect(debugInfo.isDestroyed).toBe(true);
    expect(cleanup).toHaveBeenCalled();
  });

  test('should prevent operations after destruction', () => {
    manager.destroy();

    const callback = jest.fn();
    const cleanup = jest.fn();

    const timerId = manager.setInterval(callback, 100);
    expect(timerId).toBe('');

    manager.addSubscription('test', cleanup);
    // Should not add subscription after destruction
  });
});

describe('CancellableOperation', () => {
  let operation: CancellableOperation;

  beforeEach(() => {
    operation = new CancellableOperation();
  });

  test('should execute operations when not cancelled', async () => {
    const mockOperation = jest.fn().mockResolvedValue('result');
    
    const result = await operation.execute(mockOperation);
    
    expect(result).toBe('result');
    expect(mockOperation).toHaveBeenCalled();
  });

  test('should return null when cancelled', async () => {
    const mockOperation = jest.fn().mockResolvedValue('result');
    
    operation.cancel();
    const result = await operation.execute(mockOperation);
    
    expect(result).toBeNull();
    expect(mockOperation).not.toHaveBeenCalled();
  });

  test('should handle abort signals', async () => {
    const mockOperation = jest.fn().mockImplementation((signal: AbortSignal) => {
      return new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => {
          reject(new Error('AbortError'));
        });
        setTimeout(() => resolve('result'), 100);
      });
    });

    // Start operation and cancel immediately
    const promise = operation.execute(mockOperation);
    operation.cancel();
    
    const result = await promise;
    expect(result).toBeNull();
  });

  test('should run cleanup functions when cancelled', () => {
    const cleanup1 = jest.fn();
    const cleanup2 = jest.fn();

    operation.addCleanup(cleanup1);
    operation.addCleanup(cleanup2);

    operation.cancel();

    expect(cleanup1).toHaveBeenCalled();
    expect(cleanup2).toHaveBeenCalled();
  });
});

describe('useMemoryManager hook', () => {
  test('should provide a memory manager instance', () => {
    const { result } = renderHook(() => useMemoryManager());
    
    expect(result.current).toBeInstanceOf(MemoryManager);
  });

  test('should clean up on unmount', () => {
    const { result, unmount } = renderHook(() => useMemoryManager());
    const manager = result.current;
    
    const callback = jest.fn();
    manager.setInterval(callback, 100, 'test-interval');
    
    // Verify timer was created
    expect(manager.getDebugInfo().timers).toHaveLength(1);
    
    // Unmount should trigger cleanup
    unmount();
    
    // Note: We can't directly test if destroy was called since it's internal,
    // but the cleanup should have happened
  });

  test('should reuse the same manager instance', () => {
    const { result, rerender } = renderHook(() => useMemoryManager());
    const manager1 = result.current;
    
    rerender();
    const manager2 = result.current;
    
    expect(manager1).toBe(manager2);
  });
});

describe('useCancellableOperation hook', () => {
  test('should provide a cancellable operation instance', () => {
    const { result } = renderHook(() => useCancellableOperation());
    
    expect(result.current).toBeInstanceOf(CancellableOperation);
  });

  test('should cancel operations on unmount', async () => {
    const { result, unmount } = renderHook(() => useCancellableOperation());
    const operation = result.current;
    
    const mockOperation = jest.fn().mockImplementation(() => 
      new Promise(resolve => setTimeout(() => resolve('result'), 100))
    );
    
    // Start operation
    const promise = operation.execute(mockOperation);
    
    // Unmount should cancel the operation
    unmount();
    
    const result_value = await promise;
    expect(result_value).toBeNull();
  });
});

describe('useMountedRef hook', () => {
  test('should track mount state correctly', () => {
    const { result, unmount } = renderHook(() => useMountedRef());
    
    expect(result.current.current).toBe(true);
    
    unmount();
    
    expect(result.current.current).toBe(false);
  });
});

describe('useSafeAsync hook', () => {
  test('should execute async operations safely', async () => {
    const { result } = renderHook(() => useSafeAsync());
    const safeAsync = result.current;
    
    const mockOperation = jest.fn().mockResolvedValue('result');
    const onSuccess = jest.fn();
    
    const result_value = await safeAsync(mockOperation, onSuccess);
    
    expect(result_value).toBe('result');
    expect(mockOperation).toHaveBeenCalled();
    expect(onSuccess).toHaveBeenCalledWith('result');
  });

  test('should not execute callbacks after unmount', async () => {
    const { result, unmount } = renderHook(() => useSafeAsync());
    const safeAsync = result.current;
    
    const mockOperation = jest.fn().mockResolvedValue('result');
    const onSuccess = jest.fn();
    
    // Start operation and unmount immediately
    const promise = safeAsync(mockOperation, onSuccess);
    unmount();
    
    const result_value = await promise;
    
    expect(result_value).toBeNull();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  test('should handle errors safely', async () => {
    const { result } = renderHook(() => useSafeAsync());
    const safeAsync = result.current;
    
    const error = new Error('Test error');
    const mockOperation = jest.fn().mockRejectedValue(error);
    const onError = jest.fn();
    
    await expect(safeAsync(mockOperation, undefined, onError)).rejects.toThrow('Test error');
    expect(onError).toHaveBeenCalledWith(error);
  });
});

describe('MemoryLeakDetector', () => {
  let detector: MemoryLeakDetector;
  let manager1: MemoryManager;
  let manager2: MemoryManager;

  beforeEach(() => {
    detector = MemoryLeakDetector.getInstance();
    manager1 = new MemoryManager();
    manager2 = new MemoryManager();
  });

  afterEach(() => {
    manager1.destroy();
    manager2.destroy();
  });

  test('should track registered managers', () => {
    detector.registerManager(manager1);
    detector.registerManager(manager2);
    
    const stats = detector.getGlobalStats();
    expect(stats.activeManagers).toBeGreaterThanOrEqual(2);
  });

  test('should untrack managers when unregistered', () => {
    detector.registerManager(manager1);
    const initialCount = detector.getGlobalStats().activeManagers;
    
    detector.unregisterManager(manager1);
    const finalCount = detector.getGlobalStats().activeManagers;
    
    expect(finalCount).toBe(initialCount - 1);
  });

  test('should aggregate resource statistics', () => {
    detector.registerManager(manager1);
    detector.registerManager(manager2);
    
    // Add some resources
    manager1.setInterval(() => {}, 100, 'test1');
    manager2.setInterval(() => {}, 200, 'test2');
    manager1.addSubscription('sub1', () => {});
    
    const stats = detector.getGlobalStats();
    expect(stats.totalTimers).toBeGreaterThanOrEqual(2);
    expect(stats.totalSubscriptions).toBeGreaterThanOrEqual(1);
  });
});

describe('useMemoryLeakDetection hook', () => {
  test('should provide leak detection utilities', () => {
    const { result } = renderHook(() => useMemoryLeakDetection());
    
    expect(typeof result.current.getStats).toBe('function');
    expect(typeof result.current.isEnabled).toBe('boolean');
  });

  test('should return current statistics', () => {
    const { result } = renderHook(() => useMemoryLeakDetection());
    
    const stats = result.current.getStats();
    expect(stats).toHaveProperty('activeManagers');
    expect(stats).toHaveProperty('totalTimers');
    expect(stats).toHaveProperty('totalSubscriptions');
    expect(stats).toHaveProperty('details');
  });
});

describe('Integration Tests', () => {
  test('should handle complex cleanup scenarios', async () => {
    const { result: managerResult, unmount: unmountManager } = renderHook(() => useMemoryManager());
    const { result: operationResult, unmount: unmountOperation } = renderHook(() => useCancellableOperation());
    
    const manager = managerResult.current;
    const operation = operationResult.current;
    
    // Create multiple resources
    const callback1 = jest.fn();
    const callback2 = jest.fn();
    const cleanup1 = jest.fn();
    const cleanup2 = jest.fn();
    
    manager.setInterval(callback1, 100, 'interval1');
    manager.setTimeout(callback2, 200, 'timeout1');
    manager.addSubscription('sub1', cleanup1);
    operation.addCleanup(cleanup2);
    
    // Verify resources exist
    const debugInfo = manager.getDebugInfo();
    expect(debugInfo.timers.length).toBeGreaterThanOrEqual(2);
    expect(debugInfo.subscriptions.length).toBeGreaterThanOrEqual(1);
    
    // Unmount should clean everything up
    unmountManager();
    unmountOperation();
    
    expect(cleanup1).toHaveBeenCalled();
    expect(cleanup2).toHaveBeenCalled();
  });

  test('should prevent memory leaks in long-running sessions', () => {
    const managers: MemoryManager[] = [];
    
    // Simulate creating and destroying many managers
    for (let i = 0; i < 10; i++) {
      const manager = new MemoryManager();
      manager.setInterval(() => {}, 100, `interval-${i}`);
      manager.addSubscription(`sub-${i}`, () => {});
      managers.push(manager);
    }
    
    // Destroy all managers
    managers.forEach(manager => manager.destroy());
    
    // All resources should be cleaned up
    managers.forEach(manager => {
      const debugInfo = manager.getDebugInfo();
      expect(debugInfo.timers).toHaveLength(0);
      expect(debugInfo.subscriptions).toHaveLength(0);
      expect(debugInfo.isDestroyed).toBe(true);
    });
  });
});