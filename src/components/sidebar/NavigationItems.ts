import { 
  Home, 
  FileText, 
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
  Sparkles
} from 'lucide-react';

export const navigationItems = [
  {
    title: 'Dashboard',
    url: '/dashboard',
    icon: Home,
    description: 'Main dashboard overview'
  },
  {
    title: 'Dashboard Glass',
    url: '/dashboard-glass',
    icon: Sparkles,
    description: 'Liquid Glass design dashboard',
    badge: 'NEW'
  },
  {
    title: 'Articles',
    url: '/articles',
    icon: FileText,
    description: 'Manage and review articles'
  },
  {
    title: 'Articles Glass',
    url: '/articles-glass',
    icon: Palette,
    description: 'Article management with Liquid Glass design',
    badge: 'NEW'
  },
  {
    title: 'Article Workflow',
    url: '/articles/new',
    icon: Workflow,
    description: 'Modern article management workflow'
  },
  {
    title: 'Analytics',
    url: '/analytics',
    icon: BarChart3,
    description: 'Content performance insights'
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
    title: 'WP-1',
    url: '/wp-publisher',
    icon: Globe,
    description: 'WordPress Publisher - Connect and publish instantly'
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
    title: 'System Monitor',
    url: '/system-monitor',
    icon: Monitor,
    description: 'Monitor YouTube processing and article generation'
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
];

export const developerItems = [
  {
    title: 'Pipeline Dashboard',
    url: '/pipeline-dashboard',
    icon: GitBranch,
    description: 'Content generation pipeline management'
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
    title: 'Admin',
    url: '/admin',
    icon: Settings,
    description: 'Admin dashboard'
  },
];

export const promptsCenterItems = [
  {
    title: 'Prompt Center',
    url: '/prompt-center',
    icon: MessageSquare,
    description: 'User-specific article writing prompts'
  },
];

export const apiIntegrationsItems = [
  // Removed AI Tool APIs from here as it's now under developer items
];
