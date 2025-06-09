
import { useState, useEffect } from 'react';
import { WizardFormData, defaultFormData } from '../types/wizardTypes';
import { Customer } from '@/types/customer';
import { useContentStrategy } from '@/hooks/strategy/useContentStrategy';

export const useWizardForm = (customer: Customer, onUpdate: () => void) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<WizardFormData>(defaultFormData);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [autoSaveStatus, setAutoSaveStatus] = useState<string>('');
  const [isCompleted, setIsCompleted] = useState(false);
  
  const { saveStrategy, isLoading } = useContentStrategy(customer, onUpdate);

  // Auto-save functionality
  useEffect(() => {
    const timer = setTimeout(() => {
      if (formData.targetAudience || formData.contentGoals.length > 0) {
        handleAutoSave();
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [formData]);

  const handleAutoSave = async () => {
    setIsAutoSaving(true);
    setAutoSaveStatus('saving');
    
    // Simulate auto-save delay
    setTimeout(() => {
      setIsAutoSaving(false);
      setLastSaved(new Date());
      setAutoSaveStatus('saved');
      
      // Clear the saved status after 2 seconds
      setTimeout(() => {
        setAutoSaveStatus('');
      }, 2000);
    }, 500);
  };

  const updateFormData = (updates: Partial<WizardFormData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  };

  const canProceedToNext = (): boolean => {
    switch (currentStep) {
      case 1:
        return !!(formData.targetAudience && formData.ageRange && formData.primaryLocation);
      case 2:
        return formData.contentGoals.length > 0 && formData.audiencePainPoints.length > 0;
      case 3:
        return !!(formData.contentTone && formData.videoSources.length > 0);
      case 4:
        return true; // MainDashboard doesn't require validation to proceed
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (canProceedToNext() && currentStep < 4) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1 && !isCompleted) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleFinish = async () => {
    // Convert wizard data to strategy settings format
    const strategySettings = {
      contentGoal: formData.contentGoals[0] || 'brandBuilding',
      messageStyle: formData.desiredEmotions,
      audienceProfile: {
        ageGroup: formData.ageRange,
        genderFocus: 'neutral',
        incomeLevel: 'middle',
        education: 'university',
        professionalLevel: 'mid-management',
        companySize: 'small',
        techSavviness: 'comfortable',
        lifestyle: 'balanced'
      },
      contentDepth: 'overview',
      communicationStyle: formData.contentTone.includes('Professional') ? 'formal' : 'conversational',
      campaignStrategy: 'standalone',
      contentLength: 'middle',
      customPrompt: `Target Audience: ${formData.targetAudience}\nGoals: ${formData.contentGoals.join(', ')}\nPain Points: ${formData.audiencePainPoints.join(', ')}\nDesired Achievements: ${formData.desiredAchievements}\nContent Types: ${formData.contentTypes.join(', ')}\nVideo Sources: ${formData.videoSources.join(', ')}\nCTA: ${formData.callToAction}`
    };

    await saveStrategy();
    
    // Mark wizard as completed instead of resetting
    setIsCompleted(true);
    
    // Call onUpdate to refresh parent component
    onUpdate();
  };

  const isFormSubstantiallyComplete = (): boolean => {
    return !!(formData.targetAudience && 
           formData.contentGoals.length > 0 && 
           formData.contentTone);
  };

  return {
    currentStep,
    formData,
    isLoading,
    autoSaveStatus,
    lastSaved,
    isCompleted,
    updateFormData,
    canProceedToNext,
    handleNext,
    handlePrevious,
    handleFinish,
    isFormSubstantiallyComplete
  };
};
