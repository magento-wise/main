import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { SidebarProvider } from '@/components/ui/sidebar';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider } from '@/hooks/useAuth';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AppSidebar from '@/components/AppSidebar';

// Import all your pages
import Index from '@/pages/Index';
import Dashboard from '@/pages/Dashboard';
import Strategy from '@/pages/Strategy';
import BannerSettings from '@/pages/BannerSettings';
import Channels from '@/pages/Channels';
import Billing from '@/pages/Billing';
import Settings from '@/pages/Settings';
import Integrations from '@/pages/Integrations';
import Support from '@/pages/Support';
import Admin from '@/pages/Admin';
import Login from '@/pages/Login';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import TranscriptLab from '@/dev/TranscriptLab';

// Check if Supabase is properly configured
const isSupabaseConfigured = import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY;

// Create a query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
    },
  },
});

// Conditional import of React Query Devtools (development only)
const ReactQueryDevtools = import.meta.env.DEV 
  ? React.lazy(() => import('@tanstack/react-query-devtools').then(module => ({ default: module.ReactQueryDevtools })))
  : null;

<<<<<<< Updated upstream
// Layout component that includes the sidebar for authenticated pages
const AppLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="flex h-screen">
      <AppSidebar />
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
=======
import UniversalAPIKeyManager from "./pages/owner/UniversalAPIKeyManager";

import ArticlePipeline from "./pages/ArticlePipeline";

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
import YouTubeDiagnostics from "./pages/YouTubeDiagnostics";
import YouTubeRotationFixTest from "./pages/YouTubeRotationFixTest";
import ArticleCountInvestigation from "./pages/ArticleCountInvestigation";
import UserArticlesOverview from "./pages/UserArticlesOverview";
import FixAccess from "./pages/FixAccess";
import { ManualArticleGenerator } from "./components/debug/ManualArticleGenerator";
import CronNDashboard from "./components/cron-n-dashboard/CronNDashboard";
import DeveloperTools from "./pages/DeveloperTools";
import User from "./pages/User";
import YouTubeSettings from "./pages/admin/YouTubeSettings";
import YouTubeApiKeys from "./pages/admin/YouTubeApiKeys";
import YouTubeDurationSettingsPage from "./pages/admin/YouTubeDurationSettings";
import YouTubeQuotaManagerPage from "./pages/admin/YouTubeQuotaManager";
import YouTubeSystemStats from "./pages/admin/YouTubeSystemStats";


import Articles from "./pages/Articles";
import UsageWidgetDemo from "./pages/UsageWidgetDemo";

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
              <Route path="/cron-dashboard" element={<CronNDashboard />} />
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
              <Route path="/fix-access" element={<FixAccess />} />
              <Route path="/manual-article-generator" element={<ManualArticleGenerator />} />
              <Route path="*" element={<NotFound />} />
             </Routes>
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
>>>>>>> Stashed changes
  );
};

export default function App() {
  // If Supabase is not configured, show a simple message
  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center max-w-md">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Configuration Required</h1>
          <p className="text-gray-600 mb-4">Supabase environment variables are not configured.</p>
          <div className="bg-gray-100 p-4 rounded text-left text-sm">
            <p className="font-semibold mb-2">Required Environment Variables:</p>
            <ul className="space-y-1">
              <li>• VITE_SUPABASE_URL</li>
              <li>• VITE_SUPABASE_ANON_KEY</li>
              <li>• VITE_API_URL (optional)</li>
            </ul>
          </div>
          <div className="mt-4 p-3 bg-blue-50 rounded">
            <p className="text-sm text-blue-800">
              <strong>Development:</strong> Set these in your .env file<br/>
              <strong>Production:</strong> Configure in your hosting platform
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SidebarProvider>
          <Router>
            <Routes>
              {/* Public routes - no sidebar */}
              <Route path="/" element={<Index />} />
              <Route path="/login" element={<Login />} />
              <Route path="/auth" element={<Login />} />
              
              {/* Protected routes with sidebar layout */}
              <Route path="/dashboard" element={<ProtectedRoute><AppLayout><Dashboard /></AppLayout></ProtectedRoute>} />
              <Route path="/strategy" element={<ProtectedRoute><AppLayout><Strategy /></AppLayout></ProtectedRoute>} />
              <Route path="/banner-settings" element={<ProtectedRoute><AppLayout><BannerSettings /></AppLayout></ProtectedRoute>} />
              <Route path="/channels" element={<ProtectedRoute><AppLayout><Channels /></AppLayout></ProtectedRoute>} />
              <Route path="/billing" element={<ProtectedRoute><AppLayout><Billing /></AppLayout></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute><AppLayout><Settings /></AppLayout></ProtectedRoute>} />
              <Route path="/integrations" element={<ProtectedRoute><AppLayout><Integrations /></AppLayout></ProtectedRoute>} />
              <Route path="/support" element={<ProtectedRoute><AppLayout><Support /></AppLayout></ProtectedRoute>} />
              
              {/* Admin routes with sidebar layout */}
              <Route path="/admin/*" element={<ProtectedRoute><AppLayout><Admin /></AppLayout></ProtectedRoute>} />
              
              {/* Developer/Test routes with sidebar layout */}
              <Route path="/transcript-lab" element={<ProtectedRoute><AppLayout><TranscriptLab orgId="543ee13b-2aee-46c0-bfde-c3ec127f6af0" /></AppLayout></ProtectedRoute>} />
              
              {/* Catch all - redirect to home */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Router>
          <Toaster />
        </SidebarProvider>
      </AuthProvider>
      {ReactQueryDevtools && (
        <React.Suspense fallback={null}>
          <ReactQueryDevtools initialIsOpen={false} />
        </React.Suspense>
      )}
    </QueryClientProvider>
  );
}
