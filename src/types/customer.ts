
export interface Customer {
  id: string;
  email: string;
  full_name: string;
  company?: string;
  wordpress_url?: string;
  publishing_mode: 'automatic' | 'manual';
  automation_status: 'active' | 'inactive' | 'setup';
  brand_settings: any;
  wordpress_username?: string;
  wordpress_password?: string;
  wordpress_default_category?: string;
  airtable_table_id?: string;
  activepieces_workflow_id?: string;
  strategy_settings?: {
    contentGoal: string;
    messageStyle: string[];
    targetMarket: string;
    secondaryMarkets: string[];
    contentDepth: string;
    communicationStyle: string;
    campaignStrategy: string;
    marketAdaptations: Record<string, any>;
  };
}
