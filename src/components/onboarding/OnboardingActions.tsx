
import React from 'react';
import { Button } from '@/components/ui/button';

interface OnboardingActionsProps {
  progress: number;
  onSkip: () => void;
}

const OnboardingActions = ({ progress, onSkip }: OnboardingActionsProps) => {
  return (
    <div className="flex justify-between items-center pt-6 border-t border-gray-200">
      <Button variant="outline" onClick={onSkip} className="text-gray-600">
        Skip Setup for Now
      </Button>
      
      <div className="text-sm text-gray-500 text-center">
        <p>Need help? Check our <span className="text-purple-600 hover:underline cursor-pointer">documentation</span> or <span className="text-purple-600 hover:underline cursor-pointer">contact support</span></p>
      </div>
      
      <div className="text-sm text-gray-400">
        {progress.toFixed(0)}% Complete
      </div>
    </div>
  );
};

export default OnboardingActions;
