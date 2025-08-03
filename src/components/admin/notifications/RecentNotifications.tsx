
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Bell, AlertTriangle, CheckCircle, Clock, TrendingUp } from 'lucide-react';

interface Notification {
  id: number;
  type: string;
  title: string;
  description: string;
  time: string;
  status: string;
  today: boolean;
}

interface RecentNotificationsProps {
  notifications: Notification[];
}

const RecentNotifications = ({ notifications }: RecentNotificationsProps) => {
  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'upgrade':
        return <TrendingUp className="w-4 h-4 text-green-400" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-400" />;
      case 'signup':
        return <CheckCircle className="w-4 h-4 text-blue-400" />;
      case 'system':
        return <CheckCircle className="w-4 h-4 text-purple-400" />;
      case 'api':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      default:
        return <Bell className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      'success': 'bg-green-500/20 text-green-400',
      'warning': 'bg-yellow-500/20 text-yellow-400',
      'error': 'bg-red-500/20 text-red-400',
      'info': 'bg-blue-500/20 text-blue-400'
    };
    return variants[status] || 'bg-gray-500/20 text-gray-400';
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">📬 Recent Notifications</CardTitle>
        <CardDescription className="text-gray-300">
          Latest alerts and system events
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Today's notifications */}
          <div>
            <h3 className="text-white font-medium mb-3 flex items-center">
              <Clock className="w-4 h-4 mr-2" />
              🔔 Today
            </h3>
            <div className="space-y-3">
              {notifications.filter(n => n.today).map((notification) => (
                <div key={notification.id} className="flex items-start space-x-3 p-3 bg-white/5 rounded-lg">
                  {getNotificationIcon(notification.type)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="text-white font-medium">{notification.title}</h4>
                      <span className="text-gray-400 text-sm">{notification.time}</span>
                    </div>
                    <p className="text-gray-400 text-sm mt-1">{notification.description}</p>
                  </div>
                  <Badge className={getStatusBadge(notification.status)}>
                    {notification.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>

          {/* This week's notifications */}
          <div>
            <h3 className="text-white font-medium mb-3 flex items-center">
              <Clock className="w-4 h-4 mr-2" />
              📅 This Week
            </h3>
            <div className="space-y-3">
              {notifications.filter(n => !n.today).map((notification) => (
                <div key={notification.id} className="flex items-start space-x-3 p-3 bg-white/5 rounded-lg">
                  {getNotificationIcon(notification.type)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="text-white font-medium">{notification.title}</h4>
                      <span className="text-gray-400 text-sm">{notification.time}</span>
                    </div>
                    <p className="text-gray-400 text-sm mt-1">{notification.description}</p>
                  </div>
                  <Badge className={getStatusBadge(notification.status)}>
                    {notification.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default RecentNotifications;
