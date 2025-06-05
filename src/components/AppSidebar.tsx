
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
  Zap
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
} from '@/components/ui/sidebar';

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
  
  // Show expanded content when manually expanded OR when hovered over collapsed sidebar
  const showExpandedContent = state === 'expanded' || (state === 'collapsed' && isHovered);

  const handleMouseEnter = () => {
    if (state === 'collapsed') {
      setIsHovered(true);
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
  };

  return (
    <div 
      className="relative"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <Sidebar 
        collapsible="icon" 
        className={`transition-all duration-300 ease-in-out h-full ${
          showExpandedContent ? 'w-80' : 'w-16'
        }`}
      >
        <SidebarHeader className={`border-b border-gray-200 transition-all duration-300 ${
          showExpandedContent ? 'p-6' : 'p-2'
        }`}>
          {/* Sidebar Toggle Button */}
          <div className="flex items-center justify-between mb-6">
            <SidebarTrigger className="h-8 w-8 p-0" />
          </div>

          {/* Brand Header - only show when expanded */}
          {showExpandedContent && (
            <div className="animate-fade-in">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                  <Zap className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-gray-900">Content Hub</h1>
                  <p className="text-sm text-gray-500">AI Content Platform</p>
                </div>
              </div>

              {/* User Profile Section */}
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-medium rounded">
                    Premium
                  </span>
                </div>
                <p className="text-sm font-medium text-gray-900">yacov.vgl@gmail.com</p>
                <p className="text-xs text-gray-500">Asia/Hebron</p>
              </div>
            </div>
          )}

          {/* Collapsed brand icon */}
          {!showExpandedContent && (
            <div className="flex items-center justify-center mb-4">
              <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                <Zap className="w-5 h-5 text-white" />
              </div>
            </div>
          )}
        </SidebarHeader>

        <SidebarContent className="p-4">
          <SidebarGroup>
            {showExpandedContent && (
              <SidebarGroupLabel className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2 animate-fade-in">
                NAVIGATION
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu className="space-y-1">
                {navigationItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton 
                      asChild 
                      isActive={location.pathname === item.url}
                      tooltip={!showExpandedContent ? item.title : undefined}
                    >
                      <Link 
                        to={item.url}
                        className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors hover:bg-gray-100 data-[active=true]:bg-purple-50 data-[active=true]:text-purple-700"
                      >
                        <item.icon className="w-5 h-5 flex-shrink-0" />
                        {showExpandedContent && (
                          <div className="flex-1 min-w-0 animate-fade-in">
                            <div className="font-medium truncate">{item.title}</div>
                            <div className="text-xs text-gray-500 truncate">{item.description}</div>
                          </div>
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    </div>
  );
}
