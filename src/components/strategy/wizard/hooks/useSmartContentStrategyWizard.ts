import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Customer } from '@/types/customer';
import { useContentStrategy, StrategySettings } from '@/hooks/strategy/useContentStrategy';
import { useWebsiteAnalysis } from './useWebsiteAnalysis';
import { toast } from '@/hooks/use-toast';
import { defaultSections } from '@/hooks/strategy/types';

const defaultStrategy = {
  contentGoals: [],
  targetAudience: '',
  toneStyle: [],
  contentTopics: [],
  callToActions: [],
  brandColors: {
    primary: '#0066CC',
    secondary: '#FF6600'
  },
  visualStyle: 'Professional'
};

export const useSmartContentStrategyWizard = (customer: Customer, onUpdate: () => void) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const stepFromUrl = searchParams.get('step');
  
  const [currentStage, setCurrentStage] = useState(1);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [generatedStrategy, setGeneratedStrategy] = useState(defaultStrategy);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Force stage 1 if coming from onboarding
  useEffect(() => {
    if (stepFromUrl === '1') {
      setCurrentStage(1);
      setWebsiteUrl('');
      setGeneratedStrategy(defaultStrategy);
      setHasUnsavedChanges(false);
    }
  }, [stepFromUrl]);

  const { saveStrategy, setSettings } = useContentStrategy(customer, onUpdate);
  const { isAnalyzing, analysisComplete, error, analyzeWebsite, setError } = useWebsiteAnalysis();

  const handleAnalyzeWebsite = async () => {
    const result = await analyzeWebsite(websiteUrl, customer.id);
    
    if (result) {
      console.log('Website analysis result:', result);
      console.log('Brand colors from analysis:', result.brandColors);
      setGeneratedStrategy(result);
      setHasUnsavedChanges(true);
      setCurrentStage(2);
    }
  };

  const saveCurrentStrategy = async () => {
    try {
      // Convert strategy to the format expected by the database with proper typing
      const strategySettings: StrategySettings = {
        contentGoal: generatedStrategy.contentGoals[0] || 'brandBuilding',
        messageStyle: Array.isArray(generatedStrategy.toneStyle) ? generatedStrategy.toneStyle : ['authoritative'],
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
        customPrompt: generatedStrategy.contentTopics.join(', '),
        visualDesign: {
          brand_color_1: generatedStrategy.brandColors.primary,
          brand_color_2: generatedStrategy.brandColors.secondary,
          brand_color_3: (generatedStrategy.brandColors as any).accent || '',
          brand_color_4: '',
          brand_color_usage: 'Primary for headers, secondary for accents',
          design_style: generatedStrategy.visualStyle,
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

      // Update the settings in the hook
      setSettings(strategySettings);
      
      // Save the strategy
      await saveStrategy();
      setHasUnsavedChanges(false);
      console.log('Strategy saved successfully');
    } catch (error) {
      console.error('Error saving strategy:', error);
      // Don't throw error to prevent blocking navigation
    }
  };

  const handleStageNavigation = async (targetStage: number) => {
    console.log(`Attempting to navigate to stage ${targetStage}`);
    console.log(`Current stage: ${currentStage}`);
    
    // Save current strategy before navigating if there are unsaved changes
    if (hasUnsavedChanges && currentStage >= 2) {
      console.log('Saving strategy before navigation...');
      await saveCurrentStrategy();
    }
    
    // Allow free navigation between all stages
    if (targetStage >= 1 && targetStage <= 3) {
      console.log(`Navigating to stage ${targetStage}`);
      setCurrentStage(targetStage);
    }
  };

  const handleSaveAndContinue = async () => {
    try {
      await saveCurrentStrategy();
      onUpdate();

      toast({
        title: "🎉 Strategy Saved!",
        description: "Your AI-generated content strategy has been saved successfully.",
      });

      setTimeout(() => {
        navigate('/dashboard');
      }, 1500);

    } catch (error) {
      console.error('Error saving strategy:', error);
      toast({
        title: "Save Failed",
        description: "There was an error saving your strategy. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleGoToAdvanced = async () => {
    // Save before going to advanced settings
    if (hasUnsavedChanges) {
      await saveCurrentStrategy();
    }
    setCurrentStage(3);
  };

  const handleSaveAdvancedSettings = async () => {
    try {
      await saveCurrentStrategy();
      onUpdate();

      toast({
        title: "🎉 Advanced Settings Saved!",
        description: "Your advanced AI content strategy settings have been saved.",
      });

      setTimeout(() => {
        navigate('/dashboard');
      }, 1500);

    } catch (error) {
      console.error('Error saving advanced settings:', error);
      toast({
        title: "Save Failed",
        description: "There was an error saving your settings. Please try again.",
        variant: "destructive"
      });
    }
  };

  const updateStrategyField = (field: string, value: any) => {
    console.log('Updating strategy field:', field, 'with value:', value);
    setGeneratedStrategy((prev: any) => {
      const updated = {
        ...prev,
        [field]: value
      };
      console.log('Updated strategy:', updated);
      return updated;
    });
    setHasUnsavedChanges(true);
  };

  // Always use brandColors from generatedStrategy to ensure consistency
  const activeBrandColors = generatedStrategy.brandColors || defaultStrategy.brandColors;
  
  console.log('Current generatedStrategy.brandColors:', generatedStrategy.brandColors);
  console.log('Active brand colors:', activeBrandColors);

  return {
    currentStage,
    websiteUrl,
    isAnalyzing,
    analysisComplete,
    generatedStrategy,
    brandColors: activeBrandColors,
    hasUnsavedChanges,
    setWebsiteUrl,
    handleAnalyzeWebsite,
    handleSaveAndContinue,
    handleGoToAdvanced,
    handleSaveAdvancedSettings,
    updateStrategyField,
    error,
    setCurrentStage: handleStageNavigation
  };
};
