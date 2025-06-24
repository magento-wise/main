
import { HomeIcon, FileText, Users, Settings as SettingsIcon, Monitor, Archive, Database, GitBranch, Share2, Code, HelpCircle, CreditCard, Target, Zap, Palette, MessageSquare, Bot, Edit } from "lucide-react";
import Index from "./pages/Index.tsx";
import Dashboard from "./pages/Dashboard.tsx";
import Articles from "./pages/Articles.tsx";
import Analytics from "./pages/Analytics.tsx";
import SettingsPage from "./pages/Settings.tsx";
import SystemMonitor from "./pages/SystemMonitor.tsx";
import Backup from "./pages/Backup.tsx";
import StrategyBackup from "./pages/StrategyBackup.tsx";
import PipelineDashboard from "./pages/PipelineDashboard.tsx";
import SocialMedia from "./pages/SocialMedia.tsx";
import DevTools from "./pages/DevTools.tsx";
import Support from "./pages/Support.tsx";
import Billing from "./pages/Billing.tsx";
import Strategy from "./pages/Strategy.tsx";
import Channels from "./pages/Channels.tsx";
import BannerSettings from "./pages/BannerSettings.tsx";
import PromptCenter from "./pages/PromptCenter.tsx";
import AIToolAPIs from "./pages/AIToolAPIs.tsx";
import Auth from "./pages/Auth.tsx";
import Setup from "./pages/Setup.tsx";
import Welcome from "./pages/Welcome.tsx";
import Integrations from "./pages/Integrations.tsx";
import WP from "./pages/WP.tsx";

/**
 * Central place for defining the navigation items. Used for navigation components and routing.
 */
export const navItems = [
  {
    title: "Home",
    to: "/",
    icon: HomeIcon,
    page: <Index />,
  },
  {
    title: "Dashboard",
    to: "/dashboard",
    icon: HomeIcon,
    page: <Dashboard />,
  },
  {
    title: "Articles",
    to: "/articles",
    icon: FileText,
    page: <Articles />,
  },
  {
    title: "Analytics",
    to: "/analytics",
    icon: Users,
    page: <Analytics />,
  },
  {
    title: "Settings",
    to: "/settings",
    icon: SettingsIcon,
    page: <SettingsPage />,
  },
  {
    title: "System Monitor",
    to: "/system-monitor",
    icon: Monitor,
    page: <SystemMonitor />,
  },
  {
    title: "Backup",
    to: "/backup",
    icon: Archive,
    page: <Backup />,
  },
  {
    title: "Strategy Backup",
    to: "/strategy-backup",
    icon: Database,
    page: <StrategyBackup />,
  },
  {
    title: "Pipeline Dashboard",
    to: "/pipeline-dashboard",
    icon: GitBranch,
    page: <PipelineDashboard />,
  },
  {
    title: "Social Media",
    to: "/social-media",
    icon: Share2,
    page: <SocialMedia />,
  },
  {
    title: "Developer Tools",
    to: "/dev-tools",
    icon: Code,
    page: <DevTools />,
  },
  {
    title: "Support",
    to: "/support",
    icon: HelpCircle,
    page: <Support />,
  },
  {
    title: "Billing",
    to: "/billing",
    icon: CreditCard,
    page: <Billing />,
  },
  {
    title: "Strategy",
    to: "/strategy",
    icon: Target,
    page: <Strategy />,
  },
  {
    title: "Channels",
    to: "/channels",
    icon: Zap,
    page: <Channels />,
  },
  {
    title: "Banner Settings",
    to: "/banner-settings",
    icon: Palette,
    page: <BannerSettings />,
  },
  {
    title: "Prompt Center",
    to: "/prompt-center",
    icon: MessageSquare,
    page: <PromptCenter />,
  },
  {
    title: "AI Tool APIs",
    to: "/integrations/ai-tools",
    icon: Bot,
    page: <AIToolAPIs />,
  },
  {
    title: "Auth",
    to: "/auth",
    icon: Users,
    page: <Auth />,
  },
  {
    title: "Setup",
    to: "/setup",
    icon: SettingsIcon,
    page: <Setup />,
  },
  {
    title: "Welcome",
    to: "/welcome",
    icon: HomeIcon,
    page: <Welcome />,
  },
  {
    title: "Integrations",
    to: "/integrations",
    icon: SettingsIcon,
    page: <Integrations />,
  },
  {
    title: "WP",
    to: "/wp",
    icon: Edit,
    page: <WP />,
  },
];
