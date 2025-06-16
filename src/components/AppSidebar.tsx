import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  LayoutDashboard, 
  Settings, 
  Users, 
  BarChart3, 
  Shield, 
  LogOut,
  Crown,
  Code
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Customer } from '@/types/customer';

interface MenuItem {
  title: string;
  url: string;
  icon: any;
  description: string;
}

const AppSidebar = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const navigate = useNavigate();
  const { collapsed } = useSidebar();

  useEffect(() => {
    const getCustomer = async () => {
      if (!user) return;

      const { data: customerData, error } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) {
        console.error('Error fetching customer:', error);
      } else {
        setCustomer(customerData);
      }
    };

    getCustomer();
  }, [user]);

  const menuItems = [
    {
      title: "Dashboard",
      url: "/customer-dashboard",
      icon: LayoutDashboard,
      description: "Main dashboard overview"
    },
    {
      title: "Integrations",
      url: "/integrations",
      icon: Settings,
      description: "Manage your integrations"
    },
    {
      title: "Dev Tools",
      url: "/dev-tools",
      icon: Code,
      description: "Development and testing tools"
    },
  ];

  const adminItems = [
    {
      title: "Users",
      url: "/admin-dashboard",
      icon: Users,
      description: "Manage user accounts"
    },
    {
      title: "Analytics",
      url: "/admin-dashboard/analytics",
      icon: BarChart3,
      description: "View system analytics"
    },
    {
      title: "Security",
      url: "/admin-dashboard/security",
      icon: Shield,
      description: "Manage security settings"
    },
  ];

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/auth');
  };

  return (
    <Sidebar className="bg-slate-900 border-white/10">
      <SidebarHeader className="h-20 border-b border-white/10">
        <Card className="bg-transparent shadow-none">
          <CardContent className="p-3 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Avatar>
                <AvatarImage src={user?.user_metadata?.avatar_url} />
                <AvatarFallback>{user?.email?.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              {!collapsed && (
                <div>
                  <h3 className="text-md font-semibold text-white">{user?.user_metadata?.full_name || user?.email}</h3>
                  <p className="text-sm text-gray-400">{customer?.company || 'No Company'}</p>
                </div>
              )}
            </div>
            {!collapsed && (
              <Badge variant="secondary">
                {user?.email}
              </Badge>
            )}
          </CardContent>
        </Card>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Main Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem
                  key={item.title}
                  active={location.pathname === item.url}
                  href={item.url}
                >
                  <item.icon className="mr-2 h-4 w-4" />
                  <span>{item.title}</span>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {user?.app_metadata?.roles?.includes('admin') && (
          <SidebarGroup>
            <SidebarGroupLabel>Admin Tools</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {adminItems.map((item) => (
                  <SidebarMenuItem
                    key={item.title}
                    active={location.pathname.startsWith(item.url)}
                    href={item.url}
                  >
                    <item.icon className="mr-2 h-4 w-4" />
                    <span>{item.title}</span>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="h-20 border-t border-white/10">
        <Card className="bg-transparent shadow-none">
          <CardContent className="p-3 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Crown className="mr-2 h-4 w-4 text-yellow-400" />
              {!collapsed && (
                <div>
                  <h3 className="text-md font-semibold text-white">Authority Rank</h3>
                  <p className="text-sm text-gray-400">Version 1.0</p>
                </div>
              )}
            </div>
            <Button variant="secondary" size="sm" onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </CardContent>
        </Card>
      </SidebarFooter>
    </Sidebar>
  );
};

export default AppSidebar;
