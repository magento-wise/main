
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useCustomerData } from '@/hooks/strategy/useCustomerData';
import ContentStrategy from '@/components/ContentStrategy';
import ProcessingDashboard from '@/components/progress/ProcessingDashboard';
import QueueStatusWidget from '@/components/customer/QueueStatusWidget';
import ArticleGenerationTrigger from '@/components/articles/ArticleGenerationTrigger';
import QuickChannelSetup from '@/components/admin/QuickChannelSetup';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';

const Dashboard = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { data: customer, isLoading, refetch } = useCustomerData(user, loading);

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

  if (!user) {
    return null;
  }

  const handleRefreshData = () => {
    refetch();
    window.location.reload();
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <header className="h-16 border-b border-white/20 bg-white/10 backdrop-blur-md flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-white hover:bg-white/10" />
              <div>
                <h1 className="text-2xl font-bold text-white">Dashboard</h1>
                <p className="text-sm text-white/80">Welcome to AuthorityRank</p>
              </div>
            </div>
          </header>

          <main className="flex-1 overflow-auto">
            <div className="container mx-auto px-4 py-8">
              <div className="max-w-6xl mx-auto space-y-8">
                {/* Welcome Header */}
                <div className="text-center space-y-4">
                  <h2 className="text-4xl font-bold text-white">
                    Welcome to AuthorityRank
                  </h2>
                  <p className="text-gray-300 text-lg">
                    Transform YouTube content into powerful articles that drive traffic and build authority
                  </p>
                </div>

                {/* Quick Channel Setup for testing */}
                {customer && (
                  <QuickChannelSetup 
                    customerId={customer.id}
                    onChannelAdded={handleRefreshData}
                  />
                )}

                {/* Article Generation Trigger */}
                {customer && (
                  <ArticleGenerationTrigger 
                    customerId={customer.id} 
                    onArticlesGenerated={handleRefreshData}
                  />
                )}

                {/* Queue Status Widget */}
                {customer && (
                  <QueueStatusWidget customerId={customer.id} />
                )}

                {/* Processing Dashboard */}
                <ProcessingDashboard />

                {/* Main content area */}
                <div className="space-y-8">
                  <div id="strategy">
                    {customer ? (
                      <ContentStrategy customer={customer} onUpdate={() => {}} />
                    ) : (
                      <div className="text-center py-12">
                        <p className="text-white text-lg">Setting up your account...</p>
                        <p className="text-gray-300 mt-2">Please complete your profile setup first.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default Dashboard;
