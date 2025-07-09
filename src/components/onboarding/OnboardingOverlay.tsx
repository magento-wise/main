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
    <div className="fixed inset-0 bg-gradient-to-br from-blue-600 to-blue-800 z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-4xl bg-white shadow-2xl border-0 h-[90vh] max-h-[600px] min-h-[400px] rounded-2xl flex flex-col">
        <CardHeader className="text-center relative flex-shrink-0 pb-4">
          <OnboardingHeader 
            progress={progress}
            currentStep={currentStep}
            steps={steps}
            onSkip={handleSkip}
          />
        </CardHeader>

        <CardContent className="flex-1 flex flex-col min-h-0 px-6 pb-0">
          {/* Scrollable Content Area */}
          <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
            <div className="text-center py-4 min-h-full flex flex-col justify-center">
              {currentStep === 0 && (
                <div className="space-y-6">
                  <div className="mx-auto w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center mb-6">
                    <span className="text-2xl">🚀</span>
                  </div>
                   <div className="space-y-4">
                     {steps[0].benefits.map((benefit, index) => (
                       <div key={index} className="flex items-center justify-center text-green-600 font-medium">
                         <span className="mr-2">✓</span>
                         {benefit}
                       </div>
                     ))}
                   </div>
                </div>
              )}

              {currentStep > 0 && currentStep <= 4 && (
                <div className="space-y-6">
                  <div className="mx-auto w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center mb-6">
                    <span className="text-2xl">
                      {currentStep === 1 ? '🌐' : currentStep === 2 ? '🔍' : currentStep === 3 ? '📋' : '🚀'}
                    </span>
                  </div>
                  <div className="max-w-2xl mx-auto">
                    <h3 className="text-xl font-bold text-gray-900 mb-4">
                      {steps[currentStep]?.title}
                    </h3>
                    <p className="text-gray-600 mb-6 leading-relaxed">
                      {steps[currentStep]?.helpText}
                    </p>
                    <div className="bg-blue-50 p-6 rounded-xl mb-6">
                      <h4 className="font-semibold text-gray-800 mb-3">What you'll get:</h4>
                      <ul className="space-y-2">
                        {steps[currentStep]?.benefits.map((benefit, index) => (
                          <li key={index} className="flex items-start text-gray-600">
                            <span className="text-green-500 mr-2 mt-0.5">✓</span>
                            <span className="text-sm">{benefit}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {currentStep === 5 && (
                <div className="space-y-6">
                  <div className="mx-auto w-20 h-20 bg-gradient-to-br from-green-500 to-blue-500 rounded-full flex items-center justify-center mb-6">
                    <span className="text-2xl">🎉</span>
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">
                    You're Ready to Dominate Your Niche!
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto mb-8">
                    <div className="flex items-center text-green-600 font-medium">
                      <span className="mr-2">✓</span>
                      AI finds perfect content sources
                    </div>
                    <div className="flex items-center text-green-600 font-medium">
                      <span className="mr-2">✓</span>
                      Automatic article generation
                    </div>
                    <div className="flex items-center text-green-600 font-medium">
                      <span className="mr-2">✓</span>
                      SEO-optimized publishing
                    </div>
                    <div className="flex items-center text-green-600 font-medium">
                      <span className="mr-2">✓</span>
                      Build authority while you sleep
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Fixed Button Area */}
          <div className="flex-shrink-0 border-t border-gray-100 pt-6 pb-6 bg-white">
            {currentStep === 0 && (
              <div className="text-center space-y-4">
                <Button
                  onClick={() => {
                    console.log('Moving to next step from intro');
                    goToStep(1);
                  }}
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold px-8 py-3 text-lg rounded-xl"
                >
                  Next
                </Button>
                <button
                  onClick={handleSkip}
                  className="text-sm text-gray-500 hover:text-gray-700 underline block mx-auto"
                >
                  Skip Intro
                </button>
              </div>
            )}

            {currentStep > 0 && currentStep <= 4 && (
              <div className="flex gap-4 justify-center">
                <Button
                  onClick={() => {
                    console.log('Moving to next step from step', currentStep);
                    if (currentStep === 4) {
                      // Last step, go to completion
                      goToStep(5);
                    } else {
                      // Move to next step
                      goToStep(currentStep + 1);
                    }
                  }}
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold px-8 py-3 rounded-xl"
                >
                  Next
                </Button>
                {currentStep > 1 && (
                  <Button
                    onClick={() => goToStep(currentStep - 1)}
                    variant="outline"
                    className="px-6 py-3 rounded-xl"
                  >
                    Back
                  </Button>
                )}
              </div>
            )}

            {currentStep === 5 && (
              <div className="flex gap-4 justify-center">
                <Button
                  onClick={() => {
                    console.log('Button clicked - completing onboarding and navigating to dashboard');
                    // Complete onboarding (this will activate automation)
                    skipOnboarding();
                    // Navigate to dashboard after onboarding completion
                    setTimeout(() => {
                      navigate('/dashboard');
                    }, 100);
                  }}
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold px-8 py-3 text-lg rounded-xl"
                >
                  Go to Dashboard
                </Button>
                <Button
                  variant="outline"
                  className="px-6 py-3 rounded-xl"
                >
                  Watch 2-Minute Demo
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default OnboardingOverlay;
