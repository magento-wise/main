
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import CustomerDashboard from "./pages/CustomerDashboard";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import Articles from "./pages/Articles";
import Support from "./pages/Support";
import Auth from "./pages/Auth";
import Setup from "./pages/Setup";
import Welcome from "./pages/Welcome";
import NotFound from "./pages/NotFound";
import Admin from "./pages/Admin";
import NewSubscription from "./pages/NewSubscription";
import Strategy from "./pages/Strategy";
import Channels from "./pages/Channels";
import Billing from "./pages/Billing";
import PublishingPlan from "./pages/PublishingPlan";
import OnboardingProvider from "./components/onboarding/OnboardingProvider";
import Backup from '@/pages/Backup';
import StrategyBackup from '@/pages/StrategyBackup';
import ExportData from '@/pages/backup/ExportData';
import ImportData from '@/pages/backup/ImportData';
import SecurityBackup from '@/pages/backup/SecurityBackup';

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <OnboardingProvider>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/customer-dashboard" element={<CustomerDashboard />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/articles" element={<Articles />} />
                <Route path="/strategy" element={<Strategy />} />
                <Route path="/channels" element={<Channels />} />
                <Route path="/billing" element={<Billing />} />
                <Route path="/publishing-plan" element={<PublishingPlan />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/support" element={<Support />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/subscription" element={<NewSubscription />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/setup" element={<Setup />} />
                <Route path="/welcome" element={<Welcome />} />
                <Route path="/backup" element={<Backup />} />
                <Route path="/strategy-backup" element={<StrategyBackup />} />
                <Route path="/backup/export" element={<ExportData />} />
                <Route path="/backup/import" element={<ImportData />} />
                <Route path="/backup/security" element={<SecurityBackup />} />
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </OnboardingProvider>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
