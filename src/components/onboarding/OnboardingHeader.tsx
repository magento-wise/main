
import React from 'react';
import { Button } from '@/components/ui/button';
import { CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { X, Sparkles } from 'lucide-react';
import { OnboardingStep } from '@/hooks/useOnboarding';

interface OnboardingHeaderProps {
  progress: number;
  currentStep: number;
  steps: OnboardingStep[];
  onSkip: () => void;
}

const OnboardingHeader = ({ progress, currentStep, steps, onSkip }: OnboardingHeaderProps) => {
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={onSkip}
        className="absolute right-2 top-2 text-gray-500 hover:text-gray-700"
      >
        <X className="w-4 h-4" />
      </Button>
      
      <div className="flex items-center justify-center mb-4">
        <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-500 rounded-xl flex items-center justify-center">
          <Sparkles className="w-8 h-8 text-white" />
        </div>
      </div>
      
      <CardTitle className="text-3xl font-bold text-gray-900 mb-2">
        {steps[currentStep]?.title || 'Welcome to AuthorityRank!'}
      </CardTitle>
      <CardDescription className="text-gray-600 text-lg">
        {steps[currentStep]?.description || 'Let\'s get you set up in just 5 minutes to start generating amazing content'}
      </CardDescription>
      
      <div className="mt-6">
        <Progress value={progress} className="w-full h-3 bg-blue-100" />
        <p className="text-sm text-gray-500 mt-2">
          Step {currentStep + 1} of {steps.length} • {steps[currentStep]?.estimatedTime}
        </p>
      </div>
    </>
  );
};

export default OnboardingHeader;
