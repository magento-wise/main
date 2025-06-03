
import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight, Lock } from 'lucide-react';
import { steps } from './StepDefinitions';
import PersonalInfoStep from './PersonalInfoStep';
import WordPressSetupStep from './WordPressSetupStep';
import YouTubeIntegrationStep from './YouTubeIntegrationStep';
import { SetupData } from '@/hooks/useSetupForm';

interface SetupCardProps {
  currentStep: number;
  setCurrentStep: (step: number) => void;
  setupData: SetupData;
  isSubmitting: boolean;
  onInputChange: (field: string, value: string) => void;
  onNext: () => void;
  onComplete: () => void;
}

const SetupCard = ({
  currentStep,
  setCurrentStep,
  setupData,
  isSubmitting,
  onInputChange,
  onNext,
  onComplete
}: SetupCardProps) => {
  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <PersonalInfoStep
            setupData={setupData}
            onInputChange={onInputChange}
          />
        );
      case 2:
        return (
          <WordPressSetupStep
            setupData={setupData}
            onInputChange={onInputChange}
          />
        );
      case 3:
        return (
          <YouTubeIntegrationStep
            setupData={setupData}
            onInputChange={onInputChange}
          />
        );
      default:
        return null;
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl font-bold text-white flex items-center justify-center">
          {React.createElement(steps[currentStep - 1].icon, { className: "w-6 h-6 mr-2" })}
          {steps[currentStep - 1].title}
          {currentStep === 2 && <Lock className="w-5 h-5 ml-2 text-yellow-400" />}
        </CardTitle>
        <CardDescription className="text-gray-300">
          {steps[currentStep - 1].description}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {renderStepContent()}

        {/* Navigation Buttons */}
        <div className="flex justify-between mt-8">
          <Button
            onClick={() => setCurrentStep(currentStep - 1)}
            disabled={currentStep === 1}
            variant="outline"
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            Previous
          </Button>
          
          {currentStep < 3 ? (
            <Button
              onClick={onNext}
              className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold"
            >
              Next <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          ) : (
            <Button
              onClick={onComplete}
              disabled={isSubmitting}
              className="bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white font-semibold"
            >
              {isSubmitting ? "Setting up..." : "Complete Setup"}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default SetupCard;
