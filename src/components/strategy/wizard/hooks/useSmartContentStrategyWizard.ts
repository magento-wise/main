
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Customer } from '@/types/customer';
import { useContentStrategy } from '@/hooks/strategy/useContentStrategy';
import { useWebsiteAnalysis } from './useWebsiteAnalysis';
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
  const [generatedStrategy, setGeneratedStrategy] = useState(defaultStrategy);

  const { saveStrategy } = useContentStrategy(customer, onUpdate);
  const { isAnalyzing, analysisComplete, error, analyzeWebsite, setError } = useWebsiteAnalysis();

  const handleAnalyzeWebsite = async () => {
    const result = await analyzeWebsite(websiteUrl, customer.id);
    
    if (result) {
      console.log('Website analysis result:', result);
      console.log('Brand colors from analysis:', result.brandColors);
      setGeneratedStrategy(result);
      setCurrentStage(2);
    }
  };

  const handleSaveAndContinue = async () => {
    try {
      await saveStrategy();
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

  const handleGoToAdvanced = () => {
    setCurrentStage(3);
  };

  const handleSaveAdvancedSettings = async () => {
    try {
      await saveStrategy();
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
