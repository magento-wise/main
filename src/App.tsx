import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { SidebarProvider } from "@/components/ui/sidebar";
import SecurityGuard from "@/components/security/SecurityGuard";

// Import pages
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import AuthDebug from "./pages/AuthDebug";
import Dashboard from "./pages/Dashboard";
import DashboardGlass from "./pages/DashboardGlass";
import Articles from "./pages/Articles";
import ArticlesGlass from "./pages/ArticlesGlass";
import ArticleNew from "./pages/ArticleNew";
import Channels from "./pages/Channels";
import Strategy from "./pages/Strategy";
import StrategyBackup from "./pages/StrategyBackup";
import Settings from "./pages/Settings";
import Setup from "./pages/Setup";
import Admin from "./pages/Admin";
import Analytics from "./pages/Analytics";
import Support from "./pages/Support";
import NotFound from "./pages/NotFound";
import PublishingPlan from "./pages/PublishingPlan";
import SocialMedia from "./pages/SocialMedia";
import Integrations from "./pages/Integrations";
import DevTools from "./pages/DevTools";
import AIToolAPIs from "./pages/AIToolAPIs";
import PromptCenter from "./pages/PromptCenter";
import SystemMonitor from "./pages/SystemMonitor";
import UserPanelDemo from "./pages/UserPanelDemo";
import WPPublisher from "./pages/WPPublisher";
import Welcome from "./pages/Welcome";
import Billing from "./pages/Billing";
import NewSubscription from "./pages/NewSubscription";
import BannerSettings from "./pages/BannerSettings";
import Backup from "./pages/Backup";
import PipelineDashboard from "./pages/PipelineDashboard";
import ContentPipeline from "./pages/ContentPipeline";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <SidebarProvider>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/auth-debug" element={<AuthDebug />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/dashboard-glass" element={<DashboardGlass />} />
              <Route path="/articles" element={<Articles />} />
              <Route path="/articles-glass" element={<ArticlesGlass />} />
              <Route path="/articles/new" element={<ArticleNew />} />
              <Route path="/channels" element={<Channels />} />
              <Route path="/strategy" element={<Strategy />} />
              <Route path="/strategy-backup" element={<StrategyBackup />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/setup" element={<Setup />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/support" element={<Support />} />
              <Route path="/publishing-plan" element={<PublishingPlan />} />
              <Route path="/social-media" element={<SocialMedia />} />
              <Route path="/integrations" element={<Integrations />} />
              <Route path="/dev-tools" element={<DevTools />} />
              <Route path="/ai-tool-apis" element={<AIToolAPIs />} />
              <Route path="/prompt-center" element={<PromptCenter />} />
              <Route path="/system-monitor" element={<SystemMonitor />} />
              <Route path="/user-panel-demo" element={<UserPanelDemo />} />
              <Route path="/wp-publisher" element={<WPPublisher />} />
              <Route path="/welcome" element={<Welcome />} />
              <Route path="/billing" element={<Billing />} />
              <Route path="/new-subscription" element={<NewSubscription />} />
              <Route path="/banner-settings" element={<BannerSettings />} />
              <Route path="/backup" element={<Backup />} />
              <Route path="/pipeline-dashboard" element={<PipelineDashboard />} />
              <Route path="/content-pipeline" element={<ContentPipeline />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </SidebarProvider>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
