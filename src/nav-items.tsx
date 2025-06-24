import { HomeIcon, FileText, Users, Settings as SettingsIcon, Monitor, Archive, Database, GitBranch, Share2, Code, HelpCircle, CreditCard, Target, Zap, Palette, MessageSquare, Bot, Edit } from "lucide-react";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import Articles from "./pages/Articles";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import SystemMonitor from "./pages/SystemMonitor";
import Backup from "./pages/Backup";
import StrategyBackup from "./pages/StrategyBackup";
import PipelineDashboard from "./pages/PipelineDashboard";
import SocialMedia from "./pages/SocialMedia";
import DevTools from "./pages/DevTools";
import Support from "./pages/Support";
import Billing from "./pages/Billing";
import Strategy from "./pages/Strategy";
import Channels from "./pages/Channels";
import BannerSettings from "./pages/BannerSettings";
import PromptCenter from "./pages/PromptCenter";
import AIToolAPIs from "./pages/AIToolAPIs";
import Auth from "./pages/Auth";
import Setup from "./pages/Setup";
import Welcome from "./pages/Welcome";
import Integrations from "./pages/Integrations";
import WP from "./pages/WP";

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
    page: <Settings />,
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
