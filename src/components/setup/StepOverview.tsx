
import React from 'react';
import { Lock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { steps } from './StepDefinitions';

interface StepOverviewProps {
  currentStep: number;
}

const StepOverview = ({ currentStep }: StepOverviewProps) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
      {steps.map((step) => (
        <Card key={step.number} className={`bg-white/5 backdrop-blur-md border-white/10 ${
          currentStep === step.number ? 'ring-2 ring-blue-500' : ''
        }`}>
          <CardHeader className="pb-3">
            <CardTitle className="text-white text-sm flex items-center">
              <step.icon className="w-4 h-4 mr-2" />
              {step.title}
              {step.number === 2 && <Lock className="w-3 h-3 ml-2 text-yellow-400" />}
            </CardTitle>
            <CardDescription className="text-gray-300 text-xs">
              {step.description}
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-gray-400 text-xs">{step.details}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default StepOverview;
