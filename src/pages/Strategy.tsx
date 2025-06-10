
import React, { useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { AppSidebar } from '@/components/AppSidebar';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import ContentStrategyWizard from '@/components/strategy/wizard/ContentStrategyWizard';
import { useAuth } from '@/hooks/useAuth';
import { useCustomerData } from '@/hooks/strategy/useCustomerData';
import LoadingSpinner from '@/components/strategy/LoadingSpinner';
import ErrorDisplay from '@/components/strategy/ErrorDisplay';
import StrategyHeader from '@/components/strategy/StrategyHeader';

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
          <StrategyHeader customer={customer} />
          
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
