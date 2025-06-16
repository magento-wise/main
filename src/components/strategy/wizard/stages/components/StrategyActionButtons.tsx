
import React from 'react';
import { Button } from '@/components/ui/button';
import { BrandColors } from '../types';

interface StrategyActionButtonsProps {
  brandColors: BrandColors;
  onSaveAndContinue: () => void;
  onGoToAdvanced: () => void;
}

const StrategyActionButtons: React.FC<StrategyActionButtonsProps> = ({
  brandColors,
  onSaveAndContinue,
  onGoToAdvanced
}) => {
  return (
    <div className="flex flex-col sm:flex-row gap-4 justify-center max-w-md mx-auto">
      <Button
        onClick={onSaveAndContinue}
        className="flex-1 h-12 text-lg font-semibold"
        style={{ 
          backgroundColor: brandColors.primary,
          borderColor: brandColors.primary 
        }}
      >
        Looks Good – Save & Continue
      </Button>
      <Button
        onClick={onGoToAdvanced}
        variant="outline"
        className="flex-1 h-12 text-lg border-white/20 text-white hover:bg-white/10"
      >
        Go to Advanced Settings
      </Button>
    </div>
  );
};

export default StrategyActionButtons;
