
import { StrategySettings } from '@/hooks/strategy/types';

export interface Customer {
  id: string;
  email: string;
  full_name: string;
  company?: string | null;
  wordpress_url?: string | null;
  wordpress_username?: string | null;
  wordpress_password?: string | null;
  wordpress_default_category?: string | null;
  publishing_mode?: 'automatic' | 'manual';
  automation_status?: 'active' | 'inactive' | 'setup';
  brand_settings?: Record<string, any> | null;
  strategy_settings?: StrategySettings | null;
  airtable_table_id?: string | null;
  activepieces_workflow_id?: string | null;
  audience_challenges?: string[] | null;
  audience_aspirations?: string | null;
  website_analysis_data?: Record<string, any> | null;
  user_id: string;
  created_at?: string;
  updated_at?: string;
  youtube_api_key?: string | null;
  plan?: 'free' | 'premium';
  auto_enhance?: boolean;
}
