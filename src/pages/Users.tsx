import React from 'react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import UserManagement from '@/components/admin/UserManagement';

const Users = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <header className="h-16 border-b border-white/10 bg-black/20 backdrop-blur-md flex items-center px-6">
        <SidebarTrigger />
        <h1 className="text-xl font-semibold text-white ml-4">User Management</h1>
      </header>
      
      <div className="p-6">
        <UserManagement />
      </div>
    </div>
  );
};

export default Users;