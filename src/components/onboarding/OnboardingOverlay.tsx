
import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { X, ArrowRight, CheckCircle, Target, Youtube, Settings } from 'lucide-react';
import { useOnboarding } from '@/hooks/useOnboarding';

const stepIcons = {
  strategy: Target,
  channels: Youtube,
  settings: Settings
};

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
      navigate(currentStepData.route);
    } else if (currentStepData) {
      completeStep(currentStepData.id);
    }
  };

  const handleSkip = () => {
    skipOnboarding();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl bg-white/95 backdrop-blur-md border-white/20">
        <CardHeader className="text-center relative">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSkip}
            className="absolute right-2 top-2 text-gray-500 hover:text-gray-700"
          >
            <X className="w-4 h-4" />
          </Button>
          
          <div className="flex items-center justify-center mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
              <Target className="w-6 h-6 text-white" />
            </div>
          </div>
          
          <CardTitle className="text-2xl font-bold text-gray-900">
            Welcome to Content Hub! 🚀
          </CardTitle>
          <CardDescription className="text-gray-600">
            Let's get you set up in just 3 quick steps
          </CardDescription>
          
          <div className="mt-4">
            <Progress value={progress} className="w-full" />
            <p className="text-sm text-gray-500 mt-2">
              Step {currentStep + 1} of {steps.length}
            </p>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Steps Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {steps.map((step, index) => {
              const IconComponent = stepIcons[step.id as keyof typeof stepIcons];
              const isActive = index === currentStep;
              const isCompleted = step.completed;
              
              return (
                <div
                  key={step.id}
                  className={`p-4 rounded-lg border-2 transition-all cursor-pointer ${
                    isActive 
                      ? 'border-purple-500 bg-purple-50' 
                      : isCompleted 
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-200 bg-gray-50'
                  }`}
                  onClick={() => goToStep(index)}
                >
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      isCompleted 
                        ? 'bg-green-500 text-white'
                        : isActive 
                          ? 'bg-purple-500 text-white'
                          : 'bg-gray-300 text-gray-600'
                    }`}>
                      {isCompleted ? (
                        <CheckCircle className="w-4 h-4" />
                      ) : (
                        <IconComponent className="w-4 h-4" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className={`font-medium text-sm ${
                        isActive ? 'text-purple-700' : isCompleted ? 'text-green-700' : 'text-gray-700'
                      }`}>
                        {step.title}
                      </h3>
                      <p className="text-xs text-gray-500 truncate">
                        {step.description}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Current Step Details */}
          {currentStepData && (
            <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-6 rounded-lg">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {currentStepData.title}
              </h3>
              <p className="text-gray-600 mb-4">
                {currentStepData.description}
              </p>
              
              {!isOnCorrectPage ? (
                <Button 
                  onClick={handleNext}
                  className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white"
                >
                  Go to {currentStepData.title} <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              ) : (
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-green-700 font-medium">
                    You're on the right page! Complete this step to continue.
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-between items-center pt-4 border-t">
            <Button variant="outline" onClick={handleSkip}>
              Skip Setup
            </Button>
            
            <div className="text-sm text-gray-500">
              Need help? Check our documentation or contact support
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default OnboardingOverlay;
