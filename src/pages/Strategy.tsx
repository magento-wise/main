
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AppSidebar } from '@/components/AppSidebar';
import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import ContentStrategyWizard from '@/components/strategy/wizard/ContentStrategyWizard';
import { supabase } from '@/integrations/supabase/client';
import { Customer } from '@/types/customer';
import { useAuth } from '@/hooks/useAuth';

const Strategy = () => {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const { user, loading: authLoading } = useAuth();

  const { data: customer, isLoading, error } = useQuery({
    queryKey: ['customer', refreshTrigger, user?.id],
    queryFn: async () => {
      if (!user) throw new Error('No user found');

      console.log('Fetching customer for user:', user.id);

      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) {
        console.error('Error fetching customer:', error);
        throw error;
      }
      
      // If no customer exists, create one
      if (!data) {
        console.log('No customer found, creating new customer');
        const { data: newCustomer, error: createError } = await supabase
          .from('customers')
          .insert({
            user_id: user.id,
            email: user.email || '',
            full_name: user.user_metadata?.full_name || user.email || 'User',
            strategy_settings: {}
          })
          .select()
          .single();

        if (createError) {
          console.error('Error creating customer:', createError);
          throw createError;
        }
        
        console.log('Created new customer:', newCustomer);
        return {
          ...newCustomer,
          strategy_settings: newCustomer.strategy_settings as Customer['strategy_settings']
        } as Customer;
      }
      
      // Transform the database result to match the Customer interface
      return {
        ...data,
        strategy_settings: data.strategy_settings as Customer['strategy_settings']
      } as Customer;
    },
    enabled: !!user && !authLoading,
  });

  const handleUpdate = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  // Show loading while checking authentication
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  // Show loading while fetching customer data
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <div className="text-white">Setting up your strategy workspace...</div>
      </div>
    );
  }

  // Show error if there's an issue
  if (error) {
    console.error('Strategy page error:', error);
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <div className="text-center">
          <div className="text-white text-xl mb-4">Unable to load strategy workspace</div>
          <div className="text-gray-300 text-sm mb-4">
            Error: {error.message}
          </div>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <div className="text-center">
          <div className="text-white text-xl mb-4">Setting up your account...</div>
          <div className="text-gray-300 text-sm">Please wait while we prepare your workspace</div>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <SidebarInset className="bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
          {/* Header with Sidebar Trigger */}
          <header className="flex h-16 shrink-0 items-center gap-2 border-b border-white/10 px-4">
            <SidebarTrigger className="text-white hover:bg-white/10" />
            <div className="flex-1">
              <h1 className="text-xl font-semibold text-white">Content Strategy Wizard</h1>
            </div>
          </header>
          
          {/* Main Content */}
          <main className="flex-1 p-6 overflow-auto">
            <div className="max-w-7xl mx-auto">
              <div className="mb-8">
                <h1 className="text-3xl font-bold text-white mb-2">Content Strategy Setup</h1>
                <p className="text-gray-300">Create your personalized content strategy in 3 simple steps</p>
              </div>
              
              <ContentStrategyWizard customer={customer} onUpdate={handleUpdate} />
            </div>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

export default Strategy;
