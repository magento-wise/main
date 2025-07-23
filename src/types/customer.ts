
import { StrategySettings } from '@/hooks/strategy/types';

export interface Customer {
  id: string;
  email: string;
  full_name: string;
  company?: string;
  wordpress_url?: string;
  wordpress_username?: string;
  wordpress_password?: string;
  wordpress_default_category?: string;
  publishing_mode?: 'automatic' | 'manual';
  automation_status?: 'active' | 'inactive' | 'setup';
  brand_settings?: Record<string, any>;
  strategy_settings?: StrategySettings;
  airtable_table_id?: string;
  activepieces_workflow_id?: string;
  audience_challenges?: string[];
  audience_aspirations?: string;
  website_analysis_data?: Record<string, any>;
  user_id: string;
  created_at?: string;
  updated_at?: string;
  youtube_api_key?: string;
  plan?: 'free' | 'premium';
  auto_enhance?: boolean;
  timezone?: string;
}
