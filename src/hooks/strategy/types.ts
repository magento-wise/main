
export interface AudienceProfile {
  ageGroup: 'gen-z' | 'millennials' | 'gen-x' | 'baby-boomers' | 'mixed';
  genderFocus: 'male' | 'female' | 'neutral';
  incomeLevel: 'budget' | 'middle' | 'premium';
  education: 'high-school' | 'university' | 'postgrad' | 'advanced';
  professionalLevel: 'entry' | 'mid-management' | 'executive' | 'entrepreneur';
  companySize: 'not-available' | 'startup' | 'small' | 'medium' | 'enterprise';
  techSavviness: 'beginner' | 'comfortable' | 'expert';
  lifestyle: 'busy' | 'balanced' | 'leisure' | 'fast-paced' | 'thoughtful';
}

export interface VisualDesign {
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
}

export interface ArticleSection {
  id: string;
  title: string;
  description: string;
  required: boolean;
  enabled: boolean;
  order: number;
}

export interface ArticleStructureSettings {
  sections: ArticleSection[];
  template: string | null;
  structureEnabled: boolean;
}

export interface StrategySettings {
  contentGoal: string;
  messageStyle: string[];
  language: string;
  audienceProfile: AudienceProfile;
  contentDepth: string;
  communicationStyle: string;
  campaignStrategy: string;
  contentLength: string;
  customPrompt: string;
  visualDesign: VisualDesign;
  enableLLMO: boolean;
  articleStructure: ArticleStructureSettings;
}

export const defaultSections: ArticleSection[] = [
  {
    id: 'opening-hook',
    title: 'Opening Hook',
    description: 'Engaging introduction to capture reader attention',
    required: true,
    enabled: true,
    order: 1
  },
  {
    id: 'main-content',
    title: 'Main Content',
    description: 'Core content and value delivery',
    required: true,
    enabled: true,
    order: 2
  },
  {
    id: 'call-to-action',
    title: 'Call to Action',
    description: 'Clear next steps for the reader',
    required: true,
    enabled: true,
    order: 3
  },
  {
    id: 'summary',
    title: 'Summary',
    description: 'Key takeaways and conclusion',
    required: false,
    enabled: true,
    order: 4
  }
];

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
    companySize: 'not-available',
    techSavviness: 'comfortable',
    lifestyle: 'balanced'
  },
  contentDepth: 'overview',
  communicationStyle: 'semiformal',
  campaignStrategy: 'standalone',
  contentLength: 'middle',
  customPrompt: '',
  visualDesign: {
    brand_color_1: '#6366f1',
    brand_color_2: '#8b5cf6',
    brand_color_3: '#06b6d4',
    brand_color_4: '#10b981',
    brand_color_usage: 'Primary for headers, secondary for accents',
    design_style: 'Modern Minimalist',
    visual_mood: 'Professional',
    color_intensity: 6,
    use_gradients: false,
    visual_elements: [],
    background_style: 'Clean',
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
  enableLLMO: false,
  articleStructure: {
    sections: defaultSections,
    template: null,
    structureEnabled: true
  }
};
