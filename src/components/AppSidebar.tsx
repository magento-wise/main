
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
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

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
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const { user, signOut } = useAuth();

  // Fetch customer data to get user details
  const { data: customer } = useQuery({
    queryKey: ['customer', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', user.id)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user
  });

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
      window.location.href = 'https://authorityrank.app';
    } catch (error) {
      console.error('Logout error:', error);
      window.location.href = 'https://authorityrank.app';
    }
  };

  // Get user's timezone
  const getCurrentTimezone = () => {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  };

  // Get user display name
  const getUserDisplayName = () => {
    if (customer?.full_name) {
      return customer.full_name;
    }
    if (user?.user_metadata?.full_name) {
      return user.user_metadata.full_name;
    }
    if (user?.email) {
      return user.email.split('@')[0];
    }
    return 'User';
  };

  return (
    <Sidebar className="border-r border-white/10 bg-slate-900/95 backdrop-blur-md" collapsible="icon">
      <SidebarContent>
        <div className="p-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <div className="group-data-[collapsible=icon]:hidden flex-1 min-w-0">
              <h2 className="text-black font-semibold">Content Hub</h2>
              <p className="text-xs text-gray-600">AI Content Platform</p>
              
              {/* User Information */}
              <div className="mt-3 pt-2 border-t border-white/10">
                <div className="text-xs text-gray-500 mb-1">Premium</div>
                <div className="text-sm font-medium text-black truncate">{getUserDisplayName()}</div>
                <div className="text-xs text-gray-600">{getCurrentTimezone()}</div>
              </div>
            </div>
          </div>
        </div>

        <SidebarGroup className="px-2 py-4 flex-1">
          <SidebarGroupLabel className="text-slate-500 text-xs uppercase tracking-wide px-2 mb-2">
            Navigation
          </SidebarGroupLabel>
          
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {navigationItems.map((item, index) => (
                <div key={item.title}>
                  <SidebarMenuItem>
                    <SidebarMenuButton 
                      asChild 
                      className="w-full"
                      tooltip={item.title}
                      isActive={isActive(item.url)}
                    >
                      <NavLink 
                        to={item.url} 
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 ${getNavClasses(item.url)}`}
                      >
                        <item.icon className="w-5 h-5 flex-shrink-0" />
                        <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                          <span className="block text-sm font-medium">{item.title}</span>
                          <span className="block text-xs text-gray-600 truncate">{item.description}</span>
                        </div>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  {index < navigationItems.length - 1 && (
                    <div className="my-2 mx-3 border-b border-slate-300/30 group-data-[collapsible=icon]:hidden"></div>
                  )}
                </div>
              ))}
              
              <div className="my-2 mx-3 border-b border-slate-300/30 group-data-[collapsible=icon]:hidden"></div>
              
              <SidebarMenuItem>
                <SidebarMenuButton 
                  asChild 
                  className="w-full"
                  tooltip="Support"
                >
                  <button 
                    onClick={() => setIsSupportModalOpen(true)}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 text-black hover:bg-white/5 hover:text-slate-800 w-full text-left"
                  >
                    <MessageCircle className="w-5 h-5 flex-shrink-0" />
                    <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                      <span className="block text-sm font-medium">Support</span>
                      <span className="block text-xs text-gray-600 truncate">Open support ticket</span>
                    </div>
                  </button>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <div className="p-2 border-t border-white/10">
          <SidebarMenuItem>
            <SidebarMenuButton 
              asChild 
              className="w-full"
              tooltip="Log Out"
            >
              <button 
                onClick={handleLogout}
                className="flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 text-red-600 hover:bg-red-50 hover:text-red-700 w-full text-left"
              >
                <LogOut className="w-5 h-5 flex-shrink-0" />
                <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                  <span className="block text-sm font-medium">Log Out</span>
                  <span className="block text-xs text-red-500 truncate">Return to main site</span>
                </div>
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
