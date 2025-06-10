
export interface StrategySettings {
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
  customPrompt: string;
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
  targetMarket?: string;
  secondaryMarkets?: string[];
  marketAdaptations?: Record<string, any>;
}

export const defaultSettings: StrategySettings = {
  contentGoal: 'brandBuilding',
  messageStyle: ['authoritative'],
  language: 'english',
  audienceProfile: {
    ageGroup: 'millennials',
    genderFocus: 'neutral',
    incomeLevel: 'middle',
    education: 'university',
    professionalLevel: 'mid-management',
    companySize: 'small',
    techSavviness: 'comfortable',
    lifestyle: 'balanced'
  },
  contentDepth: 'overview',
  communicationStyle: 'semiformal',
  campaignStrategy: 'standalone',
  contentLength: 'middle',
  customPrompt: '',
  visualDesign: {
    brand_color_1: '#0066CC',
    brand_color_2: '#FF6600',
    brand_color_3: '',
    brand_color_4: '',
    brand_color_usage: '',
    design_style: 'Professional',
    visual_mood: 'Professional',
    color_intensity: 6,
    use_gradients: false,
    visual_elements: [],
    background_style: 'Abstract',
    business_industry: 'Technology',
    custom_industry: '',
    avoid_elements: '',
    avoid_colors: '',
    adapt_to_post_mood: false,
    include_trends: false,
    image_format: 'Square (1024x1024)',
    image_quality: 'HD',
    visual_complexity: 6,
    use_photography: false,
    use_layers: false,
    enforce_colors: true,
    enforce_consistency: true,
    creative_freedom: 5,
    use_metaphors: false,
    include_content_icons: true
  },
  secondaryMarkets: [],
  marketAdaptations: {}
};
