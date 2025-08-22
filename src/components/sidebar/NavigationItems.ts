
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
  Bug,
  Key,
  Clock,
  RefreshCw,
  Activity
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
    title: 'Enhanced Pipeline',
    url: '/pipe',
    icon: Workflow,
    description: 'Real-time pipeline dashboard with advanced filtering and bulk operations',
    badge: 'NEW'
  },
  {
    title: 'Enhanced Dashboard',
    url: '/enhanced-dashboard',
    icon: BarChart3,
    description: 'Enhanced content dashboard with real-time processing status',
    badge: 'BETA'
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
    title: 'Users',
    url: '/admin/users',
    icon: Users,
    description: 'Manage all users and assign billing plans'
  },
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
    title: 'Analytics',
    url: '/admin/analytics',
    icon: BarChart3,
    description: 'Content performance insights and analytics'
  },
  {
    title: 'Approval System Monitor',
    url: '/admin/approval-system-monitor',
    icon: Activity,
    description: 'Real-time monitoring of the unified approval system',
    badge: 'NEW'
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
  {
    title: 'Admin Cron',
    url: '/admin/cron',
    icon: Clock,
    description: 'Manage all cron jobs and schedules',
    badge: 'NEW'
  },

];

export const developerItems = [
  {
    title: 'Emergency Dashboard',
    url: '/emergency-dashboard',
    icon: RefreshCw,
    description: 'Emergency video processing for stuck pipeline videos',
    badge: 'EMERGENCY'
  },
  {
    title: 'Cron Dashboard',
    url: '/dev-tools/cron-dashboard',
    icon: Clock,
    description: 'Comprehensive cron job management system with real-time monitoring',
    badge: 'NEW'
  },
  {
    title: 'Database Dashboard',
    url: '/dev-tools/database',
    icon: Database,
    description: 'Modern database monitoring and management dashboard',
    badge: 'NEW'
  },
  {
    title: 'Article Pipeline Debug',
    url: '/article-pipeline-debug',
    icon: Workflow,
    description: 'Comprehensive debugging tools for the article generation pipeline',
    badge: 'DEBUG'
  },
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
    title: 'Transcript Lab',
    url: '/transcript-lab',
    icon: FileText,
    description: 'Test and manage video transcripts with overrides',
    badge: 'NEW'
  },
];

export const openYouTubeItems = [
  {
    title: 'Base',
    url: '/youtube-base',
    icon: FileText,
    description: 'Extract real transcripts from YouTube videos using our transcript service',
    badge: 'NEW'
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
    title: 'Youtube Monitor',
    url: '/system-monitor',
    icon: Monitor,
    description: 'Monitor YouTube processing and article generation'
  },
  {
    title: 'Transcript Center',
    url: '/transcript-center',
    icon: FileText,
    description: 'Manage and analyze video transcripts',
    badge: 'NEW'
  },
  {
    title: 'Settings',
    url: '/admin/youtube-settings',
    icon: Settings,
    description: 'YouTube system settings and configuration'
  },
  {
    title: 'API Keys',
    url: '/admin/youtube-api-keys',
    icon: Key,
    description: 'Manage YouTube API keys and quotas'
  },
  {
    title: 'Duration Settings',
    url: '/admin/youtube-duration-settings',
    icon: Clock,
    description: 'Configure YouTube video duration filtering'
  },
  {
    title: 'Quota Manager',
    url: '/admin/youtube-quota-manager',
    icon: RefreshCw,
    description: 'Manage YouTube API quotas and limits'
  },
  {
    title: 'System Statistics',
    url: '/admin/youtube-system-stats',
    icon: BarChart3,
    description: 'YouTube system performance statistics'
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
    title: 'AR Dashboard',
    url: '/ar-dashboard',
    icon: Home,
    description: 'Purple design dashboard with article previews',
    badge: 'NEW'
  },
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
