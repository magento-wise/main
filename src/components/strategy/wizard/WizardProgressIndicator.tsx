
import React from 'react';
import { Users, Target, Settings, Check } from 'lucide-react';

interface WizardProgressIndicatorProps {
  currentStep: number;
}

const steps = [
  { number: 1, title: 'Target Audience', icon: Users },
  { number: 2, title: 'Goals & Pain Points', icon: Target },
  { number: 3, title: 'Tone & Preferences', icon: Settings }
];

const WizardProgressIndicator: React.FC<WizardProgressIndicatorProps> = ({ currentStep }) => {
  return (
    <div className="w-full">
      {/* Progress Bar */}
      <div className="relative mb-8">
        <div className="absolute top-5 left-0 w-full h-0.5 bg-white/20" />
        <div 
          className="absolute top-5 left-0 h-0.5 bg-purple-600 transition-all duration-300"
          style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
        />
        
        {/* Step Indicators */}
        <div className="relative flex justify-between">
          {steps.map((step) => {
            const isCompleted = currentStep > step.number;
            const isCurrent = currentStep === step.number;
            const isUpcoming = currentStep < step.number;

            return (
              <div key={step.number} className="flex flex-col items-center">
                <div className={`
                  w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300
                  ${isCompleted 
                    ? 'bg-purple-600 border-purple-600 text-white' 
                    : isCurrent 
                    ? 'bg-purple-600 border-purple-600 text-white' 
                    : 'bg-white/10 border-white/30 text-white/60'
                  }
                `}>
                  {isCompleted ? (
                    <Check className="w-5 h-5" />
                  ) : (
                    <step.icon className="w-5 h-5" />
                  )}
                </div>
                <div className="mt-2 text-center">
                  <div className={`text-sm font-medium ${
                    isCurrent ? 'text-white' : 'text-white/60'
                  }`}>
                    {step.title}
                  </div>
                  <div className="text-xs text-white/40">
                    Step {step.number}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default WizardProgressIndicator;
