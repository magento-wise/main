
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import SecurityGuard from '@/components/security/SecurityGuard';
import ChannelManager from '@/components/ChannelManager';
import ContentStrategy from '@/components/ContentStrategy';
import PublishingSettings from '@/components/PublishingSettings';
import ArticleManager from '@/components/ArticleManager';
import SupportButton from '@/components/SupportButton';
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
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="container mx-auto px-6 py-8">
          <div className="mb-8 flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">Customer Portal</h1>
              <p className="text-gray-300">Track your content performance and manage settings</p>
            </div>
            <SupportButton />
          </div>

          <div className="space-y-8">
            <ChannelManager customerId={customer.id} />
            <ContentStrategy customer={customer} onUpdate={() => {}} />
            <PublishingSettings customer={customer} onUpdate={() => {}} />
            <ArticleManager customerId={customer.id} publishingMode={customer.publishing_mode} />
          </div>
        </div>
      </div>
    </SecurityGuard>
  );
};

export default CustomerDashboard;
