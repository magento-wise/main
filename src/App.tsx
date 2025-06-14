
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import Articles from "./pages/Articles";
import Settings from "./pages/Settings";
import Strategy from "./pages/Strategy";
import Analytics from "./pages/Analytics";
import Channels from "./pages/Channels";
import SystemMonitor from "./pages/SystemMonitor";
import Billing from "./pages/Billing";
import Integrations from "./pages/Integrations";
import Support from "./pages/Support";
import Setup from "./pages/Setup";
import Auth from "./pages/Auth";
import Admin from "./pages/Admin";
import Welcome from "./pages/Welcome";
import Backup from "./pages/Backup";
import StrategyBackup from "./pages/StrategyBackup";
import NewSubscription from "./pages/NewSubscription";
import PublishingPlan from "./pages/PublishingPlan";
import UserPanelDemo from "./pages/UserPanelDemo";
import NotFound from "./pages/NotFound";
import PipelineDashboard from "./pages/PipelineDashboard";
import SocialMedia from "./pages/SocialMedia";

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/articles" element={<Articles />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/strategy" element={<Strategy />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/channels" element={<Channels />} />
              <Route path="/system-monitor" element={<SystemMonitor />} />
              <Route path="/billing" element={<Billing />} />
              <Route path="/integrations" element={<Integrations />} />
              <Route path="/social-media" element={<SocialMedia />} />
              <Route path="/support" element={<Support />} />
              <Route path="/setup" element={<Setup />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/welcome" element={<Welcome />} />
              <Route path="/backup" element={<Backup />} />
              <Route path="/strategy-backup" element={<StrategyBackup />} />
              <Route path="/new-subscription" element={<NewSubscription />} />
              <Route path="/publishing-plan" element={<PublishingPlan />} />
              <Route path="/user-panel-demo" element={<UserPanelDemo />} />
              <Route path="/pipeline-dashboard" element={<PipelineDashboard />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
