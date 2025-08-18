import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface QuotaNotification {
  id: string;
  type: 'warning' | 'critical' | 'emergency' | 'protection_activated' | 'protection_disabled';
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  metadata?: {
    quotaUsed?: number;
    quotaLimit?: number;
    percentage?: number;
    actionId?: string;
    protectionLevel?: string;
  };
}

export class QuotaNotificationService {
  private static instance: QuotaNotificationService;
  private notifications: QuotaNotification[] = [];
  private listeners: ((notifications: QuotaNotification[]) => void)[] = [];

  static getInstance(): QuotaNotificationService {
    if (!QuotaNotificationService.instance) {
      QuotaNotificationService.instance = new QuotaNotificationService();
    }
    return QuotaNotificationService.instance;
  }

  async sendQuotaAlert(
    type: QuotaNotification['type'],
    title: string,
    message: string,
    metadata?: QuotaNotification['metadata']
  ): Promise<void> {
    const notification: QuotaNotification = {
      id: `quota-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      title,
      message,
      timestamp: new Date(),
      read: false,
      metadata
    };

    // Add to local notifications
    this.notifications.unshift(notification);
    
    // Keep only last 50 notifications
    if (this.notifications.length > 50) {
      this.notifications = this.notifications.slice(0, 50);
    }

    // Store in database
    try {
      await supabase
        .from('quota_notifications')
        .insert([{
          notification_id: notification.id,
          type: notification.type,
          title: notification.title,
          message: notification.message,
          timestamp: notification.timestamp.toISOString(),
          read: false,
          metadata: notification.metadata || {}
        }]);
    } catch (error) {
      console.error('Failed to store quota notification:', error);
    }

    // Show toast notification
    this.showToastNotification(notification);

    // Notify listeners
    this.notifyListeners();
  }

  private showToastNotification(notification: QuotaNotification): void {
    const toastOptions = {
      duration: this.getToastDuration(notification.type),
      action: notification.type === 'emergency' ? {
        label: 'View Details',
        onClick: () => this.openQuotaManager()
      } : undefined
    };

    switch (notification.type) {
      case 'warning':
        toast.warning(notification.title, {
          description: notification.message,
          ...toastOptions
        });
        break;
      case 'critical':
      case 'emergency':
        toast.error(notification.title, {
          description: notification.message,
          ...toastOptions
        });
        break;
      case 'protection_activated':
        toast.error(notification.title, {
          description: notification.message,
          ...toastOptions
        });
        break;
      case 'protection_disabled':
        toast.success(notification.title, {
          description: notification.message,
          ...toastOptions
        });
        break;
      default:
        toast.info(notification.title, {
          description: notification.message,
          ...toastOptions
        });
    }
  }

  private getToastDuration(type: QuotaNotification['type']): number {
    switch (type) {
      case 'emergency':
        return 10000; // 10 seconds
      case 'critical':
        return 8000; // 8 seconds
      case 'warning':
        return 6000; // 6 seconds
      default:
        return 4000; // 4 seconds
    }
  }

  private openQuotaManager(): void {
    // Navigate to quota manager - this would integrate with your routing system
    window.location.hash = '#/admin/quota-protection';
  }

  async loadNotifications(limit: number = 20): Promise<QuotaNotification[]> {
    try {
      const { data, error } = await supabase
        .from('quota_notifications')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Failed to load quota notifications:', error);
        return this.notifications.slice(0, limit);
      }

      const loadedNotifications = data?.map(item => ({
        id: item.notification_id,
        type: item.type,
        title: item.title,
        message: item.message,
        timestamp: new Date(item.timestamp),
        read: item.read,
        metadata: item.metadata
      })) || [];

      this.notifications = loadedNotifications;
      this.notifyListeners();
      
      return loadedNotifications;
    } catch (error) {
      console.error('Error loading quota notifications:', error);
      return this.notifications.slice(0, limit);
    }
  }

  async markAsRead(notificationId: string): Promise<void> {
    // Update local state
    const notification = this.notifications.find(n => n.id === notificationId);
    if (notification) {
      notification.read = true;
    }

    // Update database
    try {
      await supabase
        .from('quota_notifications')
        .update({ read: true })
        .eq('notification_id', notificationId);
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }

    this.notifyListeners();
  }

  async markAllAsRead(): Promise<void> {
    // Update local state
    this.notifications.forEach(n => n.read = true);

    // Update database
    try {
      await supabase
        .from('quota_notifications')
        .update({ read: true })
        .eq('read', false);
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
    }

    this.notifyListeners();
  }

  getUnreadCount(): number {
    return this.notifications.filter(n => !n.read).length;
  }

  getNotifications(): QuotaNotification[] {
    return [...this.notifications];
  }

  subscribe(listener: (notifications: QuotaNotification[]) => void): () => void {
    this.listeners.push(listener);
    
    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => {
      try {
        listener([...this.notifications]);
      } catch (error) {
        console.error('Error notifying quota notification listener:', error);
      }
    });
  }

  // Predefined notification templates
  async sendQuotaWarning(quotaUsed: number, quotaLimit: number, percentage: number): Promise<void> {
    await this.sendQuotaAlert(
      'warning',
      'YouTube Quota Warning',
      `API usage has reached ${percentage.toFixed(1)}% of daily limit. Consider reducing background operations.`,
      { quotaUsed, quotaLimit, percentage }
    );
  }

  async sendQuotaCritical(quotaUsed: number, quotaLimit: number, percentage: number): Promise<void> {
    await this.sendQuotaAlert(
      'critical',
      'YouTube Quota Critical',
      `API usage has reached ${percentage.toFixed(1)}% of daily limit. Background fetching has been automatically disabled.`,
      { quotaUsed, quotaLimit, percentage, protectionLevel: 'critical' }
    );
  }

  async sendQuotaEmergency(quotaUsed: number, quotaLimit: number, percentage: number): Promise<void> {
    await this.sendQuotaAlert(
      'emergency',
      'YouTube Quota Emergency',
      `API usage has reached ${percentage.toFixed(1)}% of daily limit. Emergency protection activated - only critical functions allowed.`,
      { quotaUsed, quotaLimit, percentage, protectionLevel: 'emergency' }
    );
  }

  async sendProtectionActivated(level: string, reason: string): Promise<void> {
    await this.sendQuotaAlert(
      'protection_activated',
      'Quota Protection Activated',
      `${level} protection has been activated: ${reason}`,
      { protectionLevel: level }
    );
  }

  async sendProtectionDisabled(reason: string): Promise<void> {
    await this.sendQuotaAlert(
      'protection_disabled',
      'Quota Protection Disabled',
      `Quota protection has been disabled: ${reason}`,
      { protectionLevel: 'disabled' }
    );
  }

  async sendApiCallBlocked(functionName: string, reason: string, retryAfter?: number): Promise<void> {
    const retryMessage = retryAfter ? ` Retry after ${Math.round(retryAfter / 60)} minutes.` : '';
    
    await this.sendQuotaAlert(
      'warning',
      'API Call Blocked',
      `${functionName} was blocked by quota protection: ${reason}${retryMessage}`,
      { protectionLevel: 'active' }
    );
  }
}