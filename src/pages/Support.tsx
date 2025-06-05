
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/AppSidebar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MessageCircle, History } from 'lucide-react';
import { SupportTicketForm } from '@/components/support/SupportTicketForm';
import { TicketHistory } from '@/components/support/TicketHistory';

const Support = () => {
  const [activeTab, setActiveTab] = useState('new-ticket');

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          <header className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-md flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-white hover:bg-white/10" />
              <div>
                <h1 className="text-2xl font-bold text-white">Support</h1>
                <p className="text-sm text-gray-300">Get help and manage your support tickets</p>
              </div>
            </div>
          </header>

          <main className="flex-1 p-6">
            <div className="max-w-6xl mx-auto">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6 bg-white/10">
                  <TabsTrigger 
                    value="new-ticket" 
                    className="text-white data-[state=active]:bg-purple-600 flex items-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Open New Ticket
                  </TabsTrigger>
                  <TabsTrigger 
                    value="ticket-history" 
                    className="text-white data-[state=active]:bg-purple-600 flex items-center gap-2"
                  >
                    <History className="w-4 h-4" />
                    Ticket History
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="new-ticket">
                  <Card className="bg-white/5 backdrop-blur-md border-white/10">
                    <CardHeader>
                      <CardTitle className="text-white flex items-center gap-2">
                        <MessageCircle className="w-5 h-5" />
                        Open a New Support Ticket
                      </CardTitle>
                      <CardDescription className="text-gray-300">
                        Describe your issue and we'll get back to you as soon as possible
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <SupportTicketForm onSuccess={() => setActiveTab('ticket-history')} />
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="ticket-history">
                  <Card className="bg-white/5 backdrop-blur-md border-white/10">
                    <CardHeader>
                      <CardTitle className="text-white flex items-center gap-2">
                        <History className="w-5 h-5" />
                        Your Support Tickets
                      </CardTitle>
                      <CardDescription className="text-gray-300">
                        View the status and history of all your support tickets
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <TicketHistory />
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default Support;
