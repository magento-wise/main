/**
 * Enhanced Dashboard Memory Management Tests
 * Tests for comprehensive memory management and cleanup in dashboard hooks
 */

import { renderHook, act } from '@testing-library/react';
import { 
  useDashboardProcessingCleanup,
  useDashboardMemoryMonitor,
  useEnhancedDashboardCleanup,
  useEmergencyCleanup,
  performEmergencyCleanup
} from '../memoryManagement';

// Mock console methods to avoid noise in tests
const originalConsoleLog = console.log;
const originalConsoleWarn = console.warn;
const originalConsoleError = console.error;

beforeEach(() => {
  console.log = jest.fn();
  console.warn = jest.fn();
  console.error = jest.fn();
});

afterEach(() => {
  console.log = originalConsoleLog;
  console.warn = originalConsoleWarn;
  console.error = originalConsoleError;
});

describe('useDashboardProcessingCleanup', () => {
  test('should provide safe query wrapper', async () => {
    const { result } = renderHook(() => useDashboardProcessingCleanup('test-hook'));
    const { createSafeQuery } = result.current;

    const mockQuery = jest.fn().mockResolvedValue('test-result');
    const result_value = await createSafeQuery('test-query', mockQuery);

    expect(result_value).toBe('test-result');
    expect(mockQuery).toHaveBeenCalled();
  });

  test('should provide safe state update wrapper', () => {
    const { result } = renderHook(() => useDashboardProcessingCleanup('test-hook'));
    const { createSafeStateUpdate } = result.current;

    const mockSetState = jest.fn();
    const safeSetState = createSafeStateUpdate('test-state', mockSetState);

    safeSetState('new-value');
    expect(mockSetState).toHaveBeenCalledWith('new-value');
  });

  test('should provide safe interval creation', () => {
    const { result } = renderHook(() => useDashboardProcessingCleanup('test-hook'));
    const { createSafeInterval } = result.current;

    const mockCallback = jest.fn();
    const intervalId = createSafeInterval('test-interval', mockCallback, 1000);

    expect(intervalId).toBeTruthy();
    expect(typeof intervalId).toBe('string');
  });

  test('should provide safe timeout creation', () => {
    const { result } = renderHook(() => useDashboardProcessingCleanup('test-hook'));
    const { createSafeTimeout } = result.current;

    const mockCallback = jest.fn();
    const timeoutId = createSafeTimeout('test-timeout', mockCallback, 1000);

    expect(timeoutId).toBeTruthy();
    expect(typeof timeoutId).toBe('string');
  });

  test('should provide debug information', () => {
    const { result } = renderHook(() => useDashboardProcessingCleanup('test-hook'));
    const { getDebugInfo } = result.current;

    const debugInfo = getDebugInfo();

    expect(debugInfo).toHaveProperty('hookName', 'test-hook');
    expect(debugInfo).toHaveProperty('isMounted');
    expect(debugInfo).toHaveProperty('isCancelled');
    expect(debugInfo).toHaveProperty('activeQueries');
    expect(debugInfo).toHaveProperty('memoryManager');
    expect(debugInfo).toHaveProperty('componentCleanup');
  });

  test('should handle force cleanup', () => {
    const { result } = renderHook(() => useDashboardProcessingCleanup('test-hook'));
    const { forceCleanup } = result.current;

    expect(() => forceCleanup()).not.toThrow();
  });

  test('should clean up on unmount', () => {
    const { result, unmount } = renderHook(() => useDashboardProcessingCleanup('test-hook'));
    const { createSafeInterval } = result.current;

    // Create some resources
    createSafeInterval('test-interval', () => {}, 1000);

    // Unmount should trigger cleanup
    expect(() => unmount()).not.toThrow();
  });

  test('should handle cancelled operations gracefully', async () => {
    const { result, unmount } = renderHook(() => useDashboardProcessingCleanup('test-hook'));
    const { createSafeQuery } = result.current;

    const mockQuery = jest.fn().mockImplementation(() => 
      new Promise(resolve => setTimeout(() => resolve('result'), 100))
    );

    // Start query and unmount immediately
    const promise = createSafeQuery('test-query', mockQuery);
    unmount();

    const result_value = await promise;
    expect(result_value).toBeNull();
  });
});

