
import { 
  Home, 
  FileText, 
  BarChart3, 
  Target,
  Zap,
  Users, 
  CreditCard,
  Settings, 
  HelpCircle,
  Archive,
  Database,
  Download,
  Upload,
  Shield
} from 'lucide-react';

export const navigationItems = [
  {
    title: 'Dashboard',
    url: '/dashboard',
    icon: Home,
    description: 'Main dashboard overview'
  },
  {
    title: 'Articles',
    url: '/articles',
    icon: FileText,
    description: 'Manage and review articles'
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
    title: 'Channel Manager',
    url: '/channels',
    icon: Zap,
    description: 'Manage publishing channels'
  },
  {
    title: 'Customer Portal',
    url: '/customer-dashboard',
    icon: Users,
    description: 'Customer management'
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
    title: 'Support',
    url: '/support',
    icon: HelpCircle,
    description: 'Open support ticket'
  },
];

export const ownerOnlyItems = [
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
    title: 'Export Data',
    url: '/backup/export',
    icon: Download,
    description: 'Export system data'
  },
  {
    title: 'Import Data',
    url: '/backup/import',
    icon: Upload,
    description: 'Import backup data'
  },
  {
    title: 'Security Backup',
    url: '/backup/security',
    icon: Shield,
    description: 'Security configurations backup'
  },
];
