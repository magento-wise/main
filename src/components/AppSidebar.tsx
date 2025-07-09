
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Sidebar } from '@/components/ui/sidebar';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { SidebarHeader } from '@/components/sidebar/SidebarHeader';
import { SidebarNavigation } from '@/components/sidebar/SidebarNavigation';
import { SidebarFooter } from '@/components/sidebar/SidebarFooter';

const AppSidebar = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/auth');
  };

  return (
    <Sidebar className="bg-sidebar border-sidebar-border" collapsible="none">
      <SidebarHeader user={user} />
      <SidebarNavigation />
      <SidebarFooter user={user} onSignOut={handleSignOut} />
    </Sidebar>
  );
};

export default AppSidebar;
