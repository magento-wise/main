
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { AuthProvider } from '@/hooks/useAuth';
import Auth from '@/pages/Auth';
import DevTools from '@/pages/DevTools';
import Integrations from '@/pages/Integrations';
import NotFound from '@/pages/NotFound';
import Setup from '@/pages/Setup';
import Index from '@/pages/Index';
import Articles from '@/pages/Articles';
import Dashboard from '@/pages/Dashboard';
import Analytics from '@/pages/Analytics';
import Billing from '@/pages/Billing';
import Settings from '@/pages/Settings';
import Channels from '@/pages/Channels';
import Strategy from '@/pages/Strategy';
import Support from '@/pages/Support';
import SystemMonitor from '@/pages/SystemMonitor';
import Admin from '@/pages/Admin';
import Backup from '@/pages/Backup';
import StrategyBackup from '@/pages/StrategyBackup';
import PipelineDashboard from '@/pages/PipelineDashboard';
import SocialMedia from '@/pages/SocialMedia';
import PublishingPlan from '@/pages/PublishingPlan';
import NewSubscription from '@/pages/NewSubscription';
import Welcome from '@/pages/Welcome';
import UserPanelDemo from '@/pages/UserPanelDemo';
import ExportData from '@/pages/backup/ExportData';
import ImportData from '@/pages/backup/ImportData';
import SecurityBackup from '@/pages/backup/SecurityBackup';
import './App.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router>
          <div className="min-h-screen">
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/setup" element={<Setup />} />
              <Route path="/welcome" element={<Welcome />} />
              <Route path="/articles" element={<Articles />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/billing" element={<Billing />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/channels" element={<Channels />} />
              <Route path="/strategy" element={<Strategy />} />
              <Route path="/support" element={<Support />} />
              <Route path="/system-monitor" element={<SystemMonitor />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/backup" element={<Backup />} />
              <Route path="/strategy-backup" element={<StrategyBackup />} />
              <Route path="/pipeline-dashboard" element={<PipelineDashboard />} />
              <Route path="/social-media" element={<SocialMedia />} />
              <Route path="/publishing-plan" element={<PublishingPlan />} />
              <Route path="/new-subscription" element={<NewSubscription />} />
              <Route path="/user-panel-demo" element={<UserPanelDemo />} />
              <Route path="/export-data" element={<ExportData />} />
              <Route path="/import-data" element={<ImportData />} />
              <Route path="/security-backup" element={<SecurityBackup />} />
              <Route path="/dev-tools" element={<DevTools />} />
              <Route path="/integrations" element={<Integrations />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </div>
          <Toaster />
        </Router>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
