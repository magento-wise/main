import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
// import OnboardingProvider from "./components/onboarding/OnboardingProvider";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import { ProcessingNotificationProvider } from "./components/notifications/ProcessingNotifications";
import { ProcessingProvider } from "./contexts/ProcessingContext";
import DebugInfo from "./components/debug/DebugInfo";
import SecurityGuard from "./components/security/SecurityGuard";
import AppSidebar from "./components/AppSidebar";
import { SystemHealthAlert } from "./components/alerts/SystemHealthAlert";
import { useSystemHealth } from "./hooks/useSystemHealth";
import GlobalScripts from "./components/GlobalScripts";
import DeveloperModeToggle from "./components/dev-tools/DeveloperModeToggle";

import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import AuthorityDashboard from "./pages/AuthorityDashboard";
import OnBoarding from "./pages/OnBoarding";
import Users from "./pages/admin/Users";
import { EnhancedContentDashboard as EnhancedDashboard } from "./components/dashboard/enhanced/EnhancedContentDashboard";
// Publishing queue functionality moved to dashboard
import AutomationPage from "./pages/AutomationPage";


import ApprovedArticles from "./pages/admin/ApprovedArticlesBackup";
import AdminEmail from "./pages/AdminEmail";
import EnhancedAIToolsPage from "./pages/EnhancedAIToolsPage";
import NewSubscription from "./pages/NewSubscription";
import PublishingPlan from "./pages/PublishingPlan";
import UserPanelDemo from "./pages/UserPanelDemo";

import Analytics from "./pages/Analytics";
import Strategy from "./pages/Strategy";
import BannerSettings from "./pages/BannerSettings";
import Channels from "./pages/Channels";
import Billing from "./pages/Billing";
import BillingPlans from "./pages/BillingPlans";
import YouTubeScanControl from "./pages/YouTubeScanControl";
import Settings from "./pages/Settings";
import Integrations from "./pages/Integrations";
import Support from "./pages/Support";
import Setup from "./pages/Setup";
import SystemMonitor from "./pages/SystemMonitor";
import Admin from "./pages/Admin";
import Backup from "./pages/Backup";
import StrategyBackup from "./pages/StrategyBackup";
import SystemBackup from "./pages/developer/SystemBackup";

import UniversalAPIKeyManager from "./pages/owner/UniversalAPIKeyManager";

import ArticlePipeline from "./pages/ArticlePipeline";
import Pipe from "./pages/Pipe";

import SocialMedia from "./pages/SocialMedia";
import DevTools from "./pages/DevTools";
import PromptCenter from "./pages/PromptCenter";
import AIToolAPIs from "./pages/AIToolAPIs";
import WPPublisher from "./pages/WPPublisher";
import WebsiteAnalysis from "./pages/WebsiteAnalysis";
import WebsiteAnalysisProgressFlow from "./pages/WebsiteAnalysisProgressFlow";
import SmartYouTubeRecommendations from "./pages/SmartYouTubeRecommendations";
import Welcome from "./pages/Welcome";
import NotFound from "./pages/NotFound";
import Cur from "./pages/Cur";
import PromptHierarchy from "./pages/PromptHierarchy";
import TokensUsage from "./pages/TokensUsage";
import PreviewLimitsAdmin from "./pages/PreviewLimitsAdmin";
import BannerPrompt from "./pages/BannerPrompt";
import ChannelRecommendationsNew from "./pages/ChannelRecommendationsNew";

import AbuseProtection from "./pages/AbuseProtection";
import UserWorkflowMonitor from "./pages/admin/UserWorkflowMonitor";
import ApprovalSystemMonitor from "./pages/ApprovalSystemMonitor";
import DevDebugDashboard from "./pages/DevDebugDashboard";
import ArticlePipelineDebug from "./pages/ArticlePipelineDebug";
import DatabaseDocumentation from "./pages/DatabaseDocumentation";
import DatabaseDashboard from "./pages/DatabaseDashboard";
import { CronNDashboard } from "./components/cron-n-dashboard";
import YouTubeDiagnostics from "./pages/YouTubeDiagnostics";
import YouTubeRotationFixTest from "./pages/YouTubeRotationFixTest";
import ArticleCountInvestigation from "./pages/ArticleCountInvestigation";
import UserArticlesOverview from "./pages/UserArticlesOverview";
import FixAccess from "./pages/FixAccess";
import { ManualArticleGenerator } from "./components/debug/ManualArticleGenerator";
import { OwnerAccessTest } from "./components/debug/OwnerAccessTest";
import DeveloperTools from "./pages/DeveloperTools";
import User from "./pages/User";
import YouTubeSettings from "./pages/admin/YouTubeSettings";
import YouTubeApiKeys from "./pages/admin/YouTubeApiKeys";
import YouTubeDurationSettingsPage from "./pages/admin/YouTubeDurationSettings";
import YouTubeQuotaManagerPage from "./pages/admin/YouTubeQuotaManager";
import YouTubeSystemStats from "./pages/admin/YouTubeSystemStats";
import TranscriptLabPage from "./pages/TranscriptLab";
import EmergencyDashboard from "./pages/EmergencyDashboard";
import TranscriptCenter from "./pages/TranscriptCenter";
import YouTubeBase from "./pages/YouTubeBase";


