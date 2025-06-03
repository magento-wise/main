
import React from 'react';
import { CheckCircle } from 'lucide-react';
import { steps } from './StepDefinitions';

interface ProgressStepsProps {
  currentStep: number;
}

const ProgressSteps = ({ currentStep }: ProgressStepsProps) => {
  return (
    <div className="flex justify-center mb-8">
      <div className="flex items-center space-x-4">
        {steps.map((step, index) => (
          <div key={step.number} className="flex items-center">
            <div className={`flex items-center justify-center w-12 h-12 rounded-full border-2 ${
              currentStep >= step.number 
                ? 'bg-blue-500 border-blue-500 text-white' 
                : 'border-gray-400 text-gray-400'
            }`}>
              {currentStep > step.number ? (
                <CheckCircle className="w-6 h-6" />
              ) : (
                <step.icon className="w-5 h-5" />
              )}
            </div>
            {index < steps.length - 1 && (
              <div className={`w-16 h-0.5 mx-3 ${
                currentStep > step.number ? 'bg-blue-500' : 'bg-gray-400'
              }`} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProgressSteps;
