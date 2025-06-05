
import React from 'react';
import { User, LogOut } from 'lucide-react';
import {
  SidebarFooter as SidebarFooterBase,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import { User as UserType } from '@supabase/supabase-js';

interface SidebarFooterProps {
  user: UserType | null;
  onSignOut: () => Promise<void>;
}

export function SidebarFooter({ user, onSignOut }: SidebarFooterProps) {
  return (
    <SidebarFooterBase>
      <SidebarMenu>
        <SidebarMenuItem>
          <div className="flex items-center gap-3 p-2 group-data-[collapsible=icon]:justify-center">
            <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
              <User className="w-4 h-4 text-gray-600" />
            </div>
            <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
              <p className="text-sm font-medium text-gray-900 truncate">{user?.email}</p>
              <p className="text-xs text-gray-500">Account Settings</p>
            </div>
          </div>
        </SidebarMenuItem>
        <SidebarMenuItem>
          <SidebarMenuButton asChild>
            <button
              onClick={onSignOut}
              className="w-full justify-start text-red-600 hover:bg-red-50"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarFooterBase>
  );
}
