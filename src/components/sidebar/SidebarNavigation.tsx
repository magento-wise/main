import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import { Badge } from '@/components/ui/badge';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { navigationItems, ownerOnlyItems, developerItems, promptsCenterItems, apiIntegrationsItems, backupItems, openYouTubeItems } from './NavigationItems';
import { useAuth } from '@/hooks/useAuth';
import { useOwnerAccess } from '@/hooks/useOwnerAccess';
import { VERSION_CONFIG } from '@/config/version';

export function SidebarNavigation() {
  const location = useLocation();
  const { user } = useAuth();
  const [isOpenYouTubeExpanded, setIsOpenYouTubeExpanded] = useState(false);
  const [isPromptsCenterExpanded, setIsPromptsCenterExpanded] = useState(false);
  
  // Debug logging for sidebar states
  console.log('🔍 Sidebar States - YouTube:', isOpenYouTubeExpanded, 'Prompts:', isPromptsCenterExpanded);

  // Check if current user is the owner
  const { isOwner, refreshOwnerAccess } = useOwnerAccess();
  
  // Ensure sections are collapsed by default
  useEffect(() => {
    console.log('🔍 useEffect triggered - User email:', user?.email);
    // Keep YouTube expanded for admin user
    if (user?.email === 'yacov@ygl.co.il') {
      console.log('🔍 Setting YouTube expanded to TRUE for admin user');
      setIsOpenYouTubeExpanded(true);
    } else {
      console.log('🔍 Setting YouTube expanded to FALSE for non-admin user');
      setIsOpenYouTubeExpanded(false);
    }
    setIsPromptsCenterExpanded(false);
  }, [user?.email]);

  // Debug logging for user access
  const isDeveloper = user?.email === 'yacov@ygl.co.il';
  console.log('🔍 SidebarNavigation: User:', user?.email, 'isOwner:', isOwner, 'isDeveloper:', isDeveloper);
  console.log('🔍 SidebarNavigation: Current location:', location.pathname);
  console.log('🔍 SidebarNavigation: Owner items count:', ownerOnlyItems.length);
  
  // Add a visible indicator for debugging
  if (user?.email && user.email !== 'yacov@ygl.co.il') {
    console.log('🚫 DEVELOPER TOOLS: Hidden for user:', user.email);
  } else if (isDeveloper) {
    console.log('✅ DEVELOPER TOOLS: Visible for user:', user?.email);
  }

  return (
    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupLabel className="group-data-[collapsible=icon]:group-hover/sidebar:block group-data-[collapsible=icon]:hidden transition-all duration-300 text-black">
          NAVIGATION
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            {navigationItems.map((item) => (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  asChild
                  isActive={location.pathname === item.url}
                  tooltip={item.title}
                  className=""
                >
                  <Link to={item.url}>
                    <item.icon className="w-5 h-5 shrink-0 text-black" />
                    <span className="group-data-[collapsible=icon]:group-hover/sidebar:inline group-data-[collapsible=icon]:hidden transition-all duration-300 text-black">
                      {item.title}
                    </span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>

      {/* DEVELOPER TOOLS - Only visible to yacov@ygl.co.il */}
      {isDeveloper && (
        <>
          <SidebarGroup>
            <SidebarGroupLabel className="group-data-[collapsible=icon]:group-hover/sidebar:block group-data-[collapsible=icon]:hidden transition-all duration-300 text-black">
              DEVELOPER TOOLS
            </SidebarGroupLabel>
            <div className="group-data-[collapsible=icon]:group-hover/sidebar:block group-data-[collapsible=icon]:hidden transition-all duration-300">
              <button 
                onClick={refreshOwnerAccess}
                className="text-xs text-blue-400 px-2 py-1 font-medium hover:text-blue-300 cursor-pointer"
                title="Refresh owner access"
              >
                🔄 Refresh Access
              </button>
            </div>
            <div className="group-data-[collapsible=icon]:group-hover/sidebar:block group-data-[collapsible=icon]:hidden transition-all duration-300">
                    <p className="text-xs text-green-400 px-2 py-1 font-medium">
        {new Date().toLocaleDateString()} {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} - AR Dashboard: Purple Design Implementation - Cursor
      </p>
            </div>
            <SidebarGroupContent>
              <SidebarMenu>

                {developerItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={location.pathname === item.url}
                      tooltip={item.title}
                      className=""
                    >
                      <Link to={item.url}>
                        <item.icon className="w-5 h-5 shrink-0 text-black" />
                        <span className="group-data-[collapsible=icon]:group-hover/sidebar:inline group-data-[collapsible=icon]:hidden transition-all duration-300 text-black">
                          {item.title}
                        </span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupLabel 
              className="group-data-[collapsible=icon]:group-hover/sidebar:block group-data-[collapsible=icon]:hidden transition-all duration-300 text-black cursor-pointer"
              onClick={() => setIsOpenYouTubeExpanded(!isOpenYouTubeExpanded)}
            >
              <div className="flex items-center justify-between">
                <span>YOUTUBE {isOpenYouTubeExpanded ? '📂' : '📁'}</span>
                <span className="group-data-[collapsible=icon]:group-hover/sidebar:inline group-data-[collapsible=icon]:hidden transition-all duration-300 text-black">
                  {isOpenYouTubeExpanded ? (
                    <ChevronDown className="w-4 h-4 text-black" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-black" />
                  )}
                </span>
              </div>
            </SidebarGroupLabel>
            {isOpenYouTubeExpanded && (
              <SidebarGroupContent>
                <SidebarMenu>
                  {openYouTubeItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        isActive={location.pathname === item.url}
                        tooltip={item.title}
                        className=""
                      >
                        <Link to={item.url}>
                          <item.icon className="w-5 h-5 shrink-0 text-black" />
                          <span className="group-data-[collapsible=icon]:group-hover/sidebar:inline group-data-[collapsible=icon]:hidden transition-all duration-300 text-black">
                            {item.title}
                          </span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            )}
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupLabel 
              className="group-data-[collapsible=icon]:group-hover/sidebar:block group-data-[collapsible=icon]:hidden transition-all duration-300 text-black cursor-pointer"
              onClick={() => setIsPromptsCenterExpanded(!isPromptsCenterExpanded)}
            >
              <div className="flex items-center justify-between">
                <span>PROMPTS CENTER</span>
                <span className="group-data-[collapsible=icon]:group-hover/sidebar:inline group-data-[collapsible=icon]:hidden transition-all duration-300 text-black">
                  {isPromptsCenterExpanded ? (
                    <ChevronDown className="w-4 h-4 text-black" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-black" />
                  )}
                </span>
              </div>
            </SidebarGroupLabel>
            {isPromptsCenterExpanded && (
              <SidebarGroupContent>
                <SidebarMenu>
                  {promptsCenterItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        isActive={location.pathname === item.url}
                        tooltip={item.title}
                        className=""
                      >
                        <Link to={item.url}>
                          <item.icon className="w-5 h-5 shrink-0 text-black" />
                          <span className="group-data-[collapsible=icon]:group-hover/sidebar:inline group-data-[collapsible=icon]:hidden transition-all duration-300 text-black">
                            {item.title}
                          </span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            )}
          </SidebarGroup>

          {/* ADMIN - Only visible to yacov@ygl.co.il */}
          <SidebarGroup>
            <SidebarGroupLabel className="group-data-[collapsible=icon]:group-hover/sidebar:block group-data-[collapsible=icon]:hidden transition-all duration-300 text-black">
              ADMIN
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {ownerOnlyItems.map((item) => {
                  console.log('🔍 Rendering owner item:', item.title, item.url);
                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        isActive={location.pathname === item.url}
                        tooltip={item.title}
                        className=""
                      >
                        <Link to={item.url}>
                          <item.icon className="w-5 h-5 shrink-0 text-black" />
                          <span className="group-data-[collapsible=icon]:group-hover/sidebar:inline group-data-[collapsible=icon]:hidden transition-all duration-300 text-black">
                            {item.title}
                          </span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          
          <SidebarGroup>
            <SidebarGroupLabel className="group-data-[collapsible=icon]:group-hover/sidebar:block group-data-[collapsible=icon]:hidden transition-all duration-300 text-black">
              BACKUP
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {backupItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={location.pathname === item.url}
                      tooltip={item.title}
                      className=""
                    >
                      <Link to={item.url}>
                        <item.icon className="w-5 h-5 shrink-0 text-black" />
                        <span className="group-data-[collapsible=icon]:group-hover/sidebar:inline group-data-[collapsible=icon]:hidden transition-all duration-300 text-black">
                          {item.title}
                        </span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </>
      )}
    </SidebarContent>
  );
}
