
import { StrategySettings, defaultSections } from './types';

export const useStrategyQuickSetup = (setSettings: (settings: StrategySettings) => void) => {
  const handleQuickSetup = (template: string) => {
    let quickSettings: StrategySettings;
    
    switch (template) {
      case 'business':
        quickSettings = {
          contentGoal: 'leadGeneration',
          messageStyle: ['authoritative', 'professional'],
          language: 'english',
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
          contentDepth: 'detailed',
          communicationStyle: 'formal',
          campaignStrategy: 'series',
          contentLength: 'long',
          customPrompt: 'Focus on business growth and professional development topics.',
          visualDesign: {
            brand_color_1: '#0066CC',
            brand_color_2: '#FF6600',
            brand_color_3: '',
            brand_color_4: '',
            brand_color_usage: '',
            design_style: 'Professional',
            visual_mood: 'Professional',
            color_intensity: 7,
            use_gradients: false,
            visual_elements: ['charts', 'infographics'],
            background_style: 'Corporate',
            business_industry: 'Business Services',
            custom_industry: '',
            avoid_elements: 'cartoon, playful',
            avoid_colors: 'bright pink, neon',
            adapt_to_post_mood: false,
            include_trends: false,
            image_format: 'Square (1024x1024)',
            image_quality: 'HD',
            visual_complexity: 7,
            use_photography: true,
            use_layers: false,
            enforce_colors: true,
            enforce_consistency: true,
            creative_freedom: 4,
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
        break;
        
      case 'lifestyle':
        quickSettings = {
          contentGoal: 'engagement',
          messageStyle: ['friendly', 'inspirational'],
          language: 'english',
          audienceProfile: {
            ageGroup: 'millennials',
            genderFocus: 'neutral',
            incomeLevel: 'middle',
            education: 'university',
            professionalLevel: 'entry',
            companySize: 'small',
            techSavviness: 'comfortable',
            lifestyle: 'balanced'
          },
          contentDepth: 'overview',
          communicationStyle: 'casual',
          campaignStrategy: 'standalone',
          contentLength: 'middle',
          customPrompt: 'Create inspiring and relatable lifestyle content.',
          visualDesign: {
            brand_color_1: '#FF69B4',
            brand_color_2: '#87CEEB',
            brand_color_3: '',
            brand_color_4: '',
            brand_color_usage: '',
            design_style: 'Modern',
            visual_mood: 'Energetic',
            color_intensity: 6,
            use_gradients: true,
            visual_elements: ['lifestyle', 'people'],
            background_style: 'Lifestyle',
            business_industry: 'Lifestyle',
            custom_industry: '',
            avoid_elements: 'corporate, formal',
            avoid_colors: 'dark gray, black',
            adapt_to_post_mood: true,
            include_trends: true,
            image_format: 'Square (1024x1024)',
            image_quality: 'HD',
            visual_complexity: 5,
            use_photography: true,
            use_layers: true,
            enforce_colors: false,
            enforce_consistency: true,
            creative_freedom: 7,
            use_metaphors: true,
            include_content_icons: true
          },
          enableLLMO: false,
          articleStructure: {
            sections: defaultSections,
            template: null,
            structureEnabled: true
          }
        };
        break;
        
      default:
        // Use default settings from types.ts
        quickSettings = {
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
          enableLLMO: false,
          articleStructure: {
            sections: defaultSections,
            template: null,
            structureEnabled: true
          }
        };
    }
    
    setSettings(quickSettings);
  };

  return { handleQuickSetup };
};
