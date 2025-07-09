
import { 
  Home, 
  FileText, 
  Eye,
  BarChart3,
  Target,
  Zap,
  CreditCard,
  Settings, 
  HelpCircle,
  Archive,
  Database,
  Monitor,
  Link,
  Code,
  GitBranch,
  Share2,
  MessageSquare,
  Palette,
  Bot,
  Globe,
  Youtube,
  Workflow,
  CheckCircle,
  Users,
  BookOpen,
  Mail,
  Shield,
  TrendingUp
} from 'lucide-react';

export const navigationItems = [
  {
    title: 'Authority Dashboard',
    url: '/dashboard',
    icon: Home,
    description: 'Real-time gamified content dashboard with live progress tracking'
  },
  {
    title: 'Content Studio',
    url: '/content-studio',
    icon: FileText,
    description: 'Unified article management dashboard from generation to publishing'
  },
  {
    title: 'Pipeline Dashboard',
    url: '/pipeline-dashboard',
    icon: GitBranch,
    description: 'Real-time article processing pipeline with database discovery'
  },
  {
    title: 'Content Strategy',
    url: '/strategy',
    icon: Target,
    description: 'Configure content goals and voice'
  },
  {
    title: 'Banner Settings',
    url: '/banner-settings',
    icon: Palette,
    description: 'Configure AI banner generation settings'
  },
  {
    title: 'Article Previews',
    url: '/article-previews',
    icon: Eye,
    description: 'Enhanced article preview workflow with bulk actions and full article review'
  },
  {
    title: 'Channel Manager',
    url: '/channels',
    icon: Youtube,
    description: 'Manage publishing channels'
  },
  {
    title: 'Billing',
    url: '/billing',
    icon: CreditCard,
    description: 'Manage subscription and billing'
  },
  {
    title: 'Settings',
    url: '/settings',
    icon: Settings,
    description: 'Account and app settings'
  },
  {
    title: 'Integrations',
    url: '/integrations',
    icon: Link,
    description: 'Third-party integrations'
  },
  {
    title: 'Support',
    url: '/support',
    icon: HelpCircle,
    description: 'Open support ticket'
  },
];

export const ownerOnlyItems = [
  {
    title: 'Welcome Popup',
    url: '/onboarding',
    icon: BookOpen,
    description: 'Trigger the welcome onboarding popup for new users'
  },
  {
    title: 'Email',
    url: '/admin/email',
    icon: Mail,
    description: 'Email management and configuration'
  },
  {
    title: 'System Monitor',
    url: '/system-monitor',
    icon: Monitor,
    description: 'Monitor YouTube processing and article generation'
  },
  {
    title: 'Articles Backup',
    url: '/approved-articles',
    icon: CheckCircle,
    description: 'Legacy approved articles page (admin backup)'
  },
  {
    title: 'Analytics',
    url: '/admin/analytics',
    icon: BarChart3,
    description: 'Content performance insights and analytics'
  },
  {
    title: 'WP-1',
    url: '/admin/wp-publisher',
    icon: Globe,
    description: 'WordPress Publisher - Connect and publish instantly'
  },
  {
    title: 'Publishing Pipeline bak',
    url: '/admin/publishing-pipeline-bak',
    icon: Workflow,
    description: 'Article processing pipeline (backup version)'
  },
];

