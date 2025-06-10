
import React from 'react';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface WizardNavigationProps {
  currentStep: number;
  isLoading: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onFinish: () => void;
  onSkip: () => void;
}

const WizardNavigation: React.FC<WizardNavigationProps> = ({
  currentStep,
  isLoading,
  onPrevious,
  onNext,
  onFinish,
  onSkip
}) => {
  if (currentStep === 5) {
    return null; // Summary step handles its own navigation
  }

  return (
    <div className="flex justify-between items-center pt-6 border-t border-white/10">
      <div className="flex items-center space-x-4">
        {currentStep > 1 && (
          <Button
            variant="outline"
            onClick={onPrevious}
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Previous
          </Button>
        )}
        
        <Button
          variant="ghost"
          onClick={onSkip}
          className="text-gray-400 hover:text-white"
        >
          Skip this step
        </Button>
      </div>

      <Button
        onClick={currentStep === 4 ? onFinish : onNext}
        disabled={isLoading}
        className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-8"
      >
        {isLoading ? (
          <>
            <div className="w-4 h-4 mr-2 animate-spin border-2 border-white border-t-transparent rounded-full" />
            Saving...
          </>
        ) : currentStep === 4 ? (
          'Finish Setup'
        ) : (
          <>
            Next: {currentStep === 1 ? 'What Are Your Goals?' : 
                   currentStep === 2 ? 'Your Style' :
                   currentStep === 3 ? 'Publishing Plan' : 'Summary'}
            <ArrowRight className="w-4 h-4 ml-2" />
          </>
        )}
      </Button>
    </div>
  );
};

export default WizardNavigation;
