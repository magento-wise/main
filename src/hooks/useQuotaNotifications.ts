import { useState, useEffect } from 'react';
import { QuotaNotificationService, QuotaNotification } from '@/services/QuotaNotificationService';
import { useMemoryManager, useMountedRef, useCancellableOperation } from '@/utils/memoryManagement';

export const useQuotaNotifications = () => {
  const [notifications, setNotifications] = useState<QuotaNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const memoryManager = useMemoryManager();
  const isMountedRef = useMountedRef();
  const cancellableOperation = useCancellableOperation();
  const notificationService = QuotaNotificationService.getInstance();

  useEffect(() => {
    // Load initial notifications
    const loadNotifications = async () => {
      if (!isMountedRef.current || cancellableOperation.isCancelled()) {
        return;
      }

      setIsLoading(true);
      try {
        const result = await cancellableOperation.execute(async () => {
          return await notificationService.loadNotifications();
        });

        if (result !== null && isMountedRef.current) {
          setNotifications(result);
          setUnreadCount(notificationService.getUnreadCount());
        }
      } catch (error) {
        if (isMountedRef.current && !cancellableOperation.isCancelled()) {
          console.error('Failed to load quota notifications:', error);
        }
      } finally {
        if (isMountedRef.current) {
          setIsLoading(false);
        }
      }
    };

    loadNotifications();

    // Subscribe to notification updates with mount check
    const unsubscribe = notificationService.subscribe((updatedNotifications) => {
      if (isMountedRef.current) {
        setNotifications(updatedNotifications);
        setUnreadCount(notificationService.getUnreadCount());
      }
    });

    // Register cleanup with memory manager
    memoryManager.addSubscription('quota-notifications', () => {
      console.log('🧹 useQuotaNotifications: Cleaning up notification subscription');
      unsubscribe();
    });

    // Cleanup is handled automatically by useMemoryManager
  }, [memoryManager, isMountedRef, cancellableOperation]);

  const markAsRead = async (notificationId: string) => {
    if (!isMountedRef.current || cancellableOperation.isCancelled()) {
      return;
    }

    try {
      await cancellableOperation.execute(async () => {
        await notificationService.markAsRead(notificationId);
      });
    } catch (error) {
      if (isMountedRef.current && !cancellableOperation.isCancelled()) {
        console.error('Failed to mark notification as read:', error);
      }
    }
  };

  const markAllAsRead = async () => {
    if (!isMountedRef.current || cancellableOperation.isCancelled()) {
      return;
    }

    try {
      await cancellableOperation.execute(async () => {
        await notificationService.markAllAsRead();
      });
    } catch (error) {
      if (isMountedRef.current && !cancellableOperation.isCancelled()) {
        console.error('Failed to mark all notifications as read:', error);
      }
    }
  };

  const getNotificationsByType = (type: QuotaNotification['type']) => {
    return notifications.filter(n => n.type === type);
  };

  const getRecentNotifications = (hours: number = 24) => {
    const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);
    return notifications.filter(n => n.timestamp > cutoff);
  };

  const hasUnreadEmergencyNotifications = () => {
    return notifications.some(n => !n.read && n.type === 'emergency');
  };

  const hasUnreadCriticalNotifications = () => {
    return notifications.some(n => !n.read && (n.type === 'critical' || n.type === 'emergency'));
  };

  const refresh = async () => {
    if (!isMountedRef.current || cancellableOperation.isCancelled()) {
      return;
    }

    try {
      const result = await cancellableOperation.execute(async () => {
        return await notificationService.loadNotifications();
      });

      if (result !== null && isMountedRef.current) {
        setNotifications(result);
        setUnreadCount(notificationService.getUnreadCount());
      }
    } catch (error) {
      if (isMountedRef.current && !cancellableOperation.isCancelled()) {
        console.error('Failed to refresh notifications:', error);
      }
    }
  };

  return {
    notifications,
    isLoading,
    unreadCount,
    markAsRead,
    markAllAsRead,
    getNotificationsByType,
    getRecentNotifications,
    hasUnreadEmergencyNotifications,
    hasUnreadCriticalNotifications,
    refresh
  };
};