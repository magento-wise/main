
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  route: string;
  completed: boolean;
}

export const useOnboarding = () => {
  const { user } = useAuth();
  const [isOnboarding, setIsOnboarding] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [steps, setSteps] = useState<OnboardingStep[]>([
    {
      id: 'strategy',
      title: 'Content Strategy & Voice',
      description: 'Configure your content goals, audience targeting, and brand voice',
      route: '/strategy',
      completed: false
    },
    {
      id: 'channels',
      title: 'YouTube Channels',
      description: 'Add your YouTube channels for automated content generation',
      route: '/channels',
      completed: false
    },
    {
      id: 'settings',
      title: 'Publishing Settings',
      description: 'Configure your WordPress connection and publishing preferences',
      route: '/settings',
      completed: false
    }
  ]);

  useEffect(() => {
    if (user) {
      checkOnboardingStatus();
    }
  }, [user]);

  const checkOnboardingStatus = async () => {
    try {
      const { data: customer } = await supabase
        .from('customers')
        .select('strategy_settings, wordpress_url')
        .eq('user_id', user?.id)
        .single();

      // For now, we'll show onboarding if the user doesn't have strategy settings
      // You can adjust this logic based on your needs
      if (customer && (!customer.strategy_settings || Object.keys(customer.strategy_settings).length === 0)) {
        setIsOnboarding(true);
        
        // Check which steps are completed
        const updatedSteps = steps.map(step => ({
          ...step,
          completed: getStepCompletionStatus(step.id, customer)
        }));
        
        setSteps(updatedSteps);
        
        // Find first incomplete step
        const firstIncomplete = updatedSteps.findIndex(step => !step.completed);
        setCurrentStep(firstIncomplete >= 0 ? firstIncomplete : 0);
      }
    } catch (error) {
      console.error('Error checking onboarding status:', error);
      // If there's an error (like user not found), show onboarding
      setIsOnboarding(true);
    }
  };

  const getStepCompletionStatus = (stepId: string, customer: any) => {
    switch (stepId) {
      case 'strategy':
        return customer.strategy_settings && Object.keys(customer.strategy_settings).length > 0;
      case 'channels':
        // We'll check this when we have channel data
        return false;
      case 'settings':
        return customer.wordpress_url && customer.wordpress_url.length > 0;
      default:
        return false;
    }
  };

  const completeStep = async (stepId: string) => {
    const updatedSteps = steps.map(step => 
      step.id === stepId ? { ...step, completed: true } : step
    );
    setSteps(updatedSteps);

    // Move to next step if there is one
    const nextIncomplete = updatedSteps.findIndex(step => !step.completed);
    if (nextIncomplete >= 0) {
      setCurrentStep(nextIncomplete);
    } else {
      // All steps completed, mark onboarding as done
      await completeOnboarding();
    }
  };

  const completeOnboarding = async () => {
    try {
      // For now, we'll just hide the onboarding overlay
      // You can add a custom field to track onboarding completion later
      setIsOnboarding(false);
    } catch (error) {
      console.error('Error completing onboarding:', error);
    }
  };

  const skipOnboarding = async () => {
    await completeOnboarding();
  };

  const goToStep = (stepIndex: number) => {
    setCurrentStep(stepIndex);
  };

  return {
    isOnboarding,
    currentStep,
    steps,
    completeStep,
    skipOnboarding,
    goToStep
  };
};
