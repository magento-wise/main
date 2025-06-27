
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useCustomerData } from '@/hooks/strategy/useCustomerData';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import LiquidGlassContainer from '@/components/liquid-glass/LiquidGlassContainer';
import LiquidGlassCard from '@/components/liquid-glass/LiquidGlassCard';
import ArticleManager from '@/components/ArticleManager';

const ArticlesGlass = () => {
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
                <h1 className="text-2xl font-bold text-white">ניהול מאמרים</h1>
                <p className="text-sm text-gray-300">מערכת ניהול תוכן מתקדמת עם עיצוב Liquid Glass</p>
              </div>
            </div>
          </header>

          {/* Main content area */}
          <main className="flex-1 p-6 overflow-auto">
            <LiquidGlassContainer className="max-w-7xl mx-auto">
              <LiquidGlassCard>
                {customer ? (
                  <ArticleManager customerId={customer.id} publishingMode={customer.publishing_mode} />
                ) : (
                  <div className="text-center py-12">
                    <h3 className="text-white text-lg font-medium mb-2">מגדיר את החשבון שלך...</h3>
                    <p className="text-gray-300">אנא השלם את הגדרת הפרופיל שלך תחילה.</p>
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

export default ArticlesGlass;
