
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
import { supabase } from '@/integrations/supabase/client';

interface MenuItem {
  title: string;
  url: string;
  icon: any;
  description: string;
}

const AppSidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    };
    getUser();
  }, []);

  const menuItems = [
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
              <div>
                <h3 className="text-md font-semibold text-white">{user?.user_metadata?.full_name || user?.email}</h3>
                <p className="text-sm text-gray-400">Developer</p>
              </div>
            </div>
            <Badge variant="secondary">
              {user?.email}
            </Badge>
          </CardContent>
        </Card>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Main Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={location.pathname === item.url}
                  >
                    <a href={item.url}>
                      <item.icon className="mr-2 h-4 w-4" />
                      <span>{item.title}</span>
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="h-20 border-t border-white/10">
        <Card className="bg-transparent shadow-none">
          <CardContent className="p-3 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Crown className="mr-2 h-4 w-4 text-yellow-400" />
              <div>
                <h3 className="text-md font-semibold text-white">Authority Rank</h3>
                <p className="text-sm text-gray-400">Version 1.0</p>
              </div>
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
