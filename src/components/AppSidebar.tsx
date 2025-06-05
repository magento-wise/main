
import { useState } from "react";
import { 
  LayoutDashboard, 
  Settings, 
  FileText, 
  Target, 
  BarChart3,
  Users,
  Zap,
  MessageCircle,
  LogOut
} from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { SupportModal } from "@/components/support/SupportModal";
import { useAuth } from "@/hooks/useAuth";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";

const navigationItems = [
  { 
    title: "Articles", 
    url: "/articles", 
    icon: FileText,
    description: "Manage and review articles"
  },
  { 
    title: "Analytics", 
    url: "/analytics", 
    icon: BarChart3,
    description: "Content performance insights"
  },
  { 
    title: "Content Strategy", 
    url: "/dashboard#strategy", 
    icon: Target,
    description: "Configure content goals and voice"
  },
  { 
    title: "Channel Manager", 
    url: "/dashboard#channels", 
    icon: Zap,
    description: "Manage publishing channels"
  },
  { 
    title: "Customer Portal", 
    url: "/customer-dashboard", 
    icon: Users,
    description: "Customer management"
  },
  { 
    title: "Settings", 
    url: "/settings", 
    icon: Settings,
    description: "Account and app settings"
  },
  { 
    title: "Dashboard", 
    url: "/dashboard", 
    icon: LayoutDashboard,
    description: "Main dashboard overview"
  }
];

export function AppSidebar() {
  const { state } = useSidebar();
  const location = useLocation();
  const currentPath = location.pathname;
  const currentHash = location.hash;
  const collapsed = state === "collapsed";
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const { signOut } = useAuth();

  const isActive = (url: string) => {
    if (url.includes('#')) {
      const [path, hash] = url.split('#');
      return currentPath === path && currentHash === `#${hash}`;
    }
    return currentPath === url;
  };

  const getNavClasses = (url: string) => {
    const active = isActive(url);
    return active 
      ? "bg-purple-600/20 text-purple-200 border-r-2 border-purple-400" 
      : "text-black hover:bg-white/5 hover:text-slate-800";
  };

  const handleLogout = async () => {
    try {
      await signOut();
      // Redirect to the main website
      window.location.href = 'https://authorityrank.app';
    } catch (error) {
      console.error('Logout error:', error);
      // Even if logout fails, redirect to main website
      window.location.href = 'https://authorityrank.app';
    }
  };

  return (
    <Sidebar className="border-r border-white/10 bg-slate-900/95 backdrop-blur-md">
      <SidebarContent>
        <div className="p-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            {!collapsed && (
              <div>
                <h2 className="text-black font-semibold">Content Hub</h2>
                <p className="text-xs text-gray-600">AI Content Platform</p>
              </div>
            )}
          </div>
        </div>

        <SidebarGroup className="px-2 py-4 flex-1">
          {!collapsed && (
            <SidebarGroupLabel className="text-slate-500 text-xs uppercase tracking-wide px-2 mb-2">
              Navigation
            </SidebarGroupLabel>
          )}
          
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {navigationItems.map((item, index) => (
                <div key={item.title}>
                  <SidebarMenuItem>
                    <SidebarMenuButton 
                      asChild 
                      className="w-full"
                      tooltip={collapsed ? item.title : undefined}
                    >
                      <NavLink 
                        to={item.url} 
                        className={`flex items-center ${collapsed ? 'justify-center p-2' : 'gap-3 px-3 py-2'} rounded-lg transition-all duration-200 ${getNavClasses(item.url)}`}
                      >
                        <item.icon className={`${collapsed ? 'w-5 h-5' : 'w-5 h-5'} flex-shrink-0`} />
                        {!collapsed && (
                          <div className="flex-1 min-w-0">
                            <span className="block text-sm font-medium">{item.title}</span>
                            <span className="block text-xs text-gray-600 truncate">{item.description}</span>
                          </div>
                        )}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  {/* Add separator line between items, but not after the last item */}
                  {index < navigationItems.length - 1 && !collapsed && (
                    <div className="my-2 mx-3 border-b border-slate-300/30"></div>
                  )}
                </div>
              ))}
              
              {/* Separator before support and logout items */}
              {!collapsed && <div className="my-2 mx-3 border-b border-slate-300/30"></div>}
              
              {/* Support menu item */}
              <SidebarMenuItem>
                <SidebarMenuButton 
                  asChild 
                  className="w-full"
                  tooltip={collapsed ? "Support" : undefined}
                >
                  <button 
                    onClick={() => setIsSupportModalOpen(true)}
                    className={`flex items-center ${collapsed ? 'justify-center p-2' : 'gap-3 px-3 py-2'} rounded-lg transition-all duration-200 text-black hover:bg-white/5 hover:text-slate-800 w-full text-left`}
                  >
                    <MessageCircle className="w-5 h-5 flex-shrink-0" />
                    {!collapsed && (
                      <div className="flex-1 min-w-0">
                        <span className="block text-sm font-medium">Support</span>
                        <span className="block text-xs text-gray-600 truncate">Open support ticket</span>
                      </div>
                    )}
                  </button>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Logout section at the bottom */}
        <div className="p-2 border-t border-white/10">
          <SidebarMenuItem>
            <SidebarMenuButton 
              asChild 
              className="w-full"
              tooltip={collapsed ? "Log Out" : undefined}
            >
              <button 
                onClick={handleLogout}
                className={`flex items-center ${collapsed ? 'justify-center p-2' : 'gap-3 px-3 py-2'} rounded-lg transition-all duration-200 text-red-600 hover:bg-red-50 hover:text-red-700 w-full text-left`}
              >
                <LogOut className="w-5 h-5 flex-shrink-0" />
                {!collapsed && (
                  <div className="flex-1 min-w-0">
                    <span className="block text-sm font-medium">Log Out</span>
                    <span className="block text-xs text-red-500 truncate">Return to main site</span>
                  </div>
                )}
              </button>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </div>
      </SidebarContent>
      
      <SupportModal 
        isOpen={isSupportModalOpen} 
        onClose={() => setIsSupportModalOpen(false)} 
      />
    </Sidebar>
  );
}
