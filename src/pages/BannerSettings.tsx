
import React from 'react';
import { useAuth } from '@/hooks/useAuth';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import BannerSettingsManager from '@/components/banner/BannerSettingsManager';
import VisualDesign from '@/components/strategy/VisualDesign';
import { useContentStrategy } from '@/hooks/strategy/useContentStrategy';
import { useCustomerData } from '@/hooks/strategy/useCustomerData';

const BannerSettings = () => {
  const { user, loading } = useAuth();
  const { data: customer, isLoading: customerLoading } = useCustomerData(user, loading);
  const { settings, handleVisualDesignChange } = useContentStrategy(customer || {} as any, () => {});

  if (loading || customerLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Please log in to access banner settings.</div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          <header className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-md flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-white hover:bg-white/10" />
              <div>
                <h1 className="text-2xl font-bold text-white">Banner & Visual Design Settings</h1>
                <p className="text-sm text-gray-300">Configure your visual design preferences and banner generation settings</p>
              </div>
            </div>
          </header>

          <main className="flex-1 p-6 space-y-6">
            <VisualDesign
              settings={settings.visualDesign}
              onSettingsChange={handleVisualDesignChange}
            />
            
            <BannerSettingsManager />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default BannerSettings;
