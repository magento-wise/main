
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { StrategySettings, defaultSections } from '@/hooks/strategy/types';

export interface GeneratedStrategy {
  contentGoals: string[];
  targetAudience: string;
  toneStyle: string[];
  contentTopics: string[];
  callToActions: string[];
  brandColors: {
    primary: string;
    secondary: string;
    accent?: string;
  };
  visualStyle: string;
}

export const useStrategyPersistence = () => {
  const saveStrategy = async (strategy: GeneratedStrategy, customerId: string) => {
    const strategySettings: StrategySettings = {
      contentGoal: strategy.contentGoals[0] || 'brandBuilding',
      messageStyle: Array.isArray(strategy.toneStyle) ? strategy.toneStyle : ['authoritative'],
      language: 'english',
      audienceProfile: {
        ageGroup: 'millennials' as const,
        genderFocus: 'neutral' as const,
        incomeLevel: 'middle' as const,
        education: 'university' as const,
        professionalLevel: 'mid-management' as const,
        companySize: 'small' as const,
        techSavviness: 'comfortable' as const,
        lifestyle: 'balanced' as const
      },
      contentDepth: 'overview',
      communicationStyle: 'semiformal',
      campaignStrategy: 'standalone',
      contentLength: 'middle',
      customPrompt: strategy.contentTopics.join(', '),
      visualDesign: {
        brand_color_1: strategy.brandColors.primary,
        brand_color_2: strategy.brandColors.secondary,
        brand_color_3: strategy.brandColors.accent || '',
        brand_color_4: '',
        brand_color_usage: 'Primary for headers, secondary for accents',
        design_style: strategy.visualStyle,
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

    const { error } = await supabase
      .from('customers')
      .update({
        strategy_settings: strategySettings as any,
        updated_at: new Date().toISOString()
      })
      .eq('id', customerId);

    if (error) throw error;
  };

  const handleSaveWithToast = async (strategy: GeneratedStrategy, customerId: string, onUpdate: () => void, successMessage: string) => {
    try {
      await saveStrategy(strategy, customerId);
      onUpdate();
      
      toast({
        title: "🎉 Strategy Saved!",
        description: successMessage,
      });

      return true;
    } catch (error) {
      console.error('Error saving strategy:', error);
      toast({
        title: "Save Failed",
        description: "There was an error saving your strategy. Please try again.",
        variant: "destructive"
      });
      return false;
    }
  };

  return {
    saveStrategy,
    handleSaveWithToast
  };
};
