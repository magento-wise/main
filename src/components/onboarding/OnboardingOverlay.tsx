import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useOnboarding } from '@/hooks/useOnboarding';
import OnboardingHeader from './OnboardingHeader';
import OnboardingStepCard from './OnboardingStepCard';
import OnboardingCurrentStep from './OnboardingCurrentStep';
import OnboardingActions from './OnboardingActions';

const OnboardingOverlay = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isOnboarding, currentStep, steps, completeStep, skipOnboarding, goToStep } = useOnboarding();

  if (!isOnboarding) return null;

  const currentStepData = steps[currentStep];
  const progress = (steps.filter(step => step.completed).length / steps.length) * 100;
  const isOnCorrectPage = location.pathname === currentStepData?.route;

  const handleNext = () => {
    if (currentStepData && !isOnCorrectPage) {
      // Navigate to the route and keep the onboarding overlay open
      navigate(currentStepData.route);
    } else if (currentStepData) {
      completeStep(currentStepData.id);
    }
  };

  const handleSkip = () => {
    skipOnboarding();
  };

  const handleStepClick = (index: number) => {
    const step = steps[index];
    if (step) {
      goToStep(index);
      // Immediately navigate to the step's route
      navigate(step.route);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-4xl bg-white/95 backdrop-blur-md border-white/20 max-h-[90vh] overflow-y-auto">
        <CardHeader className="text-center relative">
          <OnboardingHeader 
            progress={progress}
            currentStep={currentStep}
            steps={steps}
            onSkip={handleSkip}
          />
        </CardHeader>

        <CardContent className="space-y-8">
          {/* Steps Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map((step, index) => {
              const isActive = index === currentStep;
              const isCompleted = step.completed;
              
              return (
                <OnboardingStepCard
                  key={step.id}
                  step={step}
                  index={index}
                  isActive={isActive}
                  isCompleted={isCompleted}
                  onClick={handleStepClick}
                />
              );
            })}
          </div>

          {/* Current Step Details */}
          {currentStepData && (
            <OnboardingCurrentStep
              currentStepData={currentStepData}
              currentStep={currentStep}
              isOnCorrectPage={isOnCorrectPage}
              onNext={handleNext}
            />
          )}

          {/* Start Now Button */}
          <div className="flex justify-center mb-6">
            <Button
              onClick={() => navigate('/strategy?wizard=true&step=1')}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold px-8 py-3 text-lg"
            >
              START NOW
            </Button>
          </div>

          {/* Actions */}
          <OnboardingActions 
            progress={progress}
            onSkip={handleSkip}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default OnboardingOverlay;
