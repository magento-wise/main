
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Customer } from '@/types/customer';
import { useWebsiteAnalysis } from './useWebsiteAnalysis';
import { useStrategyPersistence } from './useStrategyPersistence';
import { GeneratedStrategy, BrandColors } from './types';

export const useSmartContentStrategyWizard = (customer: Customer, onUpdate: () => void) => {
  const navigate = useNavigate();
  const [currentStage, setCurrentStage] = useState(1);
  const [websiteUrl, setWebsiteUrl] = useState('');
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

  const { isAnalyzing, analysisComplete, error, analyzeWebsite, setError } = useWebsiteAnalysis();
  const { handleSaveWithToast } = useStrategyPersistence();

  const handleAnalyzeWebsite = async () => {
    const result = await analyzeWebsite(websiteUrl, customer.id);
    
    if (result) {
      setGeneratedStrategy(result);
      setBrandColors(result.brandColors);
      setCurrentStage(2);
    }
  };

  const handleSaveAndContinue = async () => {
    const success = await handleSaveWithToast(
      generatedStrategy, 
      customer.id, 
      onUpdate,
      "Your content strategy has been saved. Redirecting to dashboard..."
    );

    if (success) {
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
    }
  };

  const handleGoToAdvanced = () => {
    setCurrentStage(3);
  };

  const handleSaveAdvancedSettings = async () => {
    const success = await handleSaveWithToast(
      generatedStrategy, 
      customer.id, 
      onUpdate,
      "Your content strategy has been saved with advanced settings. Redirecting to dashboard..."
    );

    if (success) {
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
    }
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
