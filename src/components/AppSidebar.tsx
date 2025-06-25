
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
  Home,
  FileText,
  BarChart3,
  Target,
  Youtube,
  Monitor,
  CreditCard,
  Settings,
  Link,
  HelpCircle,
  Archive,
  Database,
  GitBranch,
  Share2,
  Code,
  LogOut,
  Crown,
  MessageSquare,
  Palette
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

  // Check if current user is the owner
  const isOwner = user?.email === 'yacov@ygl.co.il' || user?.email === 'record.ygl@gmail.com';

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
      title: 'Banner Settings',
      url: '/banner-settings',
      icon: Palette,
      description: 'Configure AI banner generation settings'
    },
    {
      title: 'Channel Manager',
      url: '/channels',
      icon: Youtube,
      description: 'Manage publishing channels'
    },
    {
      title: 'Billing',
      url: '/billing',
      icon: CreditCard,
      description: 'Manage subscription and billing'
    },
    {
      title: 'Settings',
      url: '/settings',
      icon: Settings,
      description: 'Account and app settings'
    },
    {
      title: 'Integrations',
      url: '/integrations',
      icon: Link,
      description: 'Third-party integrations'
    },
    {
      title: 'Support',
      url: '/support',
      icon: HelpCircle,
      description: 'Open support ticket'
    },
  ];

  const ownerOnlyItems = [
    {
      title: 'System Monitor',
      url: '/system-monitor',
      icon: Monitor,
      description: 'Monitor YouTube processing and article generation'
    },
    {
      title: 'System Backup',
      url: '/backup',
      icon: Archive,
      description: 'System backup and restore'
    },
    {
      title: 'Strategy Backup',
      url: '/strategy-backup',
      icon: Database,
      description: 'Content strategy backup version'
    },
  ];

  const developerItems = [
    {
      title: 'Pipeline Dashboard',
      url: '/pipeline-dashboard',
      icon: GitBranch,
      description: 'Content generation pipeline management'
    },
    {
      title: 'Social Media Hub',
      url: '/social-media',
      icon: Share2,
      description: 'Distribute content across social platforms'
    },
    {
      title: 'Developer Tools',
      url: '/dev-tools',
      icon: Code,
      description: 'Advanced development utilities'
    },
    {
      title: 'Admin',
      url: '/admin',
      icon: Settings,
      description: 'Admin dashboard'
    },
  ];

  const promptsCenterItems = [
    {
      title: 'Prompt Center',
      url: '/prompt-center',
      icon: MessageSquare,
      description: 'User-specific article writing prompts'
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
                <p className="text-sm text-gray-400">{isOwner ? 'Owner' : 'User'}</p>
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
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigationItems.map((item) => (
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

        {isOwner && (
          <>
            <SidebarGroup>
              <SidebarGroupLabel>Developer</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {developerItems.map((item) => (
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

            <SidebarGroup>
              <SidebarGroupLabel>Prompts Center</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {promptsCenterItems.map((item) => (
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

            <SidebarGroup>
              <SidebarGroupLabel>Admin</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {ownerOnlyItems.map((item) => (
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
          </>
        )}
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
