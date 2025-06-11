
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Customer } from '@/types/customer';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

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

  const extractColorsFromWebsite = async (url: string): Promise<BrandColors> => {
    // Simulate color extraction - in real implementation, this would use a service
    // to analyze the website and extract dominant colors
    try {
      // Mock extracted colors based on common website patterns
      const mockColors = {
        primary: '#2563eb',
        secondary: '#f59e0b',
        accent: '#10b981'
      };
      return mockColors;
    } catch (error) {
      console.error('Color extraction failed:', error);
      return { primary: '#0066CC', secondary: '#FF6600' };
    }
  };

  const analyzeWebsite = async (url: string): Promise<GeneratedStrategy> => {
    // Simulate AI analysis of website - in real implementation, this would
    // use AI to analyze the website content and generate strategy
    await new Promise(resolve => setTimeout(resolve, 3000)); // Simulate analysis time
    
    const extractedColors = await extractColorsFromWebsite(url);
    
    return {
      contentGoals: ['Build authority in your industry', 'Generate qualified leads', 'Increase brand awareness'],
      targetAudience: 'Small business owners and entrepreneurs, aged 30-50, primarily in North America',
      toneStyle: ['Professional', 'Helpful', 'Authoritative'],
      contentTopics: ['Business growth strategies', 'Industry insights', 'Best practices', 'Case studies'],
      callToActions: ['Schedule a consultation', 'Download our guide', 'Start your free trial', 'Contact us today'],
      brandColors: extractedColors,
      visualStyle: 'Clean and professional'
    };
  };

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
      const strategy = await analyzeWebsite(websiteUrl);
      setGeneratedStrategy(strategy);
      setBrandColors(strategy.brandColors);
      setAnalysisComplete(true);
      setCurrentStage(2);
      
      toast({
        title: "Analysis Complete!",
        description: "We've analyzed your website and generated a content strategy.",
      });
    } catch (error) {
      console.error('Website analysis failed:', error);
      setError('Failed to analyze website. Please try again.');
      toast({
        title: "Analysis Failed",
        description: "There was an error analyzing your website. Please try again.",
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
