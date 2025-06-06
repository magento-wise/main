
import React from 'react';
import { SidebarHeader as SidebarHeaderPrimitive } from '@/components/ui/sidebar';
import { Building2 } from 'lucide-react';
import { User } from '@supabase/supabase-js';

interface SidebarHeaderProps {
  user: User | null;
}

export function SidebarHeader({ user }: SidebarHeaderProps) {
  return (
    <SidebarHeaderPrimitive className="border-b border-sidebar-border">
      <div className="flex items-center gap-2 px-2 py-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
          <Building2 className="h-4 w-4" />
        </div>
        <div className="group-data-[collapsible=icon]:group-hover/sidebar:block group-data-[collapsible=icon]:hidden transition-all duration-300">
          <p className="text-sm font-semibold text-sidebar-foreground">AuthorityRank</p>
          <p className="text-xs text-sidebar-foreground/70 truncate">
            {user?.email || 'Content Platform'}
          </p>
        </div>
      </div>
    </SidebarHeaderPrimitive>
  );
}
