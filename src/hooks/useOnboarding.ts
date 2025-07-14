import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  route: string;
  completed: boolean;
  helpText: string;
  benefits: string[];
  estimatedTime: string;
}

export const useOnboarding = () => {
  const { user } = useAuth();
  const [isOnboarding, setIsOnboarding] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [steps, setSteps] = useState<OnboardingStep[]>([
    {
      id: 'intro',
      title: 'Welcome to AuthorityRank!',
      description: 'Transform any business website into an automated content machine in just 5 minutes.',
      route: '/onboarding',
      completed: false,
      helpText: 'We\'re excited to help you become the authority in your niche. Here\'s how we\'ll work together step by step.',
      benefits: [
        '✓ Used by 5,000+ businesses',
        '✓ SOC 2 Compliant security',
        '✓ 30-day money-back guarantee'
      ],
      estimatedTime: '5 minutes total'
    },
    {
      id: 'website',
      title: 'Analyze Your Business',
      description: 'Enter your website URL and we\'ll analyze your industry, target audience, and content opportunities using advanced AI.',
      route: '/channel-recommendations-new',
      completed: false,
      helpText: 'Provide your business website URL so we can analyze your industry, products, and audience using advanced AI.',
      benefits: [
        'AI analyzes your industry and target audience',
        'Identifies content opportunities specific to your niche',
        'You\'ll receive 10 perfectly matched YouTube channels for your niche'
      ],
      estimatedTime: '2 minutes'
    },
    {
      id: 'channels',
      title: 'Choose Your Content Sources',
      description: 'Review AI-curated YouTube channels aligned perfectly with your business. Each channel is scored for authority and relevance.',
      route: '/channels',
      completed: false,
      helpText: 'Review AI-curated YouTube channels aligned perfectly with your business. Each channel is scored for authority and relevance.',
      benefits: [
        'Perfectly matched channels for your industry',
        'Authority and relevance scoring for each channel',
        'Examples: Marketing agencies get HubSpot, Neil Patel, and industry-specific channels'
      ],
      estimatedTime: '1 minute'
    },
    {
      id: 'strategy',
      title: 'Set Your Content Strategy',
      description: 'Choose your publishing frequency and preferred content style. Our AI will generate SEO-optimized articles automatically.',
      route: '/strategy',
      completed: false,
      helpText: 'Choose your publishing frequency and preferred content style. Our AI will generate SEO-optimized articles automatically.',
      benefits: [
        'Select 5, 10, or 20 articles per month – all automated',
        'SEO-optimized for maximum organic reach',
        'Content style matches your brand voice'
      ],
      estimatedTime: '1 minute'
    },
    {
      id: 'launch',
      title: 'Connect & Launch',
      description: 'Connect your website and watch high-quality articles publish automatically to boost your authority and organic reach.',
      route: '/settings',
      completed: false,
      helpText: 'Connect your website and watch high-quality articles publish automatically to boost your authority and organic reach.',
      benefits: [
        'Automatic article publishing to your website',
        'Your first article will be ready within 24 hours',
        'Build authority while you sleep'
      ],
      estimatedTime: '1 minute'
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
        .select('strategy_settings, wordpress_url, welcome_popup_seen, website_analysis_data')
        .eq('user_id', user?.id)
        .maybeSingle();

      // Don't show onboarding if user has already seen the welcome popup
      if (customer?.welcome_popup_seen) {
        setIsOnboarding(false);
        return;
      }

      // Show onboarding for new users or users who haven't completed setup
      if (!customer || !customer.strategy_settings || 
          (customer.strategy_settings && typeof customer.strategy_settings === 'object' && 
           Object.keys(customer.strategy_settings).length === 0)) {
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
      // If there's an error (like user not found), show onboarding for new users
      setIsOnboarding(true);
      
      // Set up default steps for new users
      const defaultSteps = steps.map(step => ({
        ...step,
        completed: false
      }));
      setSteps(defaultSteps);
      setCurrentStep(0); // Start with first step (Intro)
    }
  };

  const getStepCompletionStatus = (stepId: string, customer: any) => {
    switch (stepId) {
      case 'intro':
        return true; // Intro is always completed once viewed
      case 'website':
        return customer?.website_analysis_data && 
               typeof customer.website_analysis_data === 'object' && 
               Object.keys(customer.website_analysis_data).length > 0;
      case 'channels':
        // We'll check this when we have channel data
        return false;
      case 'strategy':
        return customer?.strategy_settings && 
               typeof customer.strategy_settings === 'object' && 
               Object.keys(customer.strategy_settings).length > 0;
      case 'launch':
        return customer?.wordpress_url && customer.wordpress_url.length > 0;
      default:
        return false;
    }
  };

  const completeStep = async (stepId: string) => {
    const updatedSteps = steps.map(step => 
      step.id === stepId ? { ...step, completed: true } : step
    );
    setSteps(updatedSteps);

    // Check if this was the last step
    const currentStepIndex = steps.findIndex(step => step.id === stepId);
    if (currentStepIndex === steps.length - 1) {
      // Show completion screen by going to a special completion step
      setCurrentStep(steps.length);
    } else {
      // Move to next step
      setCurrentStep(currentStepIndex + 1);
    }
  };

  const completeOnboarding = async () => {
    try {
      // Mark welcome popup as seen and activate automation in the database
      if (user) {
        const { error } = await supabase
          .from('customers')
          .update({ 
            welcome_popup_seen: true,
            automation_status: 'active'
          })
          .eq('user_id', user.id);

        if (error) {
          console.error('Error marking welcome popup as seen:', error);
        }
      }
      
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

  const startOnboarding = () => {
    setIsOnboarding(true);
    setCurrentStep(0);
    // Reset all steps to incomplete
    const resetSteps = steps.map(step => ({
      ...step,
      completed: false
    }));
    setSteps(resetSteps);
  };

  return {
    isOnboarding,
    currentStep,
    steps,
    completeStep,
    skipOnboarding,
    goToStep,
    startOnboarding
  };
};
