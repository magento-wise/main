import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuHeader,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  Bell, 
  BellRing, 
  AlertTriangle, 
  Shield, 
  CheckCircle,
  Clock,
  MarkAsRead
} from 'lucide-react';
import { useQuotaNotifications } from '@/hooks/useQuotaNotifications';
import { QuotaNotification } from '@/services/QuotaNotificationService';
import { formatDistanceToNow } from 'date-fns';

export const QuotaNotificationBell = () => {
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    hasUnreadEmergencyNotifications,
    hasUnreadCriticalNotifications
  } = useQuotaNotifications();

  const [isOpen, setIsOpen] = useState(false);

  const getNotificationIcon = (type: QuotaNotification['type']) => {
    switch (type) {
      case 'emergency':
        return <Shield className="h-4 w-4 text-red-600" />;
      case 'critical':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'protection_activated':
        return <Shield className="h-4 w-4 text-orange-500" />;
      case 'protection_disabled':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      default:
        return <Bell className="h-4 w-4 text-gray-500" />;
    }
  };

  const getNotificationColor = (type: QuotaNotification['type'], read: boolean) => {
    const baseClasses = read ? 'opacity-60' : '';
    switch (type) {
      case 'emergency':
        return `bg-red-50 border-red-200 ${baseClasses}`;
      case 'critical':
        return `bg-red-50 border-red-200 ${baseClasses}`;
      case 'warning':
        return `bg-yellow-50 border-yellow-200 ${baseClasses}`;
      case 'protection_activated':
        return `bg-orange-50 border-orange-200 ${baseClasses}`;
      case 'protection_disabled':
        return `bg-green-50 border-green-200 ${baseClasses}`;
      default:
        return `bg-gray-50 border-gray-200 ${baseClasses}`;
    }
  };

  const getBellIcon = () => {
    if (hasUnreadEmergencyNotifications()) {
      return <BellRing className="h-5 w-5 text-red-600 animate-pulse" />;
    }
    if (hasUnreadCriticalNotifications()) {
      return <BellRing className="h-5 w-5 text-red-500" />;
    }
    if (unreadCount > 0) {
      return <BellRing className="h-5 w-5 text-blue-600" />;
    }
    return <Bell className="h-5 w-5 text-gray-600" />;
  };

  const handleNotificationClick = async (notification: QuotaNotification) => {
    if (!notification.read) {
      await markAsRead(notification.id);
    }
    
    // Navigate to quota manager for critical notifications
    if (notification.type === 'emergency' || notification.type === 'critical') {
      window.location.hash = '#/admin/quota-protection';
    }
  };

  const recentNotifications = notifications.slice(0, 10); // Show last 10 notifications

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="relative">
          {getBellIcon()}
          {unreadCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="end" className="w-80 max-h-96 overflow-y-auto">
        <DropdownMenuHeader className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            <span className="font-semibold">Quota Notifications</span>
          </div>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={markAllAsRead}
              className="h-6 px-2 text-xs"
            >
              <MarkAsRead className="h-3 w-3 mr-1" />
              Mark all read
            </Button>
          )}
        </DropdownMenuHeader>
        
        <DropdownMenuSeparator />
        
        {recentNotifications.length === 0 ? (
          <div className="p-4 text-center text-gray-500">
            <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No notifications</p>
          </div>
        ) : (
          <div className="space-y-1">
            {recentNotifications.map((notification) => (
              <DropdownMenuItem
                key={notification.id}
                className={`p-3 cursor-pointer border-l-4 ${getNotificationColor(notification.type, notification.read)}`}
                onClick={() => handleNotificationClick(notification)}
              >
                <div className="flex items-start gap-3 w-full">
                  {getNotificationIcon(notification.type)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className={`text-sm font-medium truncate ${notification.read ? 'text-gray-600' : 'text-gray-900'}`}>
                        {notification.title}
                      </h4>
                      {!notification.read && (
                        <div className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0 ml-2" />
                      )}
                    </div>
                    <p className={`text-xs mb-1 ${notification.read ? 'text-gray-500' : 'text-gray-700'}`}>
                      {notification.message}
                    </p>
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <Clock className="h-3 w-3" />
                      {formatDistanceToNow(notification.timestamp, { addSuffix: true })}
                    </div>
                  </div>
                </div>
              </DropdownMenuItem>
            ))}
          </div>
        )}
        
        {notifications.length > 10 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              className="text-center text-blue-600 hover:text-blue-700"
              onClick={() => window.location.hash = '#/admin/quota-protection'}
            >
              View all notifications
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};