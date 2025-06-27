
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
      <div className="min-h-screen liquid-glass-bg flex items-center justify-center">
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
      <div className="min-h-screen flex w-full liquid-glass-bg">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          {/* Liquid Glass Header */}
          <header className="h-16 liquid-glass-navbar border-b border-white/10 flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-white hover:bg-white/10 liquid-glass-button" />
              <div>
                <h1 className="text-2xl font-bold text-white">AuthorityRank</h1>
                <p className="text-sm text-gray-300">מערכת ניהול תוכן מתקדמת</p>
              </div>
            </div>
          </header>

          {/* Main content area */}
          <main className="flex-1 p-6 overflow-auto">
            <LiquidGlassContainer className="max-w-6xl mx-auto space-y-8">
              {/* Welcome Section */}
              <LiquidGlassCard className="text-center space-y-4 p-8">
                <h1 className="text-4xl font-bold text-white liquid-glass-text">
                  ברוכים הבאים ל-AuthorityRank
                </h1>
                <p className="text-gray-300 text-lg">
                  הפכו תוכן יוטיוב למאמרים עוצמתיים שמגדילים תנועה ובונים סמכות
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
                    <p className="text-white text-lg">מגדיר את החשבון שלך...</p>
                    <p className="text-gray-300 mt-2">אנא השלם את הגדרת הפרופיל שלך תחילה.</p>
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