export const developerItems = [
  {
    title: 'YouTube Video Dashboard',
    url: '/youtube-video-dashboard',
    icon: Youtube,
    description: 'Enhanced YouTube video management dashboard for authority-building articles',
    badge: 'NEW'
  },
  {
    title: 'OnBoarding',
    url: '/onboarding',
    icon: BookOpen,
    description: 'Show onboarding flow for new users'
  },
  {
    title: 'Article Pipeline',
    url: '/article-pipeline', 
    icon: Workflow,
    description: 'Unified article production pipeline dashboard'
  },
  {
    title: 'Social Media Hub',
    url: '/social-media',
    icon: Share2,
    description: 'Distribute content across social platforms',
    badge: 'BETA'
  },
  {
    title: 'AI Tool APIs',
    url: '/integrations/ai-tools',
    icon: Bot,
    description: 'Manage AI service API keys for content generation'
  },
  {
    title: 'Developer Tools',
    url: '/dev-tools',
    icon: Code,
    description: 'Advanced development utilities'
  },
  {
    title: 'Onboarding Editor',
    url: '/dev-tools/onboarding',
    icon: BookOpen,
    description: 'Edit onboarding flow for new users'
  },
  {
    title: 'Website Analysis',
    url: '/dev-tools/website-analysis',
    icon: BarChart3,
    description: 'Test website analysis and YouTube channel suggestions'
  },
  {
    title: 'Analysis Progress Flow',
    url: '/dev-tools/analysis-progress-flow',
    icon: TrendingUp,
    description: 'Demo of website analysis progress visualization'
  },
  {
    title: 'Channel Recommendations',
    url: '/channel-recommendations-new',
    icon: Youtube,
    description: 'New AI-powered channel recommendations without fallback data',
    badge: 'NEW'
  },
  {
    title: 'Users',
    url: '/admin/users',
    icon: Users,
    description: 'User management and workflow monitoring'
  },
  {
    title: 'Tokens Usage',
    url: '/admin/tokens-usage',
    icon: BarChart3,
    description: 'Monitor API token usage and limits'
  },
  {
    title: 'Preview Limits',
    url: '/admin/preview-limits',
    icon: Zap,
    description: 'Real-time content generation limits control'
  },
  {
    title: 'Admin',
    url: '/admin',
    icon: Settings,
    description: 'Admin dashboard'
  },
  {
    title: 'Abuse Protection',
    url: '/abuse-protection',
    icon: Shield,
    description: 'System protection and abuse monitoring'
  },
  {
    title: 'System Backup',
    url: '/backup',
    icon: Archive,
    description: 'System backup and restore'
  },
  {
    title: 'Strategy Backup',
    url: '/strategy-backup',
    icon: Database,
    description: 'Content strategy backup version'
  },
  {
    title: 'Articles',
    url: '/articles',
    icon: FileText,
    description: 'Manage and review articles'
  },
  {
    title: 'Article Preview',
    url: '/article-preview',
    icon: Eye,
    description: 'Review and approve article previews'
  },
  {
    title: 'Article Preview - N',
    url: '/article-preview-n',
    icon: Eye,
    description: 'Review and approve article previews (New Version)'
  },
  {
    title: 'Dashboard (Old)',
    url: '/dashboard-old',
    icon: Home,
    description: 'Legacy dashboard version (backup)'
  },
  {
    title: 'Channel Recommendations_Bak',
    url: '/channel-recommendations',
    icon: Youtube,
    description: 'Enhanced AI-powered YouTube channel discovery with advanced filtering'
  },
];

export const promptsCenterItems = [
  {
    title: 'Prompt Center',
    url: '/prompt-center',
    icon: MessageSquare,
    description: 'User-specific article writing prompts'
  },
  {
    title: 'Banner Prompt',
    url: '/banner-prompt',
    icon: Palette,
    description: 'Customize AI banner generation prompts'
  },
  {
    title: 'Prompt Hierarchy',
    url: '/prompt-hierarchy',
    icon: MessageSquare,
    description: 'Prompt priority system documentation'
  },
];

export const apiIntegrationsItems = [
  // Removed AI Tool APIs from here as it's now under developer items
];

export const backupItems = [
  {
    title: 'Articles',
    url: '/articles',
    icon: FileText,
    description: 'Manage and review articles'
  },
  {
    title: 'Article Preview',
    url: '/article-preview',
    icon: Eye,
    description: 'Review and approve article previews'
  },
  {
    title: 'Article Preview - N',
    url: '/article-preview-n',
    icon: Eye,
    description: 'Review and approve article previews (New Version)'
  },
  {
    title: 'Channel Recommendations_Bak',
    url: '/channel-recommendations',
    icon: Youtube,
    description: 'Enhanced AI-powered YouTube channel discovery with advanced filtering'
  },
  {
    title: 'Channel Suggestions-bak',
    url: '/dev-tools/website-analysis',
    icon: Youtube,
    description: 'Smart AI-powered YouTube channel recommendations (backup)'
  },
  {
    title: 'Backup',
    url: '/backup',
    icon: Archive,
    description: 'System backup and restore functionality'
  },
];
