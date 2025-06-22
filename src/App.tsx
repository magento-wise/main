
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AuthProvider } from "@/hooks/useAuth";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Articles from "./pages/Articles";
import Settings from "./pages/Settings";
import Integrations from "./pages/Integrations";
import AIToolAPIs from "./pages/AIToolAPIs";
import Strategy from "./pages/Strategy";
import Analytics from "./pages/Analytics";
import Channels from "./pages/Channels";
import Setup from "./pages/Setup";
import SystemMonitor from "./pages/SystemMonitor";
import Backup from "./pages/Backup";
import StrategyBackup from "./pages/StrategyBackup";
import Support from "./pages/Support";
import Welcome from "./pages/Welcome";
import Billing from "./pages/Billing";
import NewSubscription from "./pages/NewSubscription";
import Admin from "./pages/Admin";
import DevTools from "./pages/DevTools";
import PipelineDashboard from "./pages/PipelineDashboard";
import SocialMedia from "./pages/SocialMedia";
import BannerSettings from "./pages/BannerSettings";
import PromptCenter from "./pages/PromptCenter";
import NotFound from "./pages/NotFound";
import SecurityGuard from "./components/security/SecurityGuard";

const queryClient = new QueryClient();

const App = () => {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/welcome" element={session ? <Welcome /> : <Navigate to="/auth" />} />
              <Route path="/setup" element={session ? <Setup /> : <Navigate to="/auth" />} />
              <Route path="/dashboard" element={session ? <Dashboard /> : <Navigate to="/auth" />} />
              <Route path="/articles" element={session ? <Articles /> : <Navigate to="/auth" />} />
              <Route path="/analytics" element={session ? <Analytics /> : <Navigate to="/auth" />} />
              <Route path="/strategy" element={session ? <Strategy /> : <Navigate to="/auth" />} />
              <Route path="/channels" element={session ? <Channels /> : <Navigate to="/auth" />} />
              <Route path="/settings" element={session ? <Settings /> : <Navigate to="/auth" />} />
              <Route path="/integrations" element={session ? <Integrations /> : <Navigate to="/auth" />} />
              <Route path="/integrations/ai-tools" element={session ? <AIToolAPIs /> : <Navigate to="/auth" />} />
              <Route path="/banner-settings" element={session ? <BannerSettings /> : <Navigate to="/auth" />} />
              <Route path="/support" element={session ? <Support /> : <Navigate to="/auth" />} />
              <Route path="/billing" element={session ? <Billing /> : <Navigate to="/auth" />} />
              <Route path="/new-subscription" element={session ? <NewSubscription /> : <Navigate to="/auth" />} />
              <Route path="/system-monitor" element={session ? <SecurityGuard><SystemMonitor /></SecurityGuard> : <Navigate to="/auth" />} />
              <Route path="/backup" element={session ? <SecurityGuard><Backup /></SecurityGuard> : <Navigate to="/auth" />} />
              <Route path="/strategy-backup" element={session ? <SecurityGuard><StrategyBackup /></SecurityGuard> : <Navigate to="/auth" />} />
              <Route path="/admin" element={session ? <SecurityGuard><Admin /></SecurityGuard> : <Navigate to="/auth" />} />
              <Route path="/dev-tools" element={session ? <SecurityGuard><DevTools /></SecurityGuard> : <Navigate to="/auth" />} />
              <Route path="/pipeline-dashboard" element={session ? <SecurityGuard><PipelineDashboard /></SecurityGuard> : <Navigate to="/auth" />} />
              <Route path="/social-media" element={session ? <SecurityGuard><SocialMedia /></SecurityGuard> : <Navigate to="/auth" />} />
              <Route path="/prompt-center" element={session ? <SecurityGuard><PromptCenter /></SecurityGuard> : <Navigate to="/auth" />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
