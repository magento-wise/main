
import { useState, useEffect } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Customer } from '@/types/customer';

export interface StrategySettings {
  contentGoal: string;
  messageStyle: string[];
  audienceProfile?: {
    ageGroup: string;
    genderFocus: string;
    incomeLevel: string;
    education: string;
    professionalLevel: string;
    companySize: string;
    techSavviness: string;
    lifestyle: string;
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

const defaultSettings: StrategySettings = {
  contentGoal: 'brandBuilding',
  messageStyle: ['authoritative'],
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
  }
};

export const useContentStrategy = (customer: Customer, onUpdate: () => void) => {
  const [settings, setSettings] = useState<StrategySettings>(defaultSettings);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [savedTabs, setSavedTabs] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadStrategySettings();
  }, [customer.id]);

  const loadStrategySettings = async () => {
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('strategy_settings')
        .eq('id', customer.id)
        .single();

      if (error) throw error;

      if (data?.strategy_settings) {
        const strategyData = data.strategy_settings as Record<string, any>;
        const loadedSettings: StrategySettings = {
          ...defaultSettings,
          ...strategyData,
          audienceProfile: strategyData.audienceProfile || defaultSettings.audienceProfile,
          visualDesign: strategyData.visualDesign || defaultSettings.visualDesign,
          messageStyle: Array.isArray(strategyData.messageStyle) ? strategyData.messageStyle : ['authoritative']
        };
        setSettings(loadedSettings);
        setSavedTabs(new Set(['goals', 'psychology', 'demographics', 'structure', 'visual']));
      }
    } catch (error) {
      console.error('Error loading strategy settings:', error);
    }
  };

  const handleQuickSetup = (industryType: string) => {
    const quickSetups = {
      b2b: {
        contentGoal: 'leadGeneration',
        messageStyle: ['rational', 'authoritative'],
        contentDepth: 'stepByStep',
        communicationStyle: 'formal',
        audienceProfile: {
          ageGroup: 'gen-x',
          genderFocus: 'neutral',
          incomeLevel: 'premium',
          education: 'advanced',
          professionalLevel: 'executive',
          companySize: 'enterprise',
          techSavviness: 'comfortable',
          lifestyle: 'fast-paced'
        }
      },
      ecommerce: {
        contentGoal: 'leadGeneration',
        messageStyle: ['emotional', 'educational'],
        contentDepth: 'overview',
        communicationStyle: 'conversational',
        audienceProfile: {
          ageGroup: 'millennials',
          genderFocus: 'neutral',
          incomeLevel: 'middle',
          education: 'university',
          professionalLevel: 'mid-management',
          companySize: 'small',
          techSavviness: 'comfortable',
          lifestyle: 'balanced'
        }
      },
      tech: {
        contentGoal: 'brandBuilding',
        messageStyle: ['educational', 'authoritative'],
        contentDepth: 'deepAnalysis',
        communicationStyle: 'semiformal',
        audienceProfile: {
          ageGroup: 'millennials',
          genderFocus: 'neutral',
          incomeLevel: 'middle',
          education: 'advanced',
          professionalLevel: 'entrepreneur',
          companySize: 'small',
          techSavviness: 'expert',
          lifestyle: 'fast-paced'
        }
      },
      health: {
        contentGoal: 'education',
        messageStyle: ['educational', 'authoritative'],
        contentDepth: 'stepByStep',
        communicationStyle: 'formal',
        audienceProfile: {
          ageGroup: 'gen-x',
          genderFocus: 'neutral',
          incomeLevel: 'middle',
          education: 'advanced',
          professionalLevel: 'mid-management',
          companySize: 'medium',
          techSavviness: 'comfortable',
          lifestyle: 'thoughtful'
        }
      }
    };

    const setup = quickSetups[industryType as keyof typeof quickSetups];
    if (setup) {
      setSettings(prev => ({ ...prev, ...setup }));
      toast({
        title: "Quick Setup Applied",
        description: `${industryType.toUpperCase()} strategy template has been applied.`
      });
    }
  };

  const handleSettingChange = (key: keyof StrategySettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    
    const tabMapping: Record<string, string> = {
      contentGoal: 'goals',
      messageStyle: 'psychology',
      audienceProfile: 'demographics',
      contentDepth: 'structure',
      communicationStyle: 'structure',
      campaignStrategy: 'structure',
      visualDesign: 'visual'
    };
    
    const affectedTab = tabMapping[key];
    if (affectedTab) {
      setSavedTabs(prev => {
        const newSet = new Set(prev);
        newSet.delete(affectedTab);
        return newSet;
      });
    }
  };

  const handleMessageStyleToggle = (style: string) => {
    setSettings(prev => ({
      ...prev,
      messageStyle: prev.messageStyle.includes(style)
        ? prev.messageStyle.filter(s => s !== style)
        : [...prev.messageStyle, style]
    }));
    
    setSavedTabs(prev => {
      const newSet = new Set(prev);
      newSet.delete('psychology');
      return newSet;
    });
  };

  const handleVisualDesignChange = (visualDesign: any) => {
    setSettings(prev => ({ ...prev, visualDesign }));
    setSavedTabs(prev => {
      const newSet = new Set(prev);
      newSet.delete('visual');
      return newSet;
    });
  };

  const syncWithActivepieces = async () => {
    setIsSyncing(true);
    try {
      const { data, error } = await supabase.functions.invoke('sync-content-strategy', {
        body: {
          customerId: customer.id,
          strategySettings: settings,
          workflowId: customer.activepieces_workflow_id
        }
      });

      if (error) throw error;

      toast({
        title: "Strategy Synced",
        description: "Your content strategy has been updated in the automation system.",
        duration: 5000
      });
    } catch (error: any) {
      console.error('Error syncing with Activepieces:', error);
      toast({
        title: "Sync Failed",
        description: "Failed to sync strategy with automation system. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const saveStrategy = async () => {
    setIsLoading(true);
    try {
      const settingsForDb = {
        contentGoal: settings.contentGoal,
        messageStyle: settings.messageStyle,
        audienceProfile: settings.audienceProfile,
        contentDepth: settings.contentDepth,
        communicationStyle: settings.communicationStyle,
        campaignStrategy: settings.campaignStrategy,
        contentLength: settings.contentLength,
        customPrompt: settings.customPrompt,
        visualDesign: settings.visualDesign
      };

      const { error } = await supabase
        .from('customers')
        .update({
          strategy_settings: settingsForDb,
          updated_at: new Date().toISOString()
        })
        .eq('id', customer.id);

      if (error) throw error;

      toast({
        title: "Strategy Saved",
        description: "Your content strategy has been updated successfully."
      });

      setSavedTabs(new Set(['goals', 'psychology', 'demographics', 'structure', 'visual']));
      
      if (customer.activepieces_workflow_id) {
        await syncWithActivepieces();
      }
      
      onUpdate();
    } catch (error: any) {
      console.error('Error saving strategy:', error);
      toast({
        title: "Save Failed",
        description: error.message || "Failed to save strategy settings.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const resetSettings = () => {
    setSettings(defaultSettings);
    setSavedTabs(new Set());
  };

  return {
    settings,
    setSettings,
    isLoading,
    isSyncing,
    savedTabs,
    handleQuickSetup,
    handleSettingChange,
    handleMessageStyleToggle,
    handleVisualDesignChange,
    syncWithActivepieces,
    saveStrategy,
    resetSettings
  };
};
