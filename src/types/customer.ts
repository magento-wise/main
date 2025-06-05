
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
    audienceProfile?: {
      ageGroup: 'gen-z' | 'millennials' | 'gen-x' | 'baby-boomers';
      genderFocus: 'male' | 'female' | 'neutral';
      incomeLevel: 'budget' | 'middle' | 'premium';
      education: 'high-school' | 'university' | 'advanced';
      professionalLevel: 'entry' | 'mid-management' | 'executive' | 'entrepreneur';
      companySize: 'solopreneur' | 'small' | 'medium' | 'enterprise';
      techSavviness: 'beginner' | 'comfortable' | 'expert';
      lifestyle: 'fast-paced' | 'thoughtful' | 'balanced';
    };
    contentDepth: string;
    communicationStyle: string;
    campaignStrategy: string;
    contentLength: string;
    customPrompt?: string;
    // Legacy fields for backward compatibility
    targetMarket?: string;
    secondaryMarkets?: string[];
    marketAdaptations?: Record<string, any>;
  };
}

