
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useCustomerDataSafe } from '@/hooks/strategy/useCustomerDataSafe';
import ContentStrategy from '@/components/ContentStrategy';
import ProcessingDashboard from '@/components/progress/ProcessingDashboard';
import QueueStatusWidget from '@/components/customer/QueueStatusWidget'; 
import PendingReviewsWidget from '@/components/dashboard/PendingReviewsWidget';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import { ArrowRight } from 'lucide-react';

const Dashboard = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { data: customer, isLoading, error } = useCustomerDataSafe(user, loading);

  console.log('Dashboard render state:', { user: !!user, loading, customer: !!customer, isLoading, error });

  useEffect(() => {
    console.log('Dashboard useEffect:', { loading, user: !!user });
    if (!loading && !user) {
      console.log('Redirecting to auth - no user found');
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  // Show loading state
  if (loading || isLoading) {
    console.log('Dashboard showing loading state');
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  // Handle auth error
  if (!user) {
    console.log('Dashboard: No user, returning null');
    return null;
  }

  // Handle customer data error
  if (error) {
    console.error('Dashboard customer data error:', error);
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Error loading dashboard data. Please refresh the page.</div>
      </div>
    );
  }

  console.log('Dashboard rendering main content');

  try {
    return (
      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
          <AppSidebar />
          
          <div className="flex-1 flex flex-col">
            {/* Header with sidebar trigger */}
            <header className="h-16 backdrop-blur-md bg-white/5 border-b border-white/10 flex items-center justify-between px-6">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1">
                  <SidebarTrigger className="text-white/80 hover:text-white hover:bg-white/5 transition-all duration-300" />
                  <ArrowRight className="w-4 h-4 text-white/70" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-white">AuthorityRank</h1>
                  <p className="text-sm text-gray-300">Content Management Dashboard</p>
                </div>
              </div>
            </header>

            {/* Main content area */}
            <main className="flex-1 p-6 overflow-auto">
              <div className="max-w-6xl mx-auto space-y-8">
                {/* Welcome Section */}
                <div className="text-center space-y-4">
                  <h1 className="text-4xl font-bold text-white">
                    Welcome to AuthorityRank
                  </h1>
                  <p className="text-gray-300 text-lg">
                    Transform YouTube content into powerful articles that drive traffic and build authority
                  </p>
                </div>

                {/* Dashboard Widgets Grid */}
                {customer && customer.id ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {/* Queue Status Widget */}
                    <QueueStatusWidget customerId={customer.id} />
                    
                    {/* Pending Reviews Widget */}
                    <PendingReviewsWidget customerId={customer.id} />
                    
                    {/* Processing Dashboard */}
                    <div className="lg:col-span-1">
                      <ProcessingDashboard />
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-300">Setting up your dashboard...</p>
                  </div>
                )}

                {/* Content Strategy Section */}
                <div className="space-y-8">
                  <div id="strategy">
                    {customer && customer.id ? (
                      <ContentStrategy customer={customer} onUpdate={() => {
                        console.log('ContentStrategy update triggered');
                      }} />
                    ) : (
                      <div className="text-center py-12">
                        <p className="text-white text-lg">Setting up your account...</p>
                        <p className="text-gray-300 mt-2">Please complete your profile setup first.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </main>
          </div>
        </div>
      </SidebarProvider>
    );
  } catch (error) {
    console.error('Dashboard render error:', error);
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Dashboard error. Please refresh the page.</div>
      </div>
    );
  }
};

export default Dashboard;