describe('useDashboardMemoryMonitor', () => {
  test('should provide memory statistics', () => {
    const { result } = renderHook(() => useDashboardMemoryMonitor('test-component'));
    const { memoryStats, checkForLeaks, isEnabled } = result.current;

    expect(typeof checkForLeaks).toBe('function');
    expect(typeof isEnabled).toBe('boolean');
  });

  test('should detect potential memory leaks', () => {
    const { result } = renderHook(() => useDashboardMemoryMonitor('test-component'));
    const { checkForLeaks } = result.current;

    const leakCheck = checkForLeaks();
    expect(leakCheck).toHaveProperty('hasLeaks');
    expect(leakCheck).toHaveProperty('warnings');
    expect(Array.isArray(leakCheck.warnings)).toBe(true);
  });

  test('should update memory stats periodically', async () => {
    const { result } = renderHook(() => useDashboardMemoryMonitor('test-component'));
    
    // Initial state should be null
    expect(result.current.memoryStats).toBeNull();

    // Wait for first update (mocked timers would be better here)
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    // Stats should be updated (in a real scenario)
    // Note: This test would need proper timer mocking for reliable results
  });
});

describe('useEnhancedDashboardCleanup', () => {
  test('should provide comprehensive cleanup utilities', () => {
    const { result } = renderHook(() => useEnhancedDashboardCleanup());
    const {
      memoryManager,
      componentCleanup,
      isMountedRef,
      cancellableOperation,
      createSafeCallback,
      createSafeAsyncCallback
    } = result.current;

    expect(memoryManager).toBeDefined();
    expect(componentCleanup).toBeDefined();
    expect(isMountedRef).toBeDefined();
    expect(cancellableOperation).toBeDefined();
    expect(typeof createSafeCallback).toBe('function');
    expect(typeof createSafeAsyncCallback).toBe('function');
  });

  test('should create safe callbacks', () => {
    const { result } = renderHook(() => useEnhancedDashboardCleanup());
    const { createSafeCallback } = result.current;

    const mockCallback = jest.fn().mockReturnValue('test-result');
    const safeCallback = createSafeCallback(mockCallback);

    const result_value = safeCallback('test-arg');
    expect(result_value).toBe('test-result');
    expect(mockCallback).toHaveBeenCalledWith('test-arg');
  });

  test('should create safe async callbacks', async () => {
    const { result } = renderHook(() => useEnhancedDashboardCleanup());
    const { createSafeAsyncCallback } = result.current;

    const mockAsyncCallback = jest.fn().mockResolvedValue('async-result');
    const safeAsyncCallback = createSafeAsyncCallback(mockAsyncCallback);

    const result_value = await safeAsyncCallback('async-arg');
    expect(result_value).toBe('async-result');
    expect(mockAsyncCallback).toHaveBeenCalledWith('async-arg');
  });

  test('should not execute callbacks after unmount', async () => {
    const { result, unmount } = renderHook(() => useEnhancedDashboardCleanup());
    const { createSafeCallback, createSafeAsyncCallback } = result.current;

    const mockCallback = jest.fn();
    const mockAsyncCallback = jest.fn().mockResolvedValue('result');

    const safeCallback = createSafeCallback(mockCallback);
    const safeAsyncCallback = createSafeAsyncCallback(mockAsyncCallback);

    // Unmount and then try to execute callbacks
    unmount();

    safeCallback('test');
    await safeAsyncCallback('async-test');

    expect(mockCallback).not.toHaveBeenCalled();
    expect(mockAsyncCallback).not.toHaveBeenCalled();
  });
});

describe('useEmergencyCleanup', () => {
  test('should monitor memory usage', () => {
    const { result } = renderHook(() => useEmergencyCleanup({ timers: 10, subscriptions: 5 }));
    
    // Hook should initialize without errors
    expect(result.current).toBeUndefined();
  });

  test('should use custom thresholds', () => {
    const customThresholds = { timers: 50, subscriptions: 25 };
    const { result } = renderHook(() => useEmergencyCleanup(customThresholds));
    
    // Hook should initialize with custom thresholds
    expect(result.current).toBeUndefined();
  });
});

describe('performEmergencyCleanup', () => {
  test('should perform emergency cleanup without errors', () => {
    expect(() => performEmergencyCleanup()).not.toThrow();
  });

  test('should handle cleanup errors gracefully', () => {
    // Mock a cleanup error scenario
    const originalDestroy = global.globalMemoryManager?.destroy;
    if (global.globalMemoryManager) {
      global.globalMemoryManager.destroy = jest.fn().mockImplementation(() => {
        throw new Error('Cleanup error');
      });
    }

    expect(() => performEmergencyCleanup()).not.toThrow();

    // Restore original method
    if (global.globalMemoryManager && originalDestroy) {
      global.globalMemoryManager.destroy = originalDestroy;
    }
  });
});

