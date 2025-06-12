import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Customer } from '@/types/customer';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { AnalysisService } from '@/lib/analysisService';

interface GeneratedStrategy {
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

interface BrandColors {
  primary: string;
  secondary: string;
  accent?: string;
}

export const useSmartContentStrategyWizard = (customer: Customer, onUpdate: () => void) => {
  const navigate = useNavigate();
  const [currentStage, setCurrentStage] = useState(1);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [error, setError] = useState('');
  const [generatedStrategy, setGeneratedStrategy] = useState<GeneratedStrategy>({
    contentGoals: ['Build authority', 'Generate leads'],
    targetAudience: 'Business owners aged 35-55, in the US',
    toneStyle: ['Professional', 'Helpful'],
    contentTopics: ['Productivity', 'Automation', 'Thought leadership'],
    callToActions: ['Schedule a call', 'Download guide', 'Start free trial'],
    brandColors: {
      primary: '#0066CC',
      secondary: '#FF6600'
    },
    visualStyle: 'Professional'
  });
  const [brandColors, setBrandColors] = useState<BrandColors>({
    primary: '#0066CC',
    secondary: '#FF6600'
  });

  const handleAnalyzeWebsite = async () => {
    if (!websiteUrl) {
      setError('Please enter a website URL');
      return;
    }

    // Basic URL validation
    try {
      new URL(websiteUrl);
    } catch {
      setError('Please enter a valid URL');
      return;
    }

    setError('');
    setIsAnalyzing(true);
    
    try {
      console.log('🔍 Starting website analysis for:', websiteUrl);
      
      // Call the AnalysisService to analyze the website
      const result = await AnalysisService.analyzeWebsite(websiteUrl, customer.id);
      
      console.log('✅ Analysis result:', result);

      if (result.success && result.strategy) {
        const strategy = result.strategy;
        
        // Map the API response to our component state
        const mappedStrategy: GeneratedStrategy = {
          contentGoals: strategy.content_goals || ['Build authority', 'Generate leads'],
          targetAudience: strategy.target_audience || 'Business owners and professionals',
          toneStyle: strategy.tone_style || ['Professional', 'Helpful'],
          contentTopics: strategy.content_topics || ['Industry insights', 'Best practices'],
          callToActions: strategy.call_to_actions || ['Contact us', 'Learn more'],
          brandColors: {
            primary: strategy.brand_colors?.primary || '#2563eb',
            secondary: strategy.brand_colors?.secondary || '#f59e0b',
            accent: strategy.brand_colors?.accent
          },
          visualStyle: strategy.visual_style || 'Professional'
        };

        setGeneratedStrategy(mappedStrategy);
        setBrandColors(mappedStrategy.brandColors);
        setAnalysisComplete(true);
        setCurrentStage(2);
        
        toast({
          title: "✨ Analysis Complete!",
          description: `We've analyzed ${result.websiteData?.title || 'your website'} and generated a personalized content strategy.`,
        });
      } else {
        throw new Error('Invalid response from analysis service');
      }
    } catch (error) {
      console.error('❌ Website analysis failed:', error);
      setError('Failed to analyze website. Please check the URL and try again.');
      toast({
        title: "Analysis Failed",
        description: error.message || "There was an error analyzing your website. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveAndContinue = async () => {
    try {
      await saveStrategy(generatedStrategy);
      
      toast({
        title: "🎉 Strategy Saved!",
        description: "Your content strategy has been saved. Redirecting to dashboard...",
      });

      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
    } catch (error) {
      console.error('Error saving strategy:', error);
      toast({
        title: "Save Failed",
        description: "There was an error saving your strategy. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleGoToAdvanced = () => {
    setCurrentStage(3);
  };

  const handleSaveAdvancedSettings = async () => {
    try {
      await saveStrategy(generatedStrategy);
      
      toast({
        title: "🎉 Advanced Settings Saved!",
        description: "Your content strategy has been saved with advanced settings. Redirecting to dashboard...",
      });

      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
    } catch (error) {
      console.error('Error saving advanced settings:', error);
      toast({
        title: "Save Failed",
        description: "There was an error saving your advanced settings. Please try again.",
        variant: "destructive"
      });
    }
  };

  const saveStrategy = async (strategy: GeneratedStrategy) => {
    const strategySettings = {
      contentGoal: strategy.contentGoals[0] || 'brandBuilding',
      messageStyle: strategy.toneStyle,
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
      }
    };

    const { error } = await supabase
      .from('customers')
      .update({
        strategy_settings: strategySettings,
        updated_at: new Date().toISOString()
      })
      .eq('id', customer.id);

    if (error) throw error;
    onUpdate();
  };

  const updateStrategyField = (field: keyof GeneratedStrategy, value: any) => {
    setGeneratedStrategy(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return {
    currentStage,
    websiteUrl,
    isAnalyzing,
    analysisComplete,
    generatedStrategy,
    brandColors,
    error,
    setWebsiteUrl,
    handleAnalyzeWebsite,
    handleSaveAndContinue,
    handleGoToAdvanced,
    handleSaveAdvancedSettings,
    updateStrategyField
  };
};
