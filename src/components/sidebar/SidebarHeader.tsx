
import React from 'react';
import { Zap } from 'lucide-react';
import { SidebarHeader as SidebarHeaderBase } from '@/components/ui/sidebar';
import { User } from '@supabase/supabase-js';

interface SidebarHeaderProps {
  user: User | null;
}

export function SidebarHeader({ user }: SidebarHeaderProps) {
  return (
    <SidebarHeaderBase>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
          <Zap className="w-6 h-6 text-white" />
        </div>
        <div className="group-data-[collapsible=icon]:hidden">
          <h1 className="text-lg font-bold text-gray-900">Content Hub</h1>
          <p className="text-sm text-gray-500">AI Content Platform</p>
        </div>
      </div>

      <div className="space-y-1 group-data-[collapsible=icon]:hidden">
        <div className="flex items-center gap-2">
          <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-medium rounded">
            Premium
          </span>
        </div>
        <p className="text-sm font-medium text-gray-900">{user?.email}</p>
        <p className="text-xs text-gray-500">Asia/Hebron</p>
      </div>
    </SidebarHeaderBase>
  );
}
