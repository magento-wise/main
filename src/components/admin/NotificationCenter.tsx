
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Bell, Mail, MessageSquare, AlertTriangle, CheckCircle, Clock, TrendingUp } from 'lucide-react';

const NotificationCenter = () => {
  const [alertSettings, setAlertSettings] = useState({
    systemDowntime: true,
    highErrorRate: true,
    costThreshold: true,
    usageWarning: true,
    flowFailures: true,
    newSignups: false,
    weeklyReports: true,
    smsAlerts: true,
  });

  const recentNotifications = [
    {
      id: 1,
      type: 'upgrade',
      title: 'Client upgraded to Pro plan',
      description: 'Tech Startup LLC upgraded from Basic to Pro',
      time: '2:34 PM',
      status: 'success',
      today: true
    },
    {
      id: 2,
      type: 'warning',
      title: 'High usage warning',
      description: 'Health Blog Co at 85% usage limit',
      time: '1:15 PM',
      status: 'warning',
      today: true
    },
    {
      id: 3,
      type: 'signup',
      title: 'New client signup',
      description: 'Marketing Agency XYZ joined the platform',
      time: '11:23 AM',
      status: 'success',
      today: true
    },
    {
      id: 4,
      type: 'system',
      title: 'System update deployed',
      description: 'Successfully deployed version 2.3.1',
      time: 'Monday',
      status: 'success',
      today: false
    },
    {
      id: 5,
      type: 'api',
      title: 'Claude API rate limit increased',
      description: 'Rate limit upgraded to premium tier',
      time: 'Tuesday',
      status: 'success',
      today: false
    },
  ];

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

  const handleSettingChange = (setting: string, value: boolean) => {
    setAlertSettings(prev => ({ ...prev, [setting]: value }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-white mb-2">🔔 Notifications & Alerts</h2>
        <p className="text-gray-300">Manage alerts, notifications, and system reports</p>
      </div>

      {/* Alert Configuration */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">🚨 Alert Configuration</CardTitle>
          <CardDescription className="text-gray-300">
            Configure when and how you want to be notified
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {/* Critical Alerts */}
            <div>
              <h3 className="text-white font-medium mb-4 flex items-center">
                <AlertTriangle className="w-4 h-4 mr-2 text-red-400" />
                Critical Alerts (SMS + Email)
              </h3>
              <div className="space-y-4 pl-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-white">System downtime {'>'} 5 minutes</div>
                    <div className="text-gray-400 text-sm">Immediate notification for system outages</div>
                  </div>
                  <Switch
                    checked={alertSettings.systemDowntime}
                    onCheckedChange={(value) => handleSettingChange('systemDowntime', value)}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-white">Error rate {'>'} 10% for 30 minutes</div>
                    <div className="text-gray-400 text-sm">High error rate threshold</div>
                  </div>
                  <Switch
                    checked={alertSettings.highErrorRate}
                    onCheckedChange={(value) => handleSettingChange('highErrorRate', value)}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-white">API costs exceed $500/month</div>
                    <div className="text-gray-400 text-sm">Budget threshold protection</div>
                  </div>
                  <Switch
                    checked={alertSettings.costThreshold}
                    onCheckedChange={(value) => handleSettingChange('costThreshold', value)}
                  />
                </div>
              </div>
            </div>

            {/* Warning Alerts */}
            <div>
              <h3 className="text-white font-medium mb-4 flex items-center">
                <Mail className="w-4 h-4 mr-2 text-yellow-400" />
                Warning Alerts (Email Only)
              </h3>
              <div className="space-y-4 pl-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-white">Client approaching usage limit (80%)</div>
                    <div className="text-gray-400 text-sm">Early warning for client overages</div>
                  </div>
                  <Switch
                    checked={alertSettings.usageWarning}
                    onCheckedChange={(value) => handleSettingChange('usageWarning', value)}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-white">Flow failures {'>'} 3 per day</div>
                    <div className="text-gray-400 text-sm">Workflow reliability monitoring</div>
                  </div>
                  <Switch
                    checked={alertSettings.flowFailures}
                    onCheckedChange={(value) => handleSettingChange('flowFailures', value)}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-white">New client signup</div>
                    <div className="text-gray-400 text-sm">Customer acquisition notifications</div>
                  </div>
                  <Switch
                    checked={alertSettings.newSignups}
                    onCheckedChange={(value) => handleSettingChange('newSignups', value)}
                  />
                </div>
              </div>
            </div>

            {/* Reports */}
            <div>
              <h3 className="text-white font-medium mb-4 flex items-center">
                <MessageSquare className="w-4 h-4 mr-2 text-blue-400" />
                Weekly Reports (Email)
              </h3>
              <div className="space-y-4 pl-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-white">Weekly summary report</div>
                    <div className="text-gray-400 text-sm">Revenue, growth metrics, and system health</div>
                  </div>
                  <Switch
                    checked={alertSettings.weeklyReports}
                    onCheckedChange={(value) => handleSettingChange('weeklyReports', value)}
                  />
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent Notifications */}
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
                {recentNotifications.filter(n => n.today).map((notification) => (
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
                {recentNotifications.filter(n => !n.today).map((notification) => (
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

      {/* Quick Actions */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">📧 Communication Tools</CardTitle>
          <CardDescription className="text-gray-300">
            Send notifications and communicate with clients
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              📧 Send Bulk Email
            </Button>
            <Button className="bg-purple-600 hover:bg-purple-700 text-white">
              📋 Create Announcement
            </Button>
            <Button className="bg-green-600 hover:bg-green-700 text-white">
              📊 Generate Report
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Test Notifications */}
      <Card className="bg-yellow-500/10 border-yellow-500/20">
        <CardHeader>
          <CardTitle className="text-yellow-400">🧪 Test Notifications</CardTitle>
          <CardDescription className="text-yellow-300">
            Test your notification settings to ensure they're working correctly
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex space-x-4">
            <Button variant="outline" className="bg-yellow-500/20 border-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30">
              Test Email Alert
            </Button>
            <Button variant="outline" className="bg-yellow-500/20 border-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30">
              Test SMS Alert
            </Button>
            <Button variant="outline" className="bg-yellow-500/20 border-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30">
              Test Weekly Report
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default NotificationCenter;
