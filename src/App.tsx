import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import OnboardingProvider from "./components/onboarding/OnboardingProvider";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import WelcomePopup from "./components/WelcomePopup";
import { useWelcomePopup } from "./hooks/useWelcomePopup";
import DebugInfo from "./components/debug/DebugInfo";
import AppSidebar from "./components/AppSidebar";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import OnBoarding from "./pages/OnBoarding";
import Users from "./pages/Users";
import Articles from "./pages/Articles";
import ArticlePreview from "./pages/ArticlePreview";
import ArticlePreviewNew from "./pages/ArticlePreviewNew";
import ArticlePreviewN from "./pages/ArticlePreviewN";
import ApprovedArticles from "./pages/admin/ApprovedArticlesBackup";

import Analytics from "./pages/Analytics";
import Strategy from "./pages/Strategy";
import BannerSettings from "./pages/BannerSettings";
import Channels from "./pages/Channels";
import Billing from "./pages/Billing";
import Settings from "./pages/Settings";
import Integrations from "./pages/Integrations";
import Support from "./pages/Support";
import Setup from "./pages/Setup";
import SystemMonitor from "./pages/SystemMonitor";
import Admin from "./pages/Admin";
import Backup from "./pages/Backup";
import StrategyBackup from "./pages/StrategyBackup";
import PipelineDashboard from "./pages/PipelineDashboard";
import ArticlePipeline from "./pages/ArticlePipeline";
import UnifiedArticlePipeline from "./pages/UnifiedArticlePipeline";
import SocialMedia from "./pages/SocialMedia";
import DevTools from "./pages/DevTools";
import PromptCenter from "./pages/PromptCenter";
import AIToolAPIs from "./pages/AIToolAPIs";
import WPPublisher from "./pages/WPPublisher";
import WebsiteAnalysis from "./pages/WebsiteAnalysis";
import SmartYouTubeRecommendations from "./pages/SmartYouTubeRecommendations";
import Welcome from "./pages/Welcome";
import NotFound from "./pages/NotFound";
import Cur from "./pages/Cur";
import PromptHierarchy from "./pages/PromptHierarchy";
import TokensUsage from "./pages/TokensUsage";
import PreviewLimitsAdmin from "./pages/PreviewLimitsAdmin";
import BannerPrompt from "./pages/BannerPrompt";
import ChannelRecommendationsNew from "./pages/ChannelRecommendationsNew";
import YouTubeVideoDashboard from "./pages/YouTubeVideoDashboard";

const queryClient = new QueryClient();

const AppContent = () => {
  const { user } = useAuth();
  const { showWelcomePopup, isLoading, markWelcomePopupAsSeen, closeWelcomePopup } = useWelcomePopup();

  // Pages that don't need sidebar even when authenticated
  const publicPages = ['/', '/auth'];
  
  if (!user) {
    // Not authenticated - render without sidebar
    return (
      <div className="min-h-screen w-full">
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="*" element={<Auth />} />
        </Routes>
      </div>
    );
  }

  // Authenticated - render with sidebar and welcome popup
  return (
    <>
      <WelcomePopup
        isOpen={showWelcomePopup}
        onComplete={markWelcomePopupAsSeen}
        onClose={closeWelcomePopup}
      />
      <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar />
        <SidebarInset className="flex-1">
          <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
            <SidebarTrigger className="-ml-1" />
          </header>
          <div className="flex-1 overflow-auto">
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/onboarding" element={<OnBoarding />} />
              <Route path="/articles" element={<Articles />} />
              <Route path="/article-pipeline" element={<UnifiedArticlePipeline />} />
              <Route path="/article-preview" element={<ArticlePreview />} />
              <Route path="/article-preview-new" element={<ArticlePreviewNew />} />
              <Route path="/article-preview-n" element={<ArticlePreviewN />} />
              <Route path="/approved-articles" element={<ApprovedArticles />} />
              
              <Route path="/strategy" element={<Strategy />} />
              <Route path="/banner-settings" element={<BannerSettings />} />
              <Route path="/channels" element={<Channels />} />
              <Route path="/billing" element={<Billing />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/integrations" element={<Integrations />} />
              <Route path="/integrations/ai-tools" element={<AIToolAPIs />} />
              <Route path="/support" element={<Support />} />
              <Route path="/setup" element={<Setup />} />
              <Route path="/system-monitor" element={<SystemMonitor />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/admin/users" element={<Users />} />
              <Route path="/admin/wp-publisher" element={<WPPublisher />} />
              <Route path="/admin/analytics" element={<Analytics />} />
              <Route path="/admin/publishing-pipeline-bak" element={<ArticlePipeline />} />
              <Route path="/backup" element={<Backup />} />
              <Route path="/strategy-backup" element={<StrategyBackup />} />
              <Route path="/pipeline-dashboard" element={<PipelineDashboard />} />
              <Route path="/social-media" element={<SocialMedia />} />
              <Route path="/dev-tools" element={<DevTools />} />
              <Route path="/dev-tools/onboarding" element={<OnBoarding />} />
              <Route path="/dev-tools/website-analysis" element={<WebsiteAnalysis />} />
              <Route path="/smart-youtube-recommendations" element={<SmartYouTubeRecommendations />} />
              <Route path="/prompt-center" element={<PromptCenter />} />
              <Route path="/prompt-hierarchy" element={<PromptHierarchy />} />
              <Route path="/welcome" element={<Welcome />} />
              <Route path="/cur" element={<Cur />} />
              <Route path="/admin/tokens-usage" element={<TokensUsage />} />
              <Route path="/admin/preview-limits" element={<PreviewLimitsAdmin />} />
              <Route path="/banner-prompt" element={<BannerPrompt />} />
              <Route path="/channel-recommendations-new" element={<ChannelRecommendationsNew />} />
              <Route path="/youtube-video-dashboard" element={<YouTubeVideoDashboard />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
    </>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <DebugInfo />
        <BrowserRouter>
          <OnboardingProvider>
            <AppContent />
          </OnboardingProvider>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
