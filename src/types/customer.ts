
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
  audience_challenges?: string[];
  audience_aspirations?: string;
  website_analysis_data?: any;
  strategy_settings?: {
    contentGoal: string;
    messageStyle: string[];
    language: string;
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
    visualDesign?: {
      brand_color_1: string;
      brand_color_2: string;
      brand_color_3: string;
      brand_color_4: string;
      brand_color_usage: string;
      design_style: string;
      visual_mood: string;
      color_intensity: number;
      use_gradients: boolean;
      visual_elements: string[];
      background_style: string;
      business_industry: string;
      custom_industry: string;
      avoid_elements: string;
      avoid_colors: string;
      adapt_to_post_mood: boolean;
      include_trends: boolean;
      image_format: string;
      image_quality: string;
      visual_complexity: number;
      use_photography: boolean;
      use_layers: boolean;
      enforce_colors: boolean;
      enforce_consistency: boolean;
      creative_freedom: number;
      use_metaphors: boolean;
      include_content_icons: boolean;
    };
    // Industry and restrictions fields
    industry?: string;
    industry_details?: {
      primary_sector: string;
      sub_categories: string[];
      business_type: string;
      market_focus: string;
    };
    content_restrictions?: {
      compliance_requirements: string[];
      prohibited_topics: string[];
      tone_guidelines: string[];
      legal_considerations: string[];
      platform_restrictions: string[];
    };
    // Legacy fields for backward compatibility
    targetMarket?: string;
    secondaryMarkets?: string[];
    marketAdaptations?: Record<string, any>;
  } | any; // Allow any for backwards compatibility with Json type
  // Add derived fields for industry and restrictions
  derived_industry?: {
    industry: string;
    details: {
      primary_sector: string;
      sub_categories: string[];
      business_type: string;
      market_focus: string;
    };
  };
  derived_restrictions?: {
    compliance_requirements: string[];
    prohibited_topics: string[];
    tone_guidelines: string[];
    legal_considerations: string[];
    platform_restrictions: string[];
  };
  user_id?: string;
  created_at?: string;
  updated_at?: string;
  youtube_api_key?: string;
}
