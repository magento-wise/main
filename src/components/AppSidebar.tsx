
import React from 'react';
import { Sidebar } from '@/components/ui/sidebar';
import { useAuth } from '@/hooks/useAuth';
import { SidebarHeader } from './sidebar/SidebarHeader';
import { SidebarNavigation } from './sidebar/SidebarNavigation';
import { SidebarFooter } from './sidebar/SidebarFooter';

export function AppSidebar() {
  const { user, signOut } = useAuth();

  return (
    <Sidebar 
      collapsible="icon"
      className="group-hover:w-64 transition-all duration-300 ease-in-out hover:w-64"
    >
      <SidebarHeader user={user} />
      <SidebarNavigation />
      <SidebarFooter user={user} onSignOut={signOut} />
    </Sidebar>
  );
}