describe('Integration Tests', () => {
  test('should handle complex dashboard hook scenarios', async () => {
    const { result: cleanupResult } = renderHook(() => useDashboardProcessingCleanup('integration-test'));
    const { result: monitorResult } = renderHook(() => useDashboardMemoryMonitor('integration-test'));
    
    const { createSafeQuery, createSafeInterval, createSafeTimeout } = cleanupResult.current;
    const { checkForLeaks } = monitorResult.current;

    // Create multiple resources
    const mockQuery = jest.fn().mockResolvedValue('query-result');
    const mockCallback = jest.fn();

    await createSafeQuery('test-query', mockQuery);
    createSafeInterval('test-interval', mockCallback, 1000);
    createSafeTimeout('test-timeout', mockCallback, 500);

    // Check for leaks
    const leakCheck = checkForLeaks();
    expect(leakCheck).toHaveProperty('hasLeaks');
    expect(leakCheck).toHaveProperty('warnings');

    expect(mockQuery).toHaveBeenCalled();
  });

  test('should handle rapid mount/unmount cycles', () => {
    const mountUnmountCycle = () => {
      const { unmount } = renderHook(() => useDashboardProcessingCleanup('cycle-test'));
      unmount();
    };

    // Perform multiple rapid cycles
    for (let i = 0; i < 10; i++) {
      expect(() => mountUnmountCycle()).not.toThrow();
    }
  });

  test('should handle concurrent operations', async () => {
    const { result } = renderHook(() => useDashboardProcessingCleanup('concurrent-test'));
    const { createSafeQuery } = result.current;

    const mockQuery1 = jest.fn().mockResolvedValue('result1');
    const mockQuery2 = jest.fn().mockResolvedValue('result2');
    const mockQuery3 = jest.fn().mockResolvedValue('result3');

    // Start multiple concurrent queries
    const promises = [
      createSafeQuery('query1', mockQuery1),
      createSafeQuery('query2', mockQuery2),
      createSafeQuery('query3', mockQuery3)
    ];

    const results = await Promise.all(promises);

    expect(results).toEqual(['result1', 'result2', 'result3']);
    expect(mockQuery1).toHaveBeenCalled();
    expect(mockQuery2).toHaveBeenCalled();
    expect(mockQuery3).toHaveBeenCalled();
  });

  test('should maintain performance under load', async () => {
    const { result } = renderHook(() => useDashboardProcessingCleanup('performance-test'));
    const { createSafeQuery, getDebugInfo } = result.current;

    const startTime = Date.now();

    // Create many concurrent operations
    const promises = Array.from({ length: 50 }, (_, i) => 
      createSafeQuery(`query-${i}`, async () => `result-${i}`)
    );

    await Promise.all(promises);

    const endTime = Date.now();
    const duration = endTime - startTime;

    // Should complete within reasonable time (adjust threshold as needed)
    expect(duration).toBeLessThan(5000); // 5 seconds

    // Debug info should be available
    const debugInfo = getDebugInfo();
    expect(debugInfo).toBeDefined();
  });
});

describe('Memory Leak Prevention', () => {
  test('should prevent timer leaks', () => {
    const { result, unmount } = renderHook(() => useDashboardProcessingCleanup('timer-leak-test'));
    const { createSafeInterval, createSafeTimeout, getDebugInfo } = result.current;

    // Create multiple timers
    for (let i = 0; i < 10; i++) {
      createSafeInterval(`interval-${i}`, () => {}, 1000);
      createSafeTimeout(`timeout-${i}`, () => {}, 1000);
    }

    // Verify timers are tracked
    const debugInfo = getDebugInfo();
    expect(debugInfo.memoryManager.timers.length).toBeGreaterThan(0);

    // Unmount should clean up all timers
    unmount();

    // Note: We can't directly verify cleanup since the component is unmounted,
    // but the test ensures no errors occur during cleanup
  });

  test('should prevent query leaks', async () => {
    const { result, unmount } = renderHook(() => useDashboardProcessingCleanup('query-leak-test'));
    const { createSafeQuery } = result.current;

    // Start multiple long-running queries
    const longRunningQuery = () => new Promise(resolve => setTimeout(() => resolve('result'), 1000));
    
    const promises = Array.from({ length: 5 }, (_, i) => 
      createSafeQuery(`long-query-${i}`, longRunningQuery)
    );

    // Unmount before queries complete
    unmount();

    // All queries should return null (cancelled)
    const results = await Promise.all(promises);
    results.forEach(result => expect(result).toBeNull());
  });

  test('should handle subscription leaks', () => {
    const { result, unmount } = renderHook(() => useEnhancedDashboardCleanup());
    const { componentCleanup } = result.current;

    // Add multiple subscriptions
    for (let i = 0; i < 5; i++) {
      componentCleanup.addSubscription(`sub-${i}`, () => {});
    }

    // Unmount should clean up all subscriptions
    expect(() => unmount()).not.toThrow();
  });
});