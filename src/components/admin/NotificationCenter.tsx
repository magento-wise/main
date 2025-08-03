
import React, { useState } from 'react';
import AlertConfiguration from './notifications/AlertConfiguration';
import RecentNotifications from './notifications/RecentNotifications';
import CommunicationTools from './notifications/CommunicationTools';
import TestNotifications from './notifications/TestNotifications';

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

      <AlertConfiguration 
        alertSettings={alertSettings} 
        onSettingChange={handleSettingChange} 
      />

      <RecentNotifications notifications={recentNotifications} />

      <CommunicationTools />

      <TestNotifications />
    </div>
  );
};

export default NotificationCenter;
