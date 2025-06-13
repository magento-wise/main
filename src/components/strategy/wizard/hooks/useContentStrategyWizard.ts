
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Customer } from '@/types/customer';
import { useContentStrategy } from '@/hooks/strategy/useContentStrategy';
import { toast } from '@/hooks/use-toast';
import { WizardFormData, defaultFormData } from '../types/wizardTypes';

export const useContentStrategyWizard = (customer: Customer, onUpdate: () => void) => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<WizardFormData>(defaultFormData);
  const [isLoading, setIsLoading] = useState(false);

  const { saveStrategy } = useContentStrategy(customer, onUpdate);

  const totalSteps = 5;

  const updateFormData = (field: keyof WizardFormData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Allow free movement between steps without validation
  const handleNext = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    }
  };

  // Allow direct navigation to any step
  const handleStepNavigation = (step: number) => {
    if (step >= 1 && step <= totalSteps) {
      setCurrentStep(step);
    }
  };

  const handleFinish = async () => {
    setIsLoading(true);
    try {
      await saveStrategy();
      onUpdate();

      toast({
        title: "🎉 Strategy Complete!",
        description: "Your content strategy has been saved. Redirecting to your dashboard...",
      });

      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);

    } catch (error) {
      console.error('Error saving strategy:', error);
      toast({
        title: "Setup Failed",
        description: "There was an error saving your strategy. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = () => {
    if (currentStep < totalSteps) {
      handleNext();
    } else {
      handleFinish();
    }
  };

  return {
    currentStep,
    totalSteps,
    formData,
    isLoading,
    updateFormData,
    handleNext,
    handlePrevious,
    handleFinish,
    handleSkip,
    setCurrentStep,
    handleStepNavigation
  };
};
