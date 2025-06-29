
import React from 'react';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import WordPressPublisher from '@/components/wp-publisher/WordPressPublisher';

const WPPublisher = () => {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          <header className="h-16 border-b border-gray-200 bg-white flex items-center px-6">
            <SidebarTrigger className="text-gray-600 hover:bg-gray-100" />
          </header>

          <main className="flex-1">
            <WordPressPublisher />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default WPPublisher;
