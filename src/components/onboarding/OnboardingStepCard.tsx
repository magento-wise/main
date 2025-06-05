
import React from 'react';
import { CheckCircle, Target, Youtube, Settings, Clock } from 'lucide-react';
import { OnboardingStep } from '@/hooks/useOnboarding';

const stepIcons = {
  strategy: Target,
  channels: Youtube,
  settings: Settings
};

interface OnboardingStepCardProps {
  step: OnboardingStep;
  index: number;
  isActive: boolean;
  isCompleted: boolean;
  onClick: (index: number) => void;
}

const OnboardingStepCard = ({ step, index, isActive, isCompleted, onClick }: OnboardingStepCardProps) => {
  const IconComponent = stepIcons[step.id as keyof typeof stepIcons];
  
  return (
    <div
      className={`p-5 rounded-xl border-2 transition-all cursor-pointer ${
        isActive 
          ? 'border-purple-500 bg-purple-50 shadow-lg transform scale-105' 
          : isCompleted 
            ? 'border-green-500 bg-green-50'
            : 'border-gray-200 bg-gray-50 hover:border-gray-300'
      }`}
      onClick={() => onClick(index)}
    >
      <div className="space-y-3">
        <div className="flex items-center space-x-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
            isCompleted 
              ? 'bg-green-500 text-white'
              : isActive 
                ? 'bg-purple-500 text-white'
                : 'bg-gray-300 text-gray-600'
          }`}>
            {isCompleted ? (
              <CheckCircle className="w-5 h-5" />
            ) : (
              <IconComponent className="w-5 h-5" />
            )}
          </div>
          <div className="flex-1">
            <h3 className={`font-semibold text-sm ${
              isActive ? 'text-purple-700' : isCompleted ? 'text-green-700' : 'text-gray-700'
            }`}>
              {step.title}
            </h3>
            <div className="flex items-center text-xs text-gray-500 mt-1">
              <Clock className="w-3 h-3 mr-1" />
              {step.estimatedTime}
            </div>
          </div>
        </div>
        <p className="text-xs text-gray-600 leading-relaxed">
          {step.description}
        </p>
      </div>
    </div>
  );
};

export default OnboardingStepCard;