import Articles from "./pages/Articles";
import UsageWidgetDemo from "./pages/UsageWidgetDemo";
import ARDashboard from "./pages/ARDashboard";

const queryClient = new QueryClient(); // Build restart

const AppContent = () => {
  const { user, loading } = useAuth();
  const { activeAlerts, dismissAlert } = useSystemHealth();

  // Pages that don't need sidebar even when authenticated
  const publicPages = ['/', '/auth'];
  
  // Show loading while checking authentication
  if (loading) {
    console.log('App: Loading auth state...');
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-lg">Loading...</div>
      </div>
    );
  }
  
  if (!user) {
    console.log('App: No user found, showing marketing page');
    // Not authenticated - render without sidebar
    return (
      <div className="min-h-screen w-full">
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="*" element={<Index />} />
        </Routes>
      </div>
    );
  }
  
  console.log('App: User authenticated, showing dashboard');

  // Authenticated - render with sidebar
  return (
    <SidebarProvider>
      <SystemHealthAlert alerts={activeAlerts} onDismiss={dismissAlert} />
      <div className="flex min-h-screen w-full">
        <AppSidebar />
        <SidebarInset className="flex-1">
          <header className="flex h-8 shrink-0 items-center gap-2 border-b px-4 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            {/* Header content without manual trigger - sidebar now auto-expands on hover */}
          </header>
          <div className="flex-1 overflow-auto">
            <Routes>
              <Route path="/" element={<AuthorityDashboard />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/dashboard" element={<AuthorityDashboard />} />
              <Route path="/enhanced-dashboard" element={<EnhancedDashboard />} />
              
              <Route path="/onboarding" element={<OnBoarding />} />
              
              {/* Publishing queue functionality moved to dashboard */}
              <Route path="/automation" element={<AutomationPage />} />
              
              <Route path="/strategy" element={<Strategy />} />
              <Route path="/banner-settings" element={<BannerSettings />} />
              <Route path="/channels" element={<Channels />} />
              <Route path="/articles" element={<Articles />} />
              <Route path="/billing" element={<Billing />} />
          <Route path="/youtube-scan-control" element={<YouTubeScanControl />} />
                        <Route path="/settings" element={<Settings />} />
              <Route path="/user" element={<User />} />
              <Route path="/integrations" element={<Integrations />} />
              <Route path="/integrations/ai-tools" element={<AIToolAPIs />} />
              <Route path="/support" element={<Support />} />
              <Route path="/setup" element={<Setup />} />
              <Route path="/system-monitor" element={<SystemMonitor />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/admin/users" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <Users />
                </SecurityGuard>
              } />
              <Route path="/admin/users/:userId/workflow" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <UserWorkflowMonitor />
                </SecurityGuard>
              } />
              <Route path="/admin/approval-system-monitor" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <ApprovalSystemMonitor />
                </SecurityGuard>
              } />
               <Route path="/dashboard/owner/billing-plans" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <BillingPlans />
                </SecurityGuard>
              } />
              <Route path="/dashboard/owner/integrations/ai-tools" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <UniversalAPIKeyManager />
                </SecurityGuard>
              } />
              <Route path="/admin/email" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <AdminEmail />
                </SecurityGuard>
              } />
              <Route path="/admin/wp-publisher" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <WPPublisher />
                </SecurityGuard>
              } />
              <Route path="/admin/analytics" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <Analytics />
                </SecurityGuard>
              } />
              <Route path="/admin/publishing-pipeline-bak" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <ArticlePipeline />
                </SecurityGuard>
              } />
              <Route path="/pipe" element={<Pipe />} />
              <Route path="/admin/tokens-usage" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <TokensUsage />
                </SecurityGuard>
              } />
              <Route path="/admin/preview-limits" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <PreviewLimitsAdmin />
                </SecurityGuard>
              } />
              <Route path="/backup" element={<Backup />} />
              <Route path="/ar-dashboard" element={<ARDashboard />} />
              <Route path="/developer/backup" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <SystemBackup />
                </SecurityGuard>
              } />
              <Route path="/strategy-backup" element={<StrategyBackup />} />
              
              <Route path="/social-media" element={<SocialMedia />} />
              <Route path="/dev-tools" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <DevTools />
                </SecurityGuard>
              } />
              <Route path="/dev-tools/*" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <DeveloperTools />
                </SecurityGuard>
              } />
              <Route path="/dev-debug-dashboard" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <DevDebugDashboard />
                </SecurityGuard>
              } />
              <Route path="/article-pipeline-debug" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <ArticlePipelineDebug />
                </SecurityGuard>
              } />
              <Route path="/test-owner-access" element={<OwnerAccessTest />} />
              <Route path="/dev-tools/onboarding" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <OnBoarding />
                </SecurityGuard>
              } />
              <Route path="/dev-tools/youtube-diagnostics" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <YouTubeDiagnostics />
                </SecurityGuard>
              } />
              <Route path="/dev-tools/youtube-rotation-fix-test" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <YouTubeRotationFixTest />
                </SecurityGuard>
              } />
              <Route path="/dev-tools/article-count-investigation" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <ArticleCountInvestigation />
                </SecurityGuard>
              } />
              <Route path="/dev-tools/user-articles-overview" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <UserArticlesOverview />
                </SecurityGuard>
              } />
              <Route path="/dev-tools/website-analysis" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <WebsiteAnalysis />
                </SecurityGuard>
              } />
              <Route path="/dev-tools/analysis-progress-flow" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <WebsiteAnalysisProgressFlow />
                </SecurityGuard>
              } />
              <Route path="/dev-tools/cron-dashboard" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <CronNDashboard />
                </SecurityGuard>
              } />
              <Route path="/dev-tools/database" element={
                <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                  <DatabaseDashboard />
                </SecurityGuard>
              } />
              <Route path="/channel-recommendations" element={<ChannelRecommendationsNew />} />
              <Route path="/prompt-center" element={<PromptCenter />} />
              <Route path="/prompt-hierarchy" element={<PromptHierarchy />} />
              <Route path="/welcome" element={<Welcome />} />
              <Route path="/cur" element={<Cur />} />
              <Route path="/banner-prompt" element={<BannerPrompt />} />
              <Route path="/channel-recommendations-new" element={<ChannelRecommendationsNew />} />
               
               {/* Additional routes for imported but missing pages */}
               <Route path="/admin/approved-articles" element={
                 <SecurityGuard requireOwner={true} redirectTo="/dashboard">
                   <ApprovedArticles />
                 </SecurityGuard>
               } />
               
               <Route path="/smart-youtube-recommendations" element={<SmartYouTubeRecommendations />} />
               <Route path="/enhanced-ai-tools" element={<EnhancedAIToolsPage />} />
               <Route path="/new-subscription" element={<NewSubscription />} />
               <Route path="/publishing-plan" element={<PublishingPlan />} />
               <Route path="/user-panel-demo" element={<UserPanelDemo />} />
               <Route path="/usage-widget-demo" element={<UsageWidgetDemo />} />
               
               <Route path="/abuse-protection" element={<AbuseProtection />} />
              <Route path="/docs/database" element={<DatabaseDocumentation />} />
              
              {/* YouTube Admin Routes */}
              <Route path="/admin/youtube-settings" element={
                <SecurityGuard requireCustomer={true} redirectTo="/dashboard">
                  <YouTubeSettings />
                </SecurityGuard>
              } />
              <Route path="/admin/youtube-api-keys" element={
                <SecurityGuard requireCustomer={true} redirectTo="/dashboard">
                  <YouTubeApiKeys />
                </SecurityGuard>
              } />
              <Route path="/admin/youtube-duration-settings" element={
                <SecurityGuard requireCustomer={true} redirectTo="/dashboard">
                  <YouTubeDurationSettingsPage />
                </SecurityGuard>
              } />
              <Route path="/admin/youtube-quota-manager" element={
                <SecurityGuard requireCustomer={true} redirectTo="/dashboard">
                  <YouTubeQuotaManagerPage />
                </SecurityGuard>
              } />
              <Route path="/admin/youtube-system-stats" element={
                <SecurityGuard requireCustomer={true} redirectTo="/dashboard">
                  <YouTubeSystemStats />
                </SecurityGuard>
              } />
              <Route path="/youtube-base" element={<YouTubeBase />} />
              <Route path="/transcript-lab" element={<TranscriptLabPage />} />
              <Route path="/transcript-center" element={<TranscriptCenter />} />
              <Route path="/emergency-dashboard" element={<EmergencyDashboard />} />
              <Route path="/fix-access" element={<FixAccess />} />
              <Route path="/manual-article-generator" element={<ManualArticleGenerator />} />
              <Route path="*" element={<NotFound />} />
             </Routes>
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <ProcessingProvider>
        <ProcessingNotificationProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <DebugInfo />
            <BrowserRouter>
              <AppContent />
              <DeveloperModeToggle />
            </BrowserRouter>
            {/* Global Scripts - Body End */}
            <GlobalScripts position="body_end" />
          </TooltipProvider>
        </ProcessingNotificationProvider>
      </ProcessingProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
