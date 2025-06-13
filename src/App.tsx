
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Articles from "./pages/Articles";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import Integrations from "./pages/Integrations";
import Support from "./pages/Support";
import Admin from "./pages/Admin";
import SystemMonitor from "./pages/SystemMonitor";
import Setup from "./pages/Setup";
import Strategy from "./pages/Strategy";
import StrategyBackup from "./pages/StrategyBackup";
import Backup from "./pages/Backup";
import Channels from "./pages/Channels";
import PublishingPlan from "./pages/PublishingPlan";
import Welcome from "./pages/Welcome";
import UserPanelDemo from "./pages/UserPanelDemo";
import Billing from "./pages/Billing";
import NewSubscription from "./pages/NewSubscription";
import NotFound from "./pages/NotFound";
import { AuthProvider } from "./hooks/useAuth";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/articles" element={<Articles />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/integrations" element={<Integrations />} />
            <Route path="/support" element={<Support />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/system-monitor" element={<SystemMonitor />} />
            <Route path="/setup" element={<Setup />} />
            <Route path="/strategy" element={<Strategy />} />
            <Route path="/strategy-backup" element={<StrategyBackup />} />
            <Route path="/backup" element={<Backup />} />
            <Route path="/channels" element={<Channels />} />
            <Route path="/publishing-plan" element={<PublishingPlan />} />
            <Route path="/welcome" element={<Welcome />} />
            <Route path="/user-panel-demo" element={<UserPanelDemo />} />
            <Route path="/billing" element={<Billing />} />
            <Route path="/new-subscription" element={<NewSubscription />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
