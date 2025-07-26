import React from 'react';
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
import { navigationItems, ownerOnlyItems, developerItems, promptsCenterItems, apiIntegrationsItems, backupItems } from './NavigationItems';
import { useAuth } from '@/hooks/useAuth';
import { useOwnerAccess } from '@/hooks/useOwnerAccess';

export function SidebarNavigation() {
  const location = useLocation();
  const { user } = useAuth();
  
  // Check if current user is the owner
  const { isOwner } = useOwnerAccess();
  
  console.log('🔍 SidebarNavigation: User:', user?.email, 'isOwner:', isOwner);

  return (
    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupLabel className="group-data-[collapsible=icon]:group-hover/sidebar:block group-data-[collapsible=icon]:hidden transition-all duration-300">
          NAVIGATION - DEV TEST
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
                    <item.icon className="w-5 h-5 shrink-0" />
                    <span className="group-data-[collapsible=icon]:group-hover/sidebar:inline group-data-[collapsible=icon]:hidden transition-all duration-300">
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
        <SidebarGroupContent>
          <SidebarMenu>
            {apiIntegrationsItems.map((item) => (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton 
                  asChild 
                  isActive={location.pathname === item.url}
                  tooltip={item.title}
                   className=""
                >
                  <Link to={item.url}>
                    <item.icon className="w-5 h-5 shrink-0" />
                    <span className="group-data-[collapsible=icon]:group-hover/sidebar:inline group-data-[collapsible=icon]:hidden transition-all duration-300">
                      {item.title}
                    </span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>

      {isOwner && (
        <>
          <SidebarGroup>
            <SidebarGroupLabel className="group-data-[collapsible=icon]:group-hover/sidebar:block group-data-[collapsible=icon]:hidden transition-all duration-300">
              DEVELOPER
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {/* Yacov Test Link */}
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={location.pathname === '/'}
                    tooltip="yacov - Home Test"
                  >
                    <Link to="/">
                      <span className="text-xl font-bold text-red-500 bg-yellow-200 px-2 py-1 rounded group-data-[collapsible=icon]:group-hover/sidebar:inline group-data-[collapsible=icon]:hidden transition-all duration-300">
                        🔥 YACOV DEV TEST 🔥
                      </span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                {developerItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton 
                      asChild 
                      isActive={location.pathname === item.url}
                      tooltip={item.title}
                       className=""
                    >
                      <Link to={item.url}>
                        <item.icon className="w-5 h-5 shrink-0" />
                         <span className="group-data-[collapsible=icon]:group-hover/sidebar:inline group-data-[collapsible=icon]:hidden transition-all duration-300">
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
            <SidebarGroupLabel className="group-data-[collapsible=icon]:group-hover/sidebar:block group-data-[collapsible=icon]:hidden transition-all duration-300">
              PROMPTS CENTER
            </SidebarGroupLabel>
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
                        <item.icon className="w-5 h-5 shrink-0" />
                        <span className="group-data-[collapsible=icon]:group-hover/sidebar:inline group-data-[collapsible=icon]:hidden transition-all duration-300">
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
            <SidebarGroupLabel className="group-data-[collapsible=icon]:group-hover/sidebar:block group-data-[collapsible=icon]:hidden transition-all duration-300">
              ADMIN
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {ownerOnlyItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton 
                      asChild 
                      isActive={location.pathname === item.url}
                      tooltip={item.title}
                       className=""
                    >
                      <Link to={item.url}>
                        <item.icon className="w-5 h-5 shrink-0" />
                        <span className="group-data-[collapsible=icon]:group-hover/sidebar:inline group-data-[collapsible=icon]:hidden transition-all duration-300">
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
            <SidebarGroupLabel className="group-data-[collapsible=icon]:group-hover/sidebar:block group-data-[collapsible=icon]:hidden transition-all duration-300">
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
                        <item.icon className="w-5 h-5 shrink-0" />
                        <span className="group-data-[collapsible=icon]:group-hover/sidebar:inline group-data-[collapsible=icon]:hidden transition-all duration-300">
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
