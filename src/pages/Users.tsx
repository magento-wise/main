import React from 'react';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import UserManagement from '@/components/admin/UserManagement';

const Users = () => {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        <main className="flex-1">
          <header className="h-16 border-b border-white/10 bg-black/20 backdrop-blur-md flex items-center px-6">
            <SidebarTrigger />
            <h1 className="text-xl font-semibold text-white ml-4">User Management</h1>
          </header>
          
          <div className="p-6">
            <UserManagement />
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
};

export default Users;