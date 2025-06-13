
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Customer } from '@/types/customer';
import { useContentStrategy } from '@/hooks/strategy/useContentStrategy';
import { toast } from '@/hooks/use-toast';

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
  const [currentStage, setCurrentStage] = useState(1);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [generatedStrategy, setGeneratedStrategy] = useState(defaultStrategy);
  const [brandColors, setBrandColors] = useState({ primary: '#0066CC', secondary: '#FF6600' });
  const [error, setError] = useState('');

  const { saveStrategy } = useContentStrategy(customer, onUpdate);

  const validateUrl = (url: string) => {
    if (!url) {
      return 'Website URL is required';
    }
    
    try {
      const urlObj = new URL(url.startsWith('http') ? url : `https://${url}`);
      return urlObj.protocol === 'http:' || urlObj.protocol === 'https:' ? '' : 'Invalid URL format';
    } catch {
      return 'Invalid URL format';
    }
  };

  const handleAnalyzeWebsite = async () => {
    const urlError = validateUrl(websiteUrl);
    if (urlError) {
      setError(urlError);
      return;
    }

    setError('');
    setIsAnalyzing(true);
    
    try {
      // Simulate website analysis
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock generated strategy
      const mockStrategy = {
        targetAudience: 'Small business owners looking to grow their online presence',
        contentGoals: ['Increase brand awareness', 'Generate leads', 'Build thought leadership'],
        toneStyle: ['Professional', 'Approachable', 'Informative'],
        contentTopics: ['Digital marketing', 'Business growth', 'Industry trends'],
        callToActions: ['Contact us', 'Learn more', 'Get started'],
        brandColors: {
          primary: '#0066CC',
          secondary: '#FF6600'
        },
        visualStyle: 'Professional yet approachable'
      };

      setGeneratedStrategy(mockStrategy);
      setAnalysisComplete(true);
      setCurrentStage(2);
      
      toast({
        title: "Analysis Complete! 🎉",
        description: "We've analyzed your website and generated a personalized content strategy.",
      });

    } catch (error) {
      console.error('Error analyzing website:', error);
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
      await saveStrategy();
      onUpdate();

      toast({
        title: "🎉 Strategy Saved!",
        description: "Your content strategy has been saved successfully.",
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

  const handleGoToAdvanced = () => {
    setCurrentStage(3);
  };

  const handleSaveAdvancedSettings = async () => {
    try {
      await saveStrategy();
      onUpdate();

      toast({
        title: "🎉 Advanced Settings Saved!",
        description: "Your advanced content strategy settings have been saved.",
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
    setGeneratedStrategy((prev: any) => ({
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
    setWebsiteUrl,
    handleAnalyzeWebsite,
    handleSaveAndContinue,
    handleGoToAdvanced,
    handleSaveAdvancedSettings,
    updateStrategyField,
    error,
    setCurrentStage
  };
};
