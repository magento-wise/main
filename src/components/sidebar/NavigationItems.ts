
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
  TrendingUp,
  Terminal,
  Bug
} from 'lucide-react';

export const navigationItems = [
  {
    title: 'Authority Dashboard',
    url: '/dashboard',
    icon: Home,
    description: 'Real-time gamified content dashboard with live progress tracking'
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
    title: 'Billing Plans',
    url: '/dashboard/owner/billing-plans',
    icon: CreditCard,
    description: 'Manage billing plans and pricing tiers'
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
    title: 'Analytics',
    url: '/admin/analytics',
    icon: BarChart3,
    description: 'Content performance insights and analytics'
  },
  {
    title: 'WP-1',
    url: '/integrations',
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
    title: 'Debug Dashboard',
    url: '/dev-debug-dashboard',
    icon: Terminal,
    description: 'Comprehensive real-time debugging dashboard for the entire article generation pipeline',
    badge: 'DEV'
  },
  {
    title: 'OnBoarding',
    url: '/onboarding',
    icon: BookOpen,
    description: 'Show onboarding flow for new users'
  },
  {
    title: 'AI Tool APIs',
    url: '/integrations/ai-tools',
    icon: Bot,
    description: 'Manage AI service API keys for content generation'
  },
  {
    title: 'Youtube Diagnostics',
    url: '/dev-tools/youtube-diagnostics',
    icon: Youtube,
    description: 'YouTube API diagnostics and health monitoring'
  },
  {
    title: 'YouTube Rotation Fix Test',
    url: '/dev-tools/youtube-rotation-fix-test',
    icon: Bug,
    description: 'Test the YouTube API rotation fix implementation',
    badge: 'FIX'
  },
  {
    title: 'Article Count Investigation',
    url: '/dev-tools/article-count-investigation',
    icon: Database,
    description: 'Investigate article count discrepancies and stage mapping',
    badge: 'DEBUG'
  },
  {
    title: 'User Articles Overview',
    url: '/dev-tools/user-articles-overview',
    icon: Users,
    description: 'Simple table showing all users and their article counts by stage',
    badge: 'NEW'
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
    title: 'Database Docs',
    url: '/docs/database',
    icon: Database,
    description: 'Complete database schema and workflow documentation'
  },
  {
    title: 'System Backup',
    url: '/backup',
    icon: Archive,
    description: 'System backup and restore'
  },
  {
    title: '🔄 Backup System',
    url: '/developer/backup',
    icon: Archive,
    description: 'Full system backup with one-click generation'
  },
  {
    title: 'Strategy Backup',
    url: '/strategy-backup',
    icon: Database,
    description: 'Content strategy backup version'
  },
  {
    title: 'Channel Recommendations_Bak',
    url: '/channel-recommendations',
    icon: Youtube,
    description: 'Enhanced AI-powered YouTube channel discovery with advanced filtering'
  },
  {
    title: 'Manual Article Generator',
    url: '/manual-article-generator',
    icon: FileText,
    description: 'Generate articles manually when Edge Functions are down'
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
    title: 'Social Media Hub',
    url: '/social-media',
    icon: Share2,
    description: 'Distribute content across social platforms',
    badge: 'BETA'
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
