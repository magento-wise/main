
import React, { useState, useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { AppSidebar } from '@/components/AppSidebar';
import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import ContentStrategyWizard from '@/components/strategy/wizard/ContentStrategyWizard';
import { supabase } from '@/integrations/supabase/client';
import { Customer } from '@/types/customer';
import { useAuth } from '@/hooks/useAuth';
import { defaultSettings } from '@/hooks/strategy/types';

// Custom hook for customer management
const useCustomerData = (user: any, authLoading: boolean) => {
  const queryClient = useQueryClient();
  
  return useQuery({
    queryKey: ['customer', user?.id],
    queryFn: async (): Promise<Customer> => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }

      console.log('Fetching customer for user:', user.id);

      // First, try to get existing customer
      const { data: existingCustomer, error: fetchError } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (fetchError) {
        console.error('Database fetch error:', fetchError);
        throw new Error(`Failed to fetch customer data: ${fetchError.message}`);
      }

      // If customer exists, return it
      if (existingCustomer) {
        console.log('Found existing customer:', existingCustomer.id);
        return {
          ...existingCustomer,
          publishing_mode: (existingCustomer.publishing_mode as 'automatic' | 'manual') || 'manual',
          automation_status: (existingCustomer.automation_status as 'active' | 'inactive' | 'setup') || 'active',
          strategy_settings: {
            ...defaultSettings,
            ...(existingCustomer.strategy_settings || {})
          }
        } as Customer;
      }

      // Create new customer if none exists
      console.log('Creating new customer for user:', user.id);
      const newCustomerData = {
        user_id: user.id,
        email: user.email || '',
        full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
        publishing_mode: 'manual' as const,
        automation_status: 'active' as const,
        strategy_settings: defaultSettings as any
      };

      const { data: newCustomer, error: createError } = await supabase
        .from('customers')
        .insert(newCustomerData)
        .select()
        .single();

      if (createError) {
        console.error('Customer creation error:', createError);
        throw new Error(`Failed to create customer: ${createError.message}`);
      }

      console.log('Successfully created customer:', newCustomer.id);
      return {
        ...newCustomer,
        publishing_mode: 'manual',
        automation_status: 'active',
        strategy_settings: defaultSettings
      } as Customer;
    },
    enabled: !!user?.id && !authLoading,
    retry: (failureCount, error) => {
      // Don't retry auth errors
      if (error.message.includes('not authenticated')) {
        return false;
      }
      return failureCount < 3;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 5000),
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
  });
};

// Loading component
const LoadingSpinner: React.FC<{ message: string; subMessage?: string }> = ({ 
  message, 
  subMessage 
}) => (
  <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
    <div className="text-center max-w-md mx-auto p-6">
      <div className="relative mb-6">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-white/20 border-t-white mx-auto"></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-8 h-8 bg-white/20 rounded-full animate-pulse"></div>
        </div>
      </div>
      <div className="text-white text-xl mb-2 font-medium">{message}</div>
      {subMessage && (
        <div className="text-gray-300 text-sm">{subMessage}</div>
      )}
    </div>
  </div>
);

// Error component
const ErrorDisplay: React.FC<{ 
  error: Error; 
  onRetry: () => void; 
  onBackToAuth: () => void;
}> = ({ error, onRetry, onBackToAuth }) => (
  <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
    <div className="text-center max-w-md mx-auto p-6 bg-white/5 backdrop-blur-sm rounded-lg border border-white/10">
      <div className="text-red-400 text-4xl mb-4">⚠️</div>
      <div className="text-white text-xl mb-2 font-medium">Setup Error</div>
      <div className="text-gray-300 text-sm mb-6 bg-red-900/20 p-3 rounded border border-red-500/20">
        {error.message}
      </div>
      <div className="space-y-3">
        <button 
          onClick={onRetry}
          className="w-full px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-all duration-200 font-medium shadow-lg hover:shadow-xl"
        >
          Try Again
        </button>
        <button 
          onClick={onBackToAuth}
          className="w-full px-4 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-all duration-200 font-medium"
        >
          Back to Login
        </button>
      </div>
    </div>
  </div>
);

