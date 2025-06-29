import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from "@/components/ui/tooltip"
import { Toaster as Sonner } from '@/components/ui/sonner';
import OnboardingProvider from '@/components/onboarding/OnboardingProvider';
import { AuthProvider } from '@/hooks/useAuth';

// Force new deployment
console.log('AuthorityRank App v1.0.1 - Fresh deployment');

import Index from '@/pages/Index';
import Auth from '@/pages/Auth';
import Dashboard from '@/pages/Dashboard';
import Articles from '@/pages/Articles';
import Analytics from '@/pages/Analytics';
import Strategy from '@/pages/Strategy';
import BannerSettings from '@/pages/BannerSettings';
import Channels from '@/pages/Channels';
import SystemMonitor from '@/pages/SystemMonitor';
import Billing from '@/pages/Billing';
import Settings from '@/pages/Settings';
import Integrations from '@/pages/Integrations';
import Support from '@/pages/Support';
import Setup from '@/pages/Setup';
import Welcome from '@/pages/Welcome';
import NewSubscription from '@/pages/NewSubscription';
import Backup from '@/pages/Backup';
import StrategyBackup from '@/pages/StrategyBackup';
import PipelineDashboard from '@/pages/PipelineDashboard';
import SocialMedia from '@/pages/SocialMedia';
import DevTools from '@/pages/DevTools';
import Admin from '@/pages/Admin';
import UserPanelDemo from '@/pages/UserPanelDemo';
import PublishingPlan from '@/pages/PublishingPlan';
import NotFound from '@/pages/NotFound';
import PromptCenter from '@/pages/PromptCenter';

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
                <Route path="/auth" element={<Auth />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/articles" element={<Articles />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/strategy" element={<Strategy />} />
                <Route path="/banner-settings" element={<BannerSettings />} />
                <Route path="/channels" element={<Channels />} />
                <Route path="/system-monitor" element={<SystemMonitor />} />
                <Route path="/billing" element={<Billing />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/integrations" element={<Integrations />} />
                <Route path="/support" element={<Support />} />
                <Route path="/setup" element={<Setup />} />
                <Route path="/welcome" element={<Welcome />} />
                <Route path="/new-subscription" element={<NewSubscription />} />
                <Route path="/backup" element={<Backup />} />
                <Route path="/strategy-backup" element={<StrategyBackup />} />
                <Route path="/pipeline-dashboard" element={<PipelineDashboard />} />
                <Route path="/social-media" element={<SocialMedia />} />
                <Route path="/prompt-center" element={<PromptCenter />} />
                <Route path="/dev-tools" element={<DevTools />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/user-panel-demo" element={<UserPanelDemo />} />
                <Route path="/publishing-plan" element={<PublishingPlan />} />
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
