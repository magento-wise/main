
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
import { navigationItems, ownerOnlyItems, developerItems, promptsCenterItems, apiIntegrationsItems } from './NavigationItems';
import { useAuth } from '@/hooks/useAuth';
import { useCustomerData } from '@/hooks/strategy/useCustomerData';
import { usePendingPreviews } from '@/hooks/usePendingPreviews';
import NotificationBadge from '@/components/notifications/NotificationBadge';

export function SidebarNavigation() {
  const location = useLocation();
  const { user } = useAuth();
  const { data: customer } = useCustomerData(user, false);
  const { pendingCount } = usePendingPreviews(customer?.id);
  
  // Check if current user is the owner
  const isOwner = user?.email === 'yacov@ygl.co.il';

  const getNotificationCount = (itemUrl: string) => {
    // Show notification badge for article-related pages
    if (itemUrl === '/articles' || itemUrl === '/articles/new') {
      return pendingCount;
    }
    return 0;
  };

  return (
    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupLabel className="group-data-[collapsible=icon]:group-hover/sidebar:block group-data-[collapsible=icon]:hidden transition-all duration-300">
          NAVIGATION
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            {navigationItems.map((item) => {
              const notificationCount = getNotificationCount(item.url);
              
              return (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={location.pathname === item.url}
                    tooltip={item.title}
                  >
                    <Link to={item.url}>
                      <item.icon className="w-5 h-5 shrink-0" />
                      <span className="group-data-[collapsible=icon]:group-hover/sidebar:inline group-data-[collapsible=icon]:hidden transition-all duration-300 flex items-center justify-between w-full">
                        <span>{item.title}</span>
                        {notificationCount > 0 && (
                          <NotificationBadge 
                            count={notificationCount} 
                            className="ml-auto"
                          />
                        )}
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
        <SidebarGroupLabel className="group-data-[collapsible=icon]:group-hover/sidebar:block group-data-[collapsible=icon]:hidden transition-all duration-300">
          API INTEGRATIONS
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            {apiIntegrationsItems.map((item) => (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton 
                  asChild 
                  isActive={location.pathname === item.url}
                  tooltip={item.title}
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
                {developerItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton 
                      asChild 
                      isActive={location.pathname === item.url}
                      tooltip={item.title}
                    >
                      <Link to={item.url}>
                        <item.icon className="w-5 h-5 shrink-0" />
                        <span className="group-data-[collapsible=icon]:group-hover/sidebar:inline group-data-[collapsible=icon]:hidden transition-all duration-300 flex items-center gap-2">
                          {item.title}
                          {item.badge && (
                            <Badge variant="secondary" className="text-xs bg-purple-100 text-purple-700">
                              {item.badge}
                            </Badge>
                          )}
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
