
import React from 'react';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Save, Loader, SkipForward } from 'lucide-react';

interface NavigationButtonsProps {
  currentStep: number;
  canProceedToNext: () => boolean;
  isLoading: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onFinish: () => void;
}

const NavigationButtons: React.FC<NavigationButtonsProps> = ({
  currentStep,
  canProceedToNext,
  isLoading,
  onPrevious,
  onNext,
  onFinish
}) => {
  const isFirstStep = currentStep === 1;
  const isLastStep = currentStep === 4; // Updated to 4 steps

  return (
    <div className="flex justify-between mt-8 pt-6 border-t border-white/10">
      <Button
        variant="outline"
        onClick={onPrevious}
        disabled={isFirstStep}
        className={`px-6 py-3 focus:ring-2 focus:ring-blue-500 ${
          isFirstStep
            ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed' 
            : 'bg-gray-200 hover:bg-gray-300 text-gray-800 border-gray-300'
        }`}
        aria-label="Go to previous step"
      >
        <ChevronLeft className="w-4 h-4 mr-2" />
        Previous
      </Button>

      <div className="flex space-x-3">
        {!isLastStep && (
          <Button
            variant="outline"
            onClick={onNext}
            className="px-6 py-3 text-white border-white/20 hover:bg-white/10"
            aria-label="Skip this step"
          >
            <SkipForward className="w-4 h-4 mr-2" />
            Skip
          </Button>
        )}

        {!isLastStep ? (
          <Button
            onClick={onNext}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white focus:ring-2 focus:ring-blue-500"
            aria-label="Go to next step"
          >
            Next
            <ChevronRight className="w-4 h-4 ml-2" />
          </Button>
        ) : (
          <Button
            onClick={onFinish}
            disabled={isLoading}
            className={`px-6 py-3 focus:ring-2 focus:ring-green-500 ${
              isLoading
                ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                : 'bg-green-600 hover:bg-green-700 text-white'
            }`}
            aria-label="Complete setup"
          >
            {isLoading ? (
              <>
                <Loader className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Complete Setup
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
};

export default NavigationButtons;
