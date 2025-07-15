
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sidebar, useSidebar } from '@/components/ui/sidebar';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { SidebarHeader } from '@/components/sidebar/SidebarHeader';
import { SidebarNavigation } from '@/components/sidebar/SidebarNavigation';
import { SidebarFooter } from '@/components/sidebar/SidebarFooter';

const AppSidebar = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { setOpen, isMobile } = useSidebar();
  const [isHovered, setIsHovered] = useState(false);
  const [collapseTimer, setCollapseTimer] = useState<NodeJS.Timeout | null>(null);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/auth');
  };

  // Handle hover expansion for desktop only
  const handleMouseEnter = () => {
    if (isMobile) return;
    
    // Clear any pending collapse timer
    if (collapseTimer) {
      clearTimeout(collapseTimer);
      setCollapseTimer(null);
    }
    
    setIsHovered(true);
    setOpen(true);
  };

  const handleMouseLeave = () => {
    if (isMobile) return;
    
    setIsHovered(false);
    
    // Set delayed collapse
    const timer = setTimeout(() => {
      setOpen(false);
    }, 300);
    
    setCollapseTimer(timer);
  };

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (collapseTimer) {
        clearTimeout(collapseTimer);
      }
    };
  }, [collapseTimer]);

  return (
    <Sidebar 
      className="bg-sidebar border-sidebar-border transition-all duration-300 ease-out"
      collapsible="icon"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <SidebarHeader user={user} />
      <SidebarNavigation />
      <SidebarFooter user={user} onSignOut={handleSignOut} hideToggle={!isMobile} />
    </Sidebar>
  );
};

export default AppSidebar;
