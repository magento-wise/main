
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useCustomerData } from '@/hooks/strategy/useCustomerData';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import LiquidGlassContainer from '@/components/liquid-glass/LiquidGlassContainer';
import LiquidGlassCard from '@/components/liquid-glass/LiquidGlassCard';
import QueueStatusWidget from '@/components/customer/QueueStatusWidget';
import ProcessingDashboard from '@/components/progress/ProcessingDashboard';
import ContentStrategy from '@/components/ContentStrategy';
import { ArrowRight } from 'lucide-react';

const DashboardGlass = () => {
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
        <LiquidGlassCard className="p-8">
          <div className="text-white text-xl animate-pulse">Loading...</div>
        </LiquidGlassCard>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          {/* Liquid Glass Header */}
          <header className="h-16 backdrop-blur-md bg-white/5 border-b border-white/10 flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <SidebarTrigger className="text-white/80 hover:text-white hover:bg-white/5 transition-all duration-300" />
                <ArrowRight className="w-4 h-4 text-white/70" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">AuthorityRank</h1>
                <p className="text-sm text-gray-300">Advanced Content Management System</p>
              </div>
            </div>
          </header>

          {/* Main content area */}
          <main className="flex-1 p-6 overflow-auto">
            <LiquidGlassContainer className="max-w-6xl mx-auto space-y-8">
              {/* Welcome Section */}
              <LiquidGlassCard className="text-center space-y-4 p-8">
                <h1 className="text-4xl font-bold text-white">
                  Welcome to AuthorityRank
                </h1>
                <p className="text-gray-300 text-lg">
                  Transform YouTube content into powerful articles that drive traffic and build authority
                </p>
              </LiquidGlassCard>

              {/* Queue Status */}
              {customer && (
                <LiquidGlassCard>
                  <QueueStatusWidget customerId={customer.id} />
                </LiquidGlassCard>
              )}

              {/* Processing Dashboard */}
              <LiquidGlassCard>
                <ProcessingDashboard />
              </LiquidGlassCard>

              {/* Content Strategy */}
              <LiquidGlassCard>
                {customer ? (
                  <ContentStrategy customer={customer} onUpdate={() => {}} />
                ) : (
                  <div className="text-center py-12">
                    <p className="text-white text-lg">Setting up your account...</p>
                    <p className="text-gray-300 mt-2">Please complete your profile setup first.</p>
                  </div>
                )}
              </LiquidGlassCard>
            </LiquidGlassContainer>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default DashboardGlass;
