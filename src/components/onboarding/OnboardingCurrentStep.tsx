
import React from 'react';
import { Button } from '@/components/ui/button';
import { CheckCircle, ArrowRight } from 'lucide-react';
import { OnboardingStep } from '@/hooks/useOnboarding';

interface OnboardingCurrentStepProps {
  currentStepData: OnboardingStep;
  currentStep: number;
  isOnCorrectPage: boolean;
  onNext: () => void;
}

const OnboardingCurrentStep = ({ currentStepData, currentStep, isOnCorrectPage, onNext }: OnboardingCurrentStepProps) => {
  return (
    <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-8 rounded-xl border border-purple-100">
      <div className="max-w-3xl">
        <h3 className="text-xl font-bold text-gray-900 mb-3 flex items-center">
          <span className="w-8 h-8 bg-purple-500 text-white rounded-full flex items-center justify-center text-sm font-bold mr-3">
            {currentStep + 1}
          </span>
          {currentStepData.title}
        </h3>
        
        <p className="text-gray-700 mb-6 text-base leading-relaxed">
          {currentStepData.helpText}
        </p>
        
        <div className="mb-6">
          <h4 className="font-semibold text-gray-800 mb-3">What you'll get:</h4>
          <ul className="space-y-2">
            {currentStepData.benefits.map((benefit, index) => (
              <li key={index} className="flex items-start text-gray-600">
                <CheckCircle className="w-4 h-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                <span className="text-sm">{benefit}</span>
              </li>
            ))}
          </ul>
        </div>
        
        {!isOnCorrectPage ? (
          <Button 
            onClick={onNext}
            size="lg"
            className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white px-8 py-3 text-base font-semibold"
          >
            Start {currentStepData.title} <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        ) : (
          <div className="flex items-center space-x-4 p-4 bg-green-50 rounded-lg border border-green-200">
            <CheckCircle className="w-6 h-6 text-green-500 flex-shrink-0" />
            <div>
              <span className="text-green-700 font-semibold">
                Perfect! You're on the right page.
              </span>
              <p className="text-green-600 text-sm mt-1">
                Complete the setup on this page to continue to the next step.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OnboardingCurrentStep;
