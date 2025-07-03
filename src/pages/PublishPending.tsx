import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import ArticleList from '@/components/articles/ArticleList';
import { supabase } from '@/integrations/supabase/client';

const PublishPending = () => {
  const { user, loading } = useAuth();
  const [customerId, setCustomerId] = useState<string>('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    const getCustomerId = async () => {
      if (user) {
        const { data, error } = await supabase
          .from('customers')
          .select('id')
          .eq('user_id', user.id)
          .single();
        
        if (data && !error) {
          setCustomerId(data.id);
        }
      }
    };
    
    getCustomerId();
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!user || !customerId) {
    return null;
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
                <h1 className="text-2xl font-bold text-white">Publish Pending</h1>
                <p className="text-sm text-gray-300">Articles ready for publishing</p>
              </div>
            </div>
          </header>

          <main className="flex-1 p-6">
            <ArticleList
              customerId={customerId}
              publishingMode="manual"
              refreshTrigger={refreshTrigger}
              searchValue=""
              statusFilter="pending"
              channelFilter="all"
              dateRangeFilter="all"
              onTotalCountChange={() => {}}
              onFilteredCountChange={() => {}}
            />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default PublishPending;