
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
              <SecurityGuard>
                <div className="min-h-screen bg-background">
                  <Routes>
                    <Route path="/" element={<Index />} />
                    <Route path="/auth" element={<Auth />} />
                    <Route path="/auth/callback" element={<AuthCallback />} />
                    <Route path="/auth-debug" element={<AuthDebug />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/dashboard-glass" element={<DashboardGlass />} />
                    <Route path="/welcome" element={<Welcome />} />
                    <Route path="/setup" element={<Setup />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="/strategy" element={<Strategy />} />
                    <Route path="/strategy-backup" element={<StrategyBackup />} />
                    <Route path="/channels" element={<Channels />} />
                    <Route path="/articles" element={<Articles />} />
                    <Route path="/articles-glass" element={<ArticlesGlass />} />
                    <Route path="/articles/new" element={<ArticleNew />} />
                    <Route path="/banner-settings" element={<BannerSettings />} />
                    <Route path="/content-pipeline" element={<ContentPipeline />} />
                    <Route path="/pipeline-dashboard" element={<PipelineDashboard />} />
                    <Route path="/analytics" element={<Analytics />} />
                    <Route path="/integrations" element={<Integrations />} />
                    <Route path="/publishing-plan" element={<PublishingPlan />} />
                    <Route path="/wp-publisher" element={<WPPublisher />} />
                    <Route path="/social-media" element={<SocialMedia />} />
                    <Route path="/ai-tool-apis" element={<AIToolAPIs />} />
                    <Route path="/dev-tools" element={<DevTools />} />
                    <Route path="/support" element={<Support />} />
                    <Route path="/system-monitor" element={<SystemMonitor />} />
                    <Route path="/admin" element={<Admin />} />
                    <Route path="/billing" element={<Billing />} />
                    <Route path="/new-subscription" element={<NewSubscription />} />
                    <Route path="/user-panel-demo" element={<UserPanelDemo />} />
                    <Route path="/prompt-center" element={<PromptCenter />} />
                    <Route path="/backup" element={<Backup />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </div>
              </SecurityGuard>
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
