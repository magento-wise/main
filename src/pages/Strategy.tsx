
import React, { useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import AppSidebar from '@/components/AppSidebar';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import SmartContentStrategyWizard from '@/components/strategy/wizard/SmartContentStrategyWizard';
import ContentStrategyContainer from '@/components/strategy/ContentStrategyContainer';
import { useAuth } from '@/hooks/useAuth';
import { useCustomerData } from '@/hooks/strategy/useCustomerData';
import LoadingSpinner from '@/components/strategy/LoadingSpinner';
import ErrorDisplay from '@/components/strategy/ErrorDisplay';
import StrategyHeader from '@/components/strategy/StrategyHeader';

const Strategy = () => {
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

  // Check if user has completed strategy setup
  const hasCompletedStrategy = customer?.strategy_settings && 
    Object.keys(customer.strategy_settings).length > 0;

  console.log('Strategy page render:', { 
    userExists: !!user, 
    authLoading, 
    customerLoading, 
    customerExists: !!customer,
    error: customerError?.message,
    customerEmail: user?.email,
    hasStrategySettings: hasCompletedStrategy,
    strategySettingsKeys: customer?.strategy_settings ? Object.keys(customer.strategy_settings) : [],
    strategySettings: customer?.strategy_settings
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
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <LoadingSpinner 
          message="Checking authentication..." 
          subMessage="Please wait while we verify your session"
        />
      </div>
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
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <LoadingSpinner 
          message="Setting up your workspace..." 
          subMessage="Preparing your content strategy tools"
        />
      </div>
    );
  }

  // Error state
  if (customerError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <ErrorDisplay
          error={customerError}
          onRetry={handleRetry}
          onBackToAuth={handleBackToAuth}
        />
      </div>
    );
  }

  // No customer data (shouldn't happen due to auto-creation)
  if (!customer) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <LoadingSpinner 
          message="Finalizing setup..." 
          subMessage="Almost ready to get started"
        />
      </div>
    );
  }

  // Main application render
  console.log('Rendering main strategy interface - hasCompletedStrategy:', hasCompletedStrategy);
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      <SidebarProvider>
        <div className="min-h-screen flex w-full">
          <AppSidebar />
          <SidebarInset className="flex-1 flex flex-col bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
            <StrategyHeader customer={customer} />
            
            {/* Main Content */}
            <main className="flex-1 overflow-auto bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
              {hasCompletedStrategy ? (
                <div className="bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
                  <ContentStrategyContainer 
                    customer={customer} 
                    onUpdate={handleCustomerUpdate} 
                  />
                </div>
              ) : (
                <SmartContentStrategyWizard 
                  customer={customer} 
                  onUpdate={handleCustomerUpdate} 
                />
              )}
            </main>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </div>
  );
};

export default Strategy;
