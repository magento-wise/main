
import React, { useState } from 'react';
import { User, Settings, Bell, LogOut, Edit, Mail, Phone, Calendar, Shield } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TimezoneSettings } from '@/components/settings/TimezoneSettings';

export const UserPanel = () => {
  const [activeTab, setActiveTab] = useState('profile');

  const user = {
    name: 'Sarah Johnson',
    email: 'sarah.johnson@example.com',
    phone: '+1 (555) 123-4567',
    role: 'Premium User',
    joinDate: 'March 2024',
    avatar: '/placeholder.svg',
    timezone: 'UTC'
  };

  const stats = [
    { label: 'Projects', value: '12', color: 'bg-blue-500' },
    { label: 'Posts', value: '248', color: 'bg-green-500' },
    { label: 'Views', value: '1.2K', color: 'bg-purple-500' },
    { label: 'Likes', value: '456', color: 'bg-orange-500' }
  ];

  const menuItems = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield }
  ];

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header Section */}
      <Card className="bg-gradient-to-r from-blue-500 to-purple-600 border-0 text-white">
        <CardContent className="p-8">
          <div className="flex items-center gap-6">
            <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center">
              <User className="w-12 h-12 text-white" />
            </div>
            <div className="flex-1">
              <h1 className="text-3xl font-bold mb-2">{user.name}</h1>
              <p className="text-white/80 text-lg mb-1">{user.email}</p>
              <div className="flex items-center gap-4">
                <Badge className="bg-white/20 text-white border-0 hover:bg-white/30">
                  {user.role}
                </Badge>
                <span className="text-white/70">Member since {user.joinDate}</span>
              </div>
            </div>
            <Button variant="ghost" className="text-white hover:bg-white/10 border border-white/20">
              <Edit className="w-4 h-4 mr-2" />
              Edit Profile
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Stats Section */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <Card key={index} className="border-0 shadow-none bg-gray-50">
            <CardContent className="p-6 text-center">
              <div className={`w-12 h-12 ${stat.color} rounded-full flex items-center justify-center mx-auto mb-3`}>
                <span className="text-white font-bold text-lg">{stat.value}</span>
              </div>
              <p className="text-gray-600 font-medium">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Navigation Menu */}
        <Card className="lg:col-span-1 border-0 shadow-none bg-gray-50">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Menu</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {menuItems.map((item) => {
              const IconComponent = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-all ${
                    activeTab === item.id
                      ? 'bg-blue-500 text-white shadow-none'
                      : 'bg-white text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <IconComponent className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </button>
              );
            })}
            <hr className="my-4 border-gray-200" />
            <button className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left text-red-600 hover:bg-red-50 transition-all">
              <LogOut className="w-5 h-5" />
              <span className="font-medium">Sign Out</span>
            </button>
          </CardContent>
        </Card>

        {/* Content Area */}
        <Card className="lg:col-span-3 border-0 shadow-none">
          <CardHeader>
            <CardTitle className="text-xl">
              {menuItems.find(item => item.id === activeTab)?.label}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {activeTab === 'profile' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3 mb-2">
                        <Mail className="w-5 h-5 text-gray-500" />
                        <span className="font-medium text-gray-700">Email</span>
                      </div>
                      <p className="text-gray-900">{user.email}</p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3 mb-2">
                        <Phone className="w-5 h-5 text-gray-500" />
                        <span className="font-medium text-gray-700">Phone</span>
                      </div>
                      <p className="text-gray-900">{user.phone}</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3 mb-2">
                        <Calendar className="w-5 h-5 text-gray-500" />
                        <span className="font-medium text-gray-700">Join Date</span>
                      </div>
                      <p className="text-gray-900">{user.joinDate}</p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3 mb-2">
                        <Shield className="w-5 h-5 text-gray-500" />
                        <span className="font-medium text-gray-700">Account Type</span>
                      </div>
                      <p className="text-gray-900">{user.role}</p>
                    </div>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button className="bg-blue-500 hover:bg-blue-600 text-white border-0 shadow-none">
                    Update Profile
                  </Button>
                  <Button variant="outline" className="border-gray-300 hover:bg-gray-50">
                    Change Password
                  </Button>
                </div>
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold mb-4">Account Settings</h3>
                
                <TimezoneSettings
                  timezone={user.timezone}
                  onTimezoneChange={async (timezone) => {
                    console.log('Timezone changed to:', timezone);
                    // Here you would typically save to the database
                    return true;
                  }}
                />
                
                <div className="space-y-3">
                  <h4 className="text-md font-medium text-gray-700 mb-3">Notification Preferences</h4>
                  {['Email Notifications', 'SMS Alerts', 'Marketing Updates', 'Security Alerts'].map((setting, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <span className="font-medium text-gray-700">{setting}</span>
                      <div className="w-12 h-6 bg-green-500 rounded-full flex items-center justify-end px-1">
                        <div className="w-4 h-4 bg-white rounded-full"></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold mb-4">Recent Notifications</h3>
                <div className="space-y-3">
                  {[
                    { title: 'Profile Updated', time: '2 hours ago', type: 'success' },
                    { title: 'New Message Received', time: '5 hours ago', type: 'info' },
                    { title: 'Security Alert', time: '1 day ago', type: 'warning' }
                  ].map((notification, index) => (
                    <div key={index} className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                      <div className={`w-3 h-3 rounded-full ${
                        notification.type === 'success' ? 'bg-green-500' :
                        notification.type === 'info' ? 'bg-blue-500' : 'bg-orange-500'
                      }`}></div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{notification.title}</p>
                        <p className="text-sm text-gray-500">{notification.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold mb-4">Security Settings</h3>
                <div className="space-y-3">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-medium text-gray-900 mb-2">Two-Factor Authentication</h4>
                    <p className="text-gray-600 mb-3">Add an extra layer of security to your account</p>
                    <Button className="bg-green-500 hover:bg-green-600 text-white border-0 shadow-none">
                      Enable 2FA
                    </Button>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-medium text-gray-900 mb-2">Active Sessions</h4>
                    <p className="text-gray-600 mb-3">Manage your active login sessions</p>
                    <Button variant="outline" className="border-gray-300 hover:bg-gray-50">
                      View Sessions
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
