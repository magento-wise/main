
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { SidebarProvider } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { useCustomerData } from '@/hooks/strategy/useCustomerData';
import LoadingSpinner from '@/components/strategy/LoadingSpinner';
import ErrorDisplay from '@/components/strategy/ErrorDisplay';
import ContentStrategyWizardBackup from '@/components/strategy/wizard/ContentStrategyWizard_backup';
import { useEffect } from 'react';

const StrategyBackup = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { data: customer, isLoading: loading, error, refetch } = useCustomerData(user, authLoading);

  useEffect(() => {
    if (!authLoading && (!user || user.email !== 'yacov@ygl.co.il')) {
      navigate('/dashboard');
    }
  }, [user, authLoading, navigate]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!user || user.email !== 'yacov@ygl.co.il') {
    return null;
  }

  if (loading) {
    return (
      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
          <AppSidebar />
          <div className="flex-1 flex items-center justify-center">
            <LoadingSpinner message="Loading customer data..." />
          </div>
        </div>
      </SidebarProvider>
    );
  }

  if (error) {
    return (
      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
          <AppSidebar />
          <div className="flex-1 flex items-center justify-center">
            <ErrorDisplay 
              error={error} 
              onRetry={refetch} 
              onBackToAuth={() => navigate('/auth')} 
            />
          </div>
        </div>
      </SidebarProvider>
    );
  }

  if (!customer) {
    return (
      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
          <AppSidebar />
          <div className="flex-1 flex items-center justify-center">
            <div className="text-white text-xl">No customer data found</div>
          </div>
        </div>
      </SidebarProvider>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          <header className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-md flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={() => navigate('/dashboard')}
                className="text-white hover:bg-white/10 mr-3"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Current Site
              </Button>
              <Button
                variant="ghost"
                onClick={() => navigate('/backup')}
                className="text-white hover:bg-white/10"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Backup
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-white">Content Strategy Wizard (Backup)</h1>
                <p className="text-sm text-gray-300">Original tabbed interface with Setup Wizard and Dashboard</p>
              </div>
            </div>
          </header>

          <main className="flex-1">
            <ContentStrategyWizardBackup
              customer={customer}
              onUpdate={refetch}
            />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default StrategyBackup;
