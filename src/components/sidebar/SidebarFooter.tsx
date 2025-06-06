
import React from 'react';
import { 
  SidebarFooter as SidebarFooterPrimitive,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import { LogOut, User as UserIcon } from 'lucide-react';
import { User } from '@supabase/supabase-js';

interface SidebarFooterProps {
  user: User | null;
  onSignOut: () => void;
}

export function SidebarFooter({ user, onSignOut }: SidebarFooterProps) {
  return (
    <SidebarFooterPrimitive className="border-t border-sidebar-border">
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            tooltip={user?.email || 'User'}
          >
            <UserIcon className="h-4 w-4 shrink-0" />
            <span className="group-data-[collapsible=icon]:group-hover/sidebar:inline group-data-[collapsible=icon]:hidden transition-all duration-300 truncate">
              {user?.email || 'User'}
            </span>
          </SidebarMenuButton>
        </SidebarMenuItem>
        <SidebarMenuItem>
          <SidebarMenuButton
            onClick={onSignOut}
            className="text-red-600 hover:text-red-700 hover:bg-red-50"
            tooltip="Sign Out"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span className="group-data-[collapsible=icon]:group-hover/sidebar:inline group-data-[collapsible=icon]:hidden transition-all duration-300">
              Sign Out
            </span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarFooterPrimitive>
  );
}
