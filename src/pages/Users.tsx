import React, { useState } from 'react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import UserManagement from '@/components/admin/UserManagement';
import UserInvestigationTable from '@/components/admin/UserInvestigationTable';
import { Users as UsersIcon, Search, BarChart3 } from 'lucide-react';

const Users = () => {
  const [activeTab, setActiveTab] = useState<'management' | 'investigation'>('investigation');

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <header className="h-16 border-b border-white/10 bg-black/20 backdrop-blur-md flex items-center px-6">
        <SidebarTrigger />
        <h1 className="text-xl font-semibold text-white ml-4">User Admin</h1>
        
        <div className="ml-auto flex items-center gap-2">
          <Button
            variant={activeTab === 'investigation' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('investigation')}
            className="flex items-center gap-2"
          >
            <BarChart3 className="h-4 w-4" />
            Investigation
            <Badge variant="secondary" className="ml-1 bg-blue-500/20 text-blue-300">
              NEW
            </Badge>
          </Button>
          <Button
            variant={activeTab === 'management' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('management')}
            className="flex items-center gap-2"
          >
            <UsersIcon className="h-4 w-4" />
            Management
          </Button>
        </div>
      </header>
      
      <div className="p-6">
        {activeTab === 'investigation' ? (
          <UserInvestigationTable />
        ) : (
          <UserManagement />
        )}
      </div>
    </div>
  );
};

export default Users;