import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { X, ArrowRight, CheckCircle, Target, Youtube, Settings, Clock, Sparkles } from 'lucide-react';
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
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSkip}
            className="absolute right-2 top-2 text-gray-500 hover:text-gray-700"
          >
            <X className="w-4 h-4" />
          </Button>
          
          <div className="flex items-center justify-center mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-500 rounded-xl flex items-center justify-center">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
          </div>
          
          <CardTitle className="text-3xl font-bold text-gray-900 mb-2">
            Welcome to Authority & SEO Rank building! 🚀
          </CardTitle>
          <CardDescription className="text-gray-600 text-lg">
            Let's get you set up in just 3 quick steps to start generating amazing content
          </CardDescription>
          
          <div className="mt-6">
            <Progress value={progress} className="w-full h-3" />
            <p className="text-sm text-gray-500 mt-2">
              Step {currentStep + 1} of {steps.length} • {steps[currentStep]?.estimatedTime}
            </p>
          </div>
        </CardHeader>

        <CardContent className="space-y-8">
          {/* Steps Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map((step, index) => {
              const IconComponent = stepIcons[step.id as keyof typeof stepIcons];
              const isActive = index === currentStep;
              const isCompleted = step.completed;
              
              return (
                <div
                  key={step.id}
                  className={`p-5 rounded-xl border-2 transition-all cursor-pointer ${
                    isActive 
                      ? 'border-purple-500 bg-purple-50 shadow-lg transform scale-105' 
                      : isCompleted 
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-200 bg-gray-50 hover:border-gray-300'
                  }`}
                  onClick={() => handleStepClick(index)}
                >
                  <div className="space-y-3">
                    <div className="flex items-center space-x-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        isCompleted 
                          ? 'bg-green-500 text-white'
                          : isActive 
                            ? 'bg-purple-500 text-white'
                            : 'bg-gray-300 text-gray-600'
                      }`}>
                        {isCompleted ? (
                          <CheckCircle className="w-5 h-5" />
                        ) : (
                          <IconComponent className="w-5 h-5" />
                        )}
                      </div>
                      <div className="flex-1">
                        <h3 className={`font-semibold text-sm ${
                          isActive ? 'text-purple-700' : isCompleted ? 'text-green-700' : 'text-gray-700'
                        }`}>
                          {step.title}
                        </h3>
                        <div className="flex items-center text-xs text-gray-500 mt-1">
                          <Clock className="w-3 h-3 mr-1" />
                          {step.estimatedTime}
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Current Step Details */}
          {currentStepData && (
            <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-8 rounded-xl border border-purple-100">
              <div className="max-w-3xl">
                <h3 className="text-xl font-bold text-gray-900 mb-3 flex items-center">
                  <span className="w-8 h-8 bg-purple-500 text-white rounded-full flex items-center justify-center text-sm font-bold mr-3">
                    {currentStep + 1}
                  </span>
                  {currentStepData.title}
                </h3>
                
                <p className="text-gray-700 mb-6 text-base leading-relaxed">
                  {currentStepData.helpText}
                </p>
                
                <div className="mb-6">
                  <h4 className="font-semibold text-gray-800 mb-3">What you'll get:</h4>
                  <ul className="space-y-2">
                    {currentStepData.benefits.map((benefit, index) => (
                      <li key={index} className="flex items-start text-gray-600">
                        <CheckCircle className="w-4 h-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                        <span className="text-sm">{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                
                {!isOnCorrectPage ? (
                  <Button 
                    onClick={handleNext}
                    size="lg"
                    className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white px-8 py-3 text-base font-semibold"
                  >
                    Start {currentStepData.title} <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                ) : (
                  <div className="flex items-center space-x-4 p-4 bg-green-50 rounded-lg border border-green-200">
                    <CheckCircle className="w-6 h-6 text-green-500 flex-shrink-0" />
                    <div>
                      <span className="text-green-700 font-semibold">
                        Perfect! You're on the right page.
                      </span>
                      <p className="text-green-600 text-sm mt-1">
                        Complete the setup on this page to continue to the next step.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-between items-center pt-6 border-t border-gray-200">
            <Button variant="outline" onClick={handleSkip} className="text-gray-600">
              Skip Setup for Now
            </Button>
            
            <div className="text-sm text-gray-500 text-center">
              <p>Need help? Check our <span className="text-purple-600 hover:underline cursor-pointer">documentation</span> or <span className="text-purple-600 hover:underline cursor-pointer">contact support</span></p>
            </div>
            
            <div className="text-sm text-gray-400">
              {progress.toFixed(0)}% Complete
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default OnboardingOverlay;
