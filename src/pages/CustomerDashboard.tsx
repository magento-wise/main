
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import SecurityGuard from '@/components/security/SecurityGuard';
import ChannelManager from '@/components/ChannelManager';
import ContentStrategy from '@/components/ContentStrategy';
import PublishingSettings from '@/components/PublishingSettings';
import SupportButton from '@/components/SupportButton';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/AppSidebar';
import { Customer } from '@/types/customer';

const CustomerDashboard = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  const { data: customer, isLoading } = useQuery({
    queryKey: ['customer', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', user.id)
        .single();
      
      if (error) throw error;
      return data as unknown as Customer;
    },
    enabled: !!user
  });

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  if (loading || isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Customer not found</div>
      </div>
    );
  }

  return (
    <SecurityGuard requireCustomer={true}>
      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
          <AppSidebar />
          
          <div className="flex-1 flex flex-col">
            <header className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-md flex items-center justify-between px-6">
              <div className="flex items-center gap-4">
                <SidebarTrigger className="text-white hover:bg-white/10" />
                <div>
                  <h1 className="text-2xl font-bold text-white">Customer Portal</h1>
                  <p className="text-sm text-gray-300">Track your content performance and manage settings</p>
                </div>
              </div>
              <SupportButton />
            </header>

            <main className="flex-1 p-6">
              <div className="space-y-8">
                <ChannelManager customerId={customer.id} />
                <ContentStrategy customer={customer} onUpdate={() => {}} />
                <PublishingSettings customer={customer} onUpdate={() => {}} />
              </div>
            </main>
          </div>
        </div>
      </SidebarProvider>
    </SecurityGuard>
  );
};

export default CustomerDashboard;
