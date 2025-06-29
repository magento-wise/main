
import { AudienceProfile } from '@/components/strategy/AudienceDemographics';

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

export interface StrategySettings {
  contentGoal: string;
  messageStyle: string[];
  audienceProfile: AudienceProfile;
  contentDepth: string;
  communicationStyle: string;
  campaignStrategy: string;
  contentLength: string;
  language: string;
  customPrompt: string;
  visualDesign: VisualDesign;
  enableLLMO: boolean;
}

export const defaultStrategySettings: StrategySettings = {
  contentGoal: 'brandBuilding',
  messageStyle: ['professional'],
  audienceProfile: {
    ageGroup: 'millennials',
    genderFocus: 'neutral',
    incomeLevel: 'middle',
    education: 'university',
    professionalLevel: 'mid-management',
    companySize: 'medium',
    techSavviness: 'comfortable',
    lifestyle: 'balanced'
  },
  contentDepth: 'comprehensive',
  communicationStyle: 'professional',
  campaignStrategy: 'standalone',
  contentLength: 'medium',
  language: 'english',
  customPrompt: '',
  visualDesign: {
    brand_color_1: '#6366f1',
    brand_color_2: '#8b5cf6',
    brand_color_3: '#06b6d4',
    brand_color_4: '',
    brand_color_usage: 'Primary for headers, secondary for accents',
    design_style: 'Professional',
    visual_mood: 'Professional',
    color_intensity: 6,
    use_gradients: false,
    visual_elements: ['professional', 'innovative'],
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
  enableLLMO: false
};

// Export as defaultSettings for backward compatibility
export const defaultSettings = defaultStrategySettings;
