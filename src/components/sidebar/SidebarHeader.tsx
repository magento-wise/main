
import React from 'react';
import { SidebarHeader as SidebarHeaderPrimitive } from '@/components/ui/sidebar';
import { User } from '@supabase/supabase-js';

interface SidebarHeaderProps {
  user: User | null;
}

export function SidebarHeader({ user }: SidebarHeaderProps) {
  return (
    <SidebarHeaderPrimitive className="border-b border-sidebar-border">
      <div className="flex items-center gap-2 px-2 py-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg overflow-hidden">
          <img 
            src="/lovable-uploads/678849e4-7147-4cac-b273-e80ea2abe10a.png" 
            alt="AuthorityRank" 
            className="h-full w-full object-contain"
          />
        </div>
        <div className="group-data-[collapsible=icon]:group-hover/sidebar:block group-data-[collapsible=icon]:hidden transition-all duration-300">
          <p className="text-sm font-semibold text-sidebar-foreground">DEVELOPER-2708-5 - YouTube Key Detection Issue - Fix API Key Detection System</p>
          <p className="text-xs text-sidebar-foreground/70 truncate">
            {user?.email || 'Content Platform'}
          </p>
        </div>
      </div>
    </SidebarHeaderPrimitive>
  );
}