const Strategy: React.FC = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  
  // Use custom hook for customer data management
  const { 
    data: customer, 
    isLoading: customerLoading, 
    error: customerError, 
    refetch: refetchCustomer 
  } = useCustomerData(user, authLoading);

  console.log('Strategy page render:', { 
    userExists: !!user, 
    authLoading, 
    customerLoading, 
    customerExists: !!customer,
    error: customerError?.message 
  });

  // Handle customer updates with optimistic updates
  const handleCustomerUpdate = useCallback(async () => {
    try {
      // Invalidate and refetch customer data
      await queryClient.invalidateQueries({ queryKey: ['customer', user?.id] });
      console.log('Customer data refreshed successfully');
    } catch (error) {
      console.error('Failed to refresh customer data:', error);
    }
  }, [queryClient, user?.id]);

  // Handle retry with better UX
  const handleRetry = useCallback(() => {
    console.log('Retrying customer data fetch...');
    refetchCustomer();
  }, [refetchCustomer]);

  // Handle navigation to auth
  const handleBackToAuth = useCallback(() => {
    console.log('Navigating back to auth...');
    navigate('/auth', { replace: true });
  }, [navigate]);

  // Memoized loading states
  const isInitialLoading = useMemo(() => 
    authLoading || (customerLoading && !customerError), 
    [authLoading, customerLoading, customerError]
  );

  // Authentication loading
  if (authLoading) {
    return (
      <LoadingSpinner 
        message="Checking authentication..." 
        subMessage="Please wait while we verify your session"
      />
    );
  }

  // Not authenticated - redirect
  if (!user) {
    console.log('User not authenticated, redirecting...');
    navigate('/auth', { replace: true });
    return null;
  }

  // Customer data loading
  if (isInitialLoading) {
    return (
      <LoadingSpinner 
        message="Setting up your workspace..." 
        subMessage="Preparing your content strategy tools"
      />
    );
  }

  // Error state
  if (customerError) {
    return (
      <ErrorDisplay
        error={customerError as Error}
        onRetry={handleRetry}
        onBackToAuth={handleBackToAuth}
      />
    );
  }

  // No customer data (shouldn't happen due to auto-creation)
  if (!customer) {
    return (
      <LoadingSpinner 
        message="Finalizing setup..." 
        subMessage="Almost ready to get started"
      />
    );
  }

  // Main application render
  console.log('Rendering main strategy interface');
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <AppSidebar />
        <SidebarInset className="flex-1 flex flex-col">
          {/* Enhanced Header */}
          <header className="flex h-16 shrink-0 items-center gap-2 border-b border-white/10 px-4 bg-black/20 backdrop-blur-sm">
            <SidebarTrigger className="text-white hover:bg-white/10 p-2 rounded-lg transition-colors" />
            <div className="flex-1 flex items-center justify-between">
              <div>
                <h1 className="text-xl font-semibold text-white">Content Strategy Wizard</h1>
                <p className="text-xs text-gray-300">Welcome back, {customer.full_name}</p>
              </div>
              <div className="text-xs text-gray-400">
                Last updated: {new Date().toLocaleDateString()}
              </div>
            </div>
          </header>
          
          {/* Main Content */}
          <main className="flex-1 overflow-auto">
            <div className="p-6">
              <div className="max-w-7xl mx-auto">
                {/* Page Header */}
                <div className="mb-8 text-center lg:text-left">
                  <h1 className="text-4xl font-bold text-white mb-3 bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
                    Content Strategy Setup
                  </h1>
                  <p className="text-gray-300 text-lg max-w-2xl">
                    Create your personalized content strategy in 3 simple steps and start generating engaging content for your audience.
                  </p>
                </div>
                
                {/* Strategy Wizard */}
                <div className="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-6 shadow-2xl">
                  <ContentStrategyWizard 
                    customer={customer} 
                    onUpdate={handleCustomerUpdate} 
                  />
                </div>
              </div>
            </div>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

export default Strategy;
