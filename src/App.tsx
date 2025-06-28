
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from "@/components/ui/toaster";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/hooks/useAuth';
import SecurityGuard from '@/components/security/SecurityGuard';
import ErrorBoundary from '@/components/ErrorBoundary';

// Import all pages
import Index from '@/pages/Index';
import Auth from '@/pages/Auth';
import AuthCallback from '@/pages/AuthCallback';
import AuthDebug from '@/pages/AuthDebug';
import Dashboard from '@/pages/Dashboard';
import DashboardGlass from '@/pages/DashboardGlass';
import Welcome from '@/pages/Welcome';
import Setup from '@/pages/Setup';
import Settings from '@/pages/Settings';
import Strategy from '@/pages/Strategy';
import StrategyBackup from '@/pages/StrategyBackup';
import Channels from '@/pages/Channels';
import Articles from '@/pages/Articles';
import ArticlesGlass from '@/pages/ArticlesGlass';
import ArticleNew from '@/pages/ArticleNew';
import BannerSettings from '@/pages/BannerSettings';
import ContentPipeline from '@/pages/ContentPipeline';
import PipelineDashboard from '@/pages/PipelineDashboard';
import Analytics from '@/pages/Analytics';
import Integrations from '@/pages/Integrations';
import PublishingPlan from '@/pages/PublishingPlan';
import WPPublisher from '@/pages/WPPublisher';
import SocialMedia from '@/pages/SocialMedia';
import AIToolAPIs from '@/pages/AIToolAPIs';
import DevTools from '@/pages/DevTools';
import Support from '@/pages/Support';
import SystemMonitor from '@/pages/SystemMonitor';
import Admin from '@/pages/Admin';
import Billing from '@/pages/Billing';
import NewSubscription from '@/pages/NewSubscription';
import UserPanelDemo from '@/pages/UserPanelDemo';
import PromptCenter from '@/pages/PromptCenter';
import Backup from '@/pages/Backup';
import NotFound from '@/pages/NotFound';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  console.log('🚀 App component rendering...');
  
  try {
    return (
      <ErrorBoundary>
        <Router>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <div className="min-h-screen bg-background">
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/auth/callback" element={<AuthCallback />} />
                  <Route path="/auth-debug" element={<AuthDebug />} />
                  <Route path="/dashboard" element={
                    <SecurityGuard>
                      <Dashboard />
                    </SecurityGuard>
                  } />
                  <Route path="/dashboard-glass" element={
                    <SecurityGuard>
                      <DashboardGlass />
                    </SecurityGuard>
                  } />
                  <Route path="/welcome" element={
                    <SecurityGuard>
                      <Welcome />
                    </SecurityGuard>
                  } />
                  <Route path="/setup" element={
                    <SecurityGuard>
                      <Setup />
                    </SecurityGuard>
                  } />
                  <Route path="/settings" element={
                    <SecurityGuard>
                      <Settings />
                    </SecurityGuard>
                  } />
                  <Route path="/strategy" element={
                    <SecurityGuard>
                      <Strategy />
                    </SecurityGuard>
                  } />
                  <Route path="/strategy-backup" element={
                    <SecurityGuard>
                      <StrategyBackup />
                    </SecurityGuard>
                  } />
                  <Route path="/channels" element={
                    <SecurityGuard>
                      <Channels />
                    </SecurityGuard>
                  } />
                  <Route path="/articles" element={
                    <SecurityGuard>
                      <Articles />
                    </SecurityGuard>
                  } />
                  <Route path="/articles-glass" element={
                    <SecurityGuard>
                      <ArticlesGlass />
                    </SecurityGuard>
                  } />
                  <Route path="/articles/new" element={
                    <SecurityGuard>
                      <ArticleNew />
                    </SecurityGuard>
                  } />
                  <Route path="/banner-settings" element={
                    <SecurityGuard>
                      <BannerSettings />
                    </SecurityGuard>
                  } />
                  <Route path="/content-pipeline" element={
                    <SecurityGuard>
                      <ContentPipeline />
                    </SecurityGuard>
                  } />
                  <Route path="/pipeline-dashboard" element={
                    <SecurityGuard>
                      <PipelineDashboard />
                    </SecurityGuard>
                  } />
                  <Route path="/analytics" element={
                    <SecurityGuard>
                      <Analytics />
                    </SecurityGuard>
                  } />
                  <Route path="/integrations" element={
                    <SecurityGuard>
                      <Integrations />
                    </SecurityGuard>
                  } />
                  <Route path="/publishing-plan" element={
                    <SecurityGuard>
                      <PublishingPlan />
                    </SecurityGuard>
                  } />
                  <Route path="/wp-publisher" element={
                    <SecurityGuard>
                      <WPPublisher />
                    </SecurityGuard>
                  } />
                  <Route path="/social-media" element={
                    <SecurityGuard>
                      <SocialMedia />
                    </SecurityGuard>
                  } />
                  <Route path="/ai-tool-apis" element={
                    <SecurityGuard>
                      <AIToolAPIs />
                    </SecurityGuard>
                  } />
                  <Route path="/dev-tools" element={
                    <SecurityGuard>
                      <DevTools />
                    </SecurityGuard>
                  } />
                  <Route path="/support" element={
                    <SecurityGuard>
                      <Support />
                    </SecurityGuard>
                  } />
                  <Route path="/system-monitor" element={
                    <SecurityGuard>
                      <SystemMonitor />
                    </SecurityGuard>
                  } />
                  <Route path="/admin" element={
                    <SecurityGuard>
                      <Admin />
                    </SecurityGuard>
                  } />
                  <Route path="/billing" element={
                    <SecurityGuard>
                      <Billing />
                    </SecurityGuard>
                  } />
                  <Route path="/new-subscription" element={
                    <SecurityGuard>
                      <NewSubscription />
                    </SecurityGuard>
                  } />
                  <Route path="/user-panel-demo" element={
                    <SecurityGuard>
                      <UserPanelDemo />
                    </SecurityGuard>
                  } />
                  <Route path="/prompt-center" element={
                    <SecurityGuard>
                      <PromptCenter />
                    </SecurityGuard>
                  } />
                  <Route path="/backup" element={
                    <SecurityGuard>
                      <Backup />
                    </SecurityGuard>
                  } />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </div>
            </AuthProvider>
            <Toaster />
          </QueryClientProvider>
        </Router>
      </ErrorBoundary>
    );
  } catch (error) {
    console.error('🔥 App component render error:', error);
    throw error;
  }
}

export default App;
