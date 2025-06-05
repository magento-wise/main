
import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Calendar, 
  Home, 
  Search, 
  Settings, 
  BarChart3, 
  FileText, 
  Users, 
  HelpCircle,
  Target,
  Zap,
  LogOut,
  User
} from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
  SidebarFooter,
} from '@/components/ui/sidebar';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';

const navigationItems = [
  {
    title: 'Dashboard',
    url: '/dashboard',
    icon: Home,
    description: 'Main dashboard overview'
  },
  {
    title: 'Articles',
    url: '/articles',
    icon: FileText,
    description: 'Manage and review articles'
  },
  {
    title: 'Analytics',
    url: '/analytics',
    icon: BarChart3,
    description: 'Content performance insights'
  },
  {
    title: 'Content Strategy',
    url: '/strategy',
    icon: Target,
    description: 'Configure content goals and voice'
  },
  {
    title: 'Channel Manager',
    url: '/channels',
    icon: Zap,
    description: 'Manage publishing channels'
  },
  {
    title: 'Customer Portal',
    url: '/customer-dashboard',
    icon: Users,
    description: 'Customer management'
  },
  {
    title: 'Settings',
    url: '/settings',
    icon: Settings,
    description: 'Account and app settings'
  },
  {
    title: 'Support',
    url: '/support',
    icon: HelpCircle,
    description: 'Open support ticket'
  },
];

export function AppSidebar() {
  const location = useLocation();
  const { state } = useSidebar();
  const [isHovered, setIsHovered] = useState(false);
  const { user, signOut } = useAuth();

  return (
    <div className="relative">
      {/* Collapsed Sidebar - Always visible */}
      <div 
        className="fixed left-0 top-0 h-full w-16 bg-white border-r border-gray-200 z-40 flex flex-col"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className="border-b border-gray-200 p-2">
          <div className="flex items-center justify-between mb-6">
            <SidebarTrigger className="h-8 w-8 p-0" />
          </div>

          <div className="flex items-center justify-center mb-4">
            <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
          </div>
        </div>

        <div className="flex-1 p-4">
          <div className="space-y-1">
            {navigationItems.map((item) => (
              <Link
                key={item.title}
                to={item.url}
                className={`flex items-center justify-center p-2 rounded-lg text-sm font-medium transition-colors hover:bg-gray-100 ${
                  location.pathname === item.url 
                    ? 'bg-purple-50 text-purple-700' 
                    : 'text-gray-700'
                }`}
              >
                <item.icon className="w-5 h-5" />
              </Link>
            ))}
          </div>
        </div>

        {/* Collapsed User Section */}
        <div className="p-2 border-t border-gray-200">
          <button
            onClick={signOut}
            className="flex items-center justify-center p-2 rounded-lg text-sm font-medium transition-colors hover:bg-red-50 text-red-600 w-full"
            title="Sign Out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Expanded Sidebar - Shows on hover */}
      {isHovered && (
        <div 
          className="fixed left-16 top-0 h-full w-64 bg-white border-r border-gray-200 shadow-xl z-50 transition-all duration-200 ease-out"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-900">Content Hub</h1>
                <p className="text-sm text-gray-500">AI Content Platform</p>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-medium rounded">
                  Premium
                </span>
              </div>
              <p className="text-sm font-medium text-gray-900">{user?.email}</p>
              <p className="text-xs text-gray-500">Asia/Hebron</p>
            </div>
          </div>

          <div className="p-4 flex-1">
            <div className="mb-2">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
                NAVIGATION
              </p>
            </div>
            <div className="space-y-1">
              {navigationItems.map((item) => (
                <Link
                  key={item.title}
                  to={item.url}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors hover:bg-gray-100 ${
                    location.pathname === item.url 
                      ? 'bg-purple-50 text-purple-700' 
                      : 'text-gray-700'
                  }`}
                >
                  <item.icon className="w-5 h-5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{item.title}</div>
                    <div className="text-xs text-gray-500 truncate">{item.description}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Expanded User Section with Logout */}
          <div className="p-4 border-t border-gray-200">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                <User className="w-4 h-4 text-gray-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{user?.email}</p>
                <p className="text-xs text-gray-500">Account Settings</p>
              </div>
            </div>
            <Button
              onClick={signOut}
              variant="outline"
              size="sm"
              className="w-full justify-start text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
