
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useCustomerData } from '@/hooks/strategy/useCustomerData';
import ContentStrategy from '@/components/ContentStrategy';
import ProcessingDashboard from '@/components/progress/ProcessingDashboard';
import QueueStatusWidget from '@/components/customer/QueueStatusWidget'; 
import PendingReviewsWidget from '@/components/dashboard/PendingReviewsWidget';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';

const Dashboard = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { data: customer, isLoading } = useCustomerData(user, loading);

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Header */}
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-bold text-white">
              Welcome to AuthorityRank
            </h1>
            <p className="text-gray-300 text-lg">
              Transform YouTube content into powerful articles that drive traffic and build authority
            </p>
          </div>

          {/* Dashboard Widgets Grid */}
          {customer && (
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
          )}

          {/* Main content area */}
          <main className="flex-1 p-6 overflow-auto">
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
          </main>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
