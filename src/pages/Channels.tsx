
import React, { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useCustomerData } from '@/hooks/strategy/useCustomerData';
import AppSidebar from '@/components/AppSidebar';
import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ChannelManager from '@/components/ChannelManager';
import ChannelVerification from '@/components/channel/ChannelVerification';

const Channels = () => {
  const { user, loading } = useAuth();
  const { data: customer, isLoading } = useCustomerData(user, loading);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleUpdate = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  if (loading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="text-center">
          <p className="text-white text-lg">Setting up your account...</p>
          <p className="text-gray-300 mt-2">Please complete your profile setup first.</p>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <SidebarInset className="bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
          {/* Header with Sidebar Trigger */}
          <header className="flex h-16 shrink-0 items-center gap-2 border-b border-white/10 px-4">
            <SidebarTrigger className="text-white hover:bg-white/10" />
            <div className="flex-1">
              <h1 className="text-xl font-semibold text-white">Channel Manager</h1>
            </div>
          </header>
          
          {/* Main Content */}
          <main className="flex-1 p-6 overflow-auto">
            <div className="max-w-7xl mx-auto">
              <div className="mb-8">
                <h1 className="text-3xl font-bold text-white mb-2">Channel Manager</h1>
                <p className="text-gray-300">Manage your YouTube channels and publishing settings</p>
              </div>
              
              <Tabs defaultValue="manage" className="space-y-6">
                <TabsList className="bg-white/10 border-white/20">
                  <TabsTrigger value="manage" className="data-[state=active]:bg-white/20 text-white">
                    Manage Channels
                  </TabsTrigger>
                  <TabsTrigger value="verify" className="data-[state=active]:bg-white/20 text-white">
                    Verify Channel
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="manage">
                  <ChannelManager customerId={customer.id} onStatsUpdate={handleUpdate} />
                </TabsContent>
                
                <TabsContent value="verify">
                  <ChannelVerification />
                </TabsContent>
              </Tabs>
            </div>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

export default Channels;
