
import React from 'react';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Save, Loader } from 'lucide-react';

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
  return (
    <div className="flex justify-between mt-8 pt-6 border-t border-white/10">
      <Button
        variant="outline"
        onClick={onPrevious}
        disabled={currentStep === 1}
        className={`px-6 py-3 focus:ring-2 focus:ring-blue-500 ${
          currentStep === 1 
            ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed' 
            : 'bg-gray-200 hover:bg-gray-300 text-gray-800 border-gray-300'
        }`}
        aria-label="Go to previous step"
      >
        <ChevronLeft className="w-4 h-4 mr-2" />
        Previous
      </Button>

      {currentStep < 4 ? (
        <Button
          onClick={onNext}
          disabled={!canProceedToNext()}
          className={`px-6 py-3 focus:ring-2 focus:ring-blue-500 ${
            !canProceedToNext()
              ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-700 text-white'
          }`}
          aria-label="Go to next step"
        >
          Next
          <ChevronRight className="w-4 h-4 ml-2" />
        </Button>
      ) : (
        <Button
          onClick={onFinish}
          disabled={isLoading || !canProceedToNext()}
          className={`px-6 py-3 focus:ring-2 focus:ring-green-500 ${
            isLoading || !canProceedToNext()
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
  );
};

export default NavigationButtons;
