/**
 * Enhanced Memory Management Tests
 * Tests for the improved memory management utilities and cleanup functionality
 */

import { renderHook, act } from '@testing-library/react';
import { 
  TimerManager, 
  SubscriptionManager, 
  MemoryManager, 
  CancellableOperation,
  useMemoryManager,
  useCancellableOperation,
  useSafeTimeout,
  useMountedRef,
  useSafeAsync,
  createCancellableTimeout
} from '../memoryManagement';

// Mock timers
jest.useFakeTimers();

describe('Enhanced Memory Management', () => {
  afterEach(() => {
    jest.clearAllTimers();
    jest.clearAllMocks();
  });

  describe('TimerManager', () => {
    let timerManager: TimerManager;

    beforeEach(() => {
      timerManager = new TimerManager();
    });

    afterEach(() => {
      timerManager.destroy();
    });

    it('should create and track intervals', () => {
      const callback = jest.fn();
      const timerId = timerManager.setInterval(callback, 1000, 'test-interval');

      expect(timerId).toBe('test-interval');
      expect(timerManager.getActiveTimers()).toHaveLength(1);
      expect(timerManager.getActiveTimers()[0]).toMatchObject({
        id: 'test-interval',
        type: 'interval',
        delay: 1000
      });
    });

    it('should create and track timeouts', () => {
      const callback = jest.fn();
      const timerId = timerManager.setTimeout(callback, 1000, 'test-timeout');

      expect(timerId).toBe('test-timeout');
      expect(timerManager.getActiveTimers()).toHaveLength(1);
      expect(timerManager.getActiveTimers()[0]).toMatchObject({
        id: 'test-timeout',
        type: 'timeout',
        delay: 1000
      });
    });

    it('should execute interval callbacks repeatedly', () => {
      const callback = jest.fn();
      timerManager.setInterval(callback, 1000, 'test-interval');

      // Fast-forward time
      act(() => {
        jest.advanceTimersByTime(3000);
      });

      expect(callback).toHaveBeenCalledTimes(3);
    });

    it('should execute timeout callbacks once', () => {
      const callback = jest.fn();
      timerManager.setTimeout(callback, 1000, 'test-timeout');

      // Fast-forward time
      act(() => {
        jest.advanceTimersByTime(2000);
      });

      expect(callback).toHaveBeenCalledTimes(1);
      expect(timerManager.getActiveTimers()).toHaveLength(0); // Should be removed after execution
    });

    it('should clear specific timers', () => {
      const callback = jest.fn();
      const timerId = timerManager.setInterval(callback, 1000, 'test-interval');

      expect(timerManager.clearTimer(timerId)).toBe(true);
      expect(timerManager.getActiveTimers()).toHaveLength(0);

      // Fast-forward time - callback should not be called
      act(() => {
        jest.advanceTimersByTime(2000);
      });

      expect(callback).not.toHaveBeenCalled();
    });

    it('should destroy all timers', () => {
      const callback1 = jest.fn();
      const callback2 = jest.fn();
      
      timerManager.setInterval(callback1, 1000, 'interval-1');
      timerManager.setTimeout(callback2, 1000, 'timeout-1');

      expect(timerManager.getActiveTimers()).toHaveLength(2);

      timerManager.destroy();

      expect(timerManager.getActiveTimers()).toHaveLength(0);
      expect(timerManager.isDestroyed()).toBe(true);

      // Fast-forward time - callbacks should not be called
      act(() => {
        jest.advanceTimersByTime(2000);
      });

      expect(callback1).not.toHaveBeenCalled();
      expect(callback2).not.toHaveBeenCalled();
    });

    it('should not create timers after destruction', () => {
      timerManager.destroy();

      const callback = jest.fn();
      const timerId = timerManager.setInterval(callback, 1000, 'test-interval');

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

    it('should add and track subscriptions', () => {
      const cleanup = jest.fn();
      subscriptionManager.add('test-subscription', cleanup);

      expect(subscriptionManager.getActiveSubscriptions()).toContain('test-subscription');
    });

    it('should remove specific subscriptions', () => {
      const cleanup = jest.fn();
      subscriptionManager.add('test-subscription', cleanup);

      expect(subscriptionManager.remove('test-subscription')).toBe(true);
      expect(cleanup).toHaveBeenCalledTimes(1);
      expect(subscriptionManager.getActiveSubscriptions()).not.toContain('test-subscription');
    });

    it('should replace existing subscriptions with same name', () => {
      const cleanup1 = jest.fn();
      const cleanup2 = jest.fn();

      subscriptionManager.add('test-subscription', cleanup1);
      subscriptionManager.add('test-subscription', cleanup2);

      expect(cleanup1).toHaveBeenCalledTimes(1); // Should be cleaned up when replaced
      expect(subscriptionManager.getActiveSubscriptions()).toHaveLength(1);
    });

    it('should destroy all subscriptions', () => {
      const cleanup1 = jest.fn();
      const cleanup2 = jest.fn();

      subscriptionManager.add('subscription-1', cleanup1);
      subscriptionManager.add('subscription-2', cleanup2);

      subscriptionManager.destroy();

      expect(cleanup1).toHaveBeenCalledTimes(1);
      expect(cleanup2).toHaveBeenCalledTimes(1);
      expect(subscriptionManager.getActiveSubscriptions()).toHaveLength(0);
    });
  });

  describe('CancellableOperation', () => {
    let operation: CancellableOperation;

    beforeEach(() => {
      operation = new CancellableOperation();
    });

    it('should track cancellation state', () => {
      expect(operation.isCancelled()).toBe(false);

      operation.cancel();

      expect(operation.isCancelled()).toBe(true);
    });

    it('should execute cleanup functions on cancel', () => {
      const cleanup1 = jest.fn();
      const cleanup2 = jest.fn();

      operation.addCleanup(cleanup1);
      operation.addCleanup(cleanup2);

      operation.cancel();

      expect(cleanup1).toHaveBeenCalledTimes(1);
      expect(cleanup2).toHaveBeenCalledTimes(1);
    });

    it('should execute async operations with abort signal', async () => {
      const mockOperation = jest.fn().mockResolvedValue('result');

      const result = await operation.execute(mockOperation);

      expect(result).toBe('result');
      expect(mockOperation).toHaveBeenCalledWith(expect.any(AbortController.prototype.signal.constructor));
    });

    it('should return null for cancelled operations', async () => {
      operation.cancel();

      const mockOperation = jest.fn().mockResolvedValue('result');
      const result = await operation.execute(mockOperation);

      expect(result).toBeNull();
      expect(mockOperation).not.toHaveBeenCalled();
    });

    it('should handle aborted operations', async () => {
      const mockOperation = jest.fn().mockImplementation((signal: AbortSignal) => {
        const error = new Error('Operation aborted');
        error.name = 'AbortError';
        throw error;
      });

      const result = await operation.execute(mockOperation);

      expect(result).toBeNull();
    });
  });

  describe('createCancellableTimeout', () => {
    it('should execute callback after delay', () => {
      const callback = jest.fn();
      createCancellableTimeout(callback, 1000);

      act(() => {
        jest.advanceTimersByTime(1000);
      });

      expect(callback).toHaveBeenCalledTimes(1);
    });

    it('should cancel timeout before execution', () => {
      const callback = jest.fn();
      const cancel = createCancellableTimeout(callback, 1000);

      cancel();

      act(() => {
        jest.advanceTimersByTime(1000);
      });

      expect(callback).not.toHaveBeenCalled();
    });
  });

  describe('useMemoryManager hook', () => {
    it('should create and cleanup memory manager', () => {
      const { result, unmount } = renderHook(() => useMemoryManager());

      const memoryManager = result.current;
      expect(memoryManager).toBeInstanceOf(MemoryManager);

      const callback = jest.fn();
      const timerId = memoryManager.setInterval(callback, 1000, 'test-interval');

      expect(memoryManager.getDebugInfo().timers).toHaveLength(1);

      // Unmount should trigger cleanup
      unmount();

      // Manager should be destroyed
      expect(memoryManager.getDebugInfo().isDestroyed).toBe(true);
    });
  });

  describe('useCancellableOperation hook', () => {
    it('should create and cleanup cancellable operation', () => {
      const { result, unmount } = renderHook(() => useCancellableOperation());

      const operation = result.current;
      expect(operation).toBeInstanceOf(CancellableOperation);
      expect(operation.isCancelled()).toBe(false);

      // Unmount should trigger cancellation
      unmount();

      expect(operation.isCancelled()).toBe(true);
    });
  });

  describe('useSafeTimeout hook', () => {
    it('should create safe timeouts that cleanup on unmount', () => {
      const { result, unmount } = renderHook(() => useSafeTimeout());

      const createTimeout = result.current;
      const callback = jest.fn();

      const cancel = createTimeout(callback, 1000);

      // Unmount should cancel all timeouts
      unmount();

      act(() => {
        jest.advanceTimersByTime(1000);
      });

      expect(callback).not.toHaveBeenCalled();
    });

    it('should allow manual cancellation of timeouts', () => {
      const { result } = renderHook(() => useSafeTimeout());

      const createTimeout = result.current;
      const callback = jest.fn();

      const cancel = createTimeout(callback, 1000);
      cancel();

      act(() => {
        jest.advanceTimersByTime(1000);
      });

      expect(callback).not.toHaveBeenCalled();
    });
  });

  describe('useMountedRef hook', () => {
    it('should track component mount state', () => {
      const { result, unmount } = renderHook(() => useMountedRef());

      const isMountedRef = result.current;
      expect(isMountedRef.current).toBe(true);

      unmount();

      expect(isMountedRef.current).toBe(false);
    });
  });

  describe('useSafeAsync hook', () => {
    it('should execute async operations safely', async () => {
      const { result } = renderHook(() => useSafeAsync());

      const safeAsync = result.current;
      const mockOperation = jest.fn().mockResolvedValue('result');
      const onSuccess = jest.fn();

      const result_value = await safeAsync(mockOperation, onSuccess);

      expect(result_value).toBe('result');
      expect(onSuccess).toHaveBeenCalledWith('result');
    });

    it('should not execute callbacks after unmount', async () => {
      const { result, unmount } = renderHook(() => useSafeAsync());

      const safeAsync = result.current;
      const mockOperation = jest.fn().mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve('result'), 100))
      );
      const onSuccess = jest.fn();

      const promise = safeAsync(mockOperation, onSuccess);

      // Unmount before operation completes
      unmount();

      act(() => {
        jest.advanceTimersByTime(100);
      });

      const result_value = await promise;

      expect(result_value).toBeNull();
      expect(onSuccess).not.toHaveBeenCalled();
    });

    it('should handle errors safely', async () => {
      const { result } = renderHook(() => useSafeAsync());

      const safeAsync = result.current;
      const error = new Error('Test error');
      const mockOperation = jest.fn().mockRejectedValue(error);
      const onError = jest.fn();

      await expect(safeAsync(mockOperation, undefined, onError)).rejects.toThrow('Test error');
      expect(onError).toHaveBeenCalledWith(error);
    });
  });

  describe('Integration Tests', () => {
    it('should handle complex cleanup scenarios', () => {
      const { result: memoryResult, unmount: unmountMemory } = renderHook(() => useMemoryManager());
      const { result: operationResult, unmount: unmountOperation } = renderHook(() => useCancellableOperation());

      const memoryManager = memoryResult.current;
      const operation = operationResult.current;

      // Create multiple timers and subscriptions
      const callback1 = jest.fn();
      const callback2 = jest.fn();
      const cleanup1 = jest.fn();
      const cleanup2 = jest.fn();

      memoryManager.setInterval(callback1, 1000, 'interval-1');
      memoryManager.setTimeout(callback2, 2000, 'timeout-1');
      memoryManager.addSubscription('subscription-1', cleanup1);
      operation.addCleanup(cleanup2);

      // Verify everything is active
      expect(memoryManager.getDebugInfo().timers).toHaveLength(2);
      expect(memoryManager.getDebugInfo().subscriptions).toHaveLength(1);
      expect(operation.isCancelled()).toBe(false);

      // Unmount everything
      unmountMemory();
      unmountOperation();

      // Verify cleanup
      expect(memoryManager.getDebugInfo().isDestroyed).toBe(true);
      expect(operation.isCancelled()).toBe(true);
      expect(cleanup1).toHaveBeenCalledTimes(1);
      expect(cleanup2).toHaveBeenCalledTimes(1);

      // Verify timers don't execute
      act(() => {
        jest.advanceTimersByTime(3000);
      });

      expect(callback1).not.toHaveBeenCalled();
      expect(callback2).not.toHaveBeenCalled();
    });
  });
});