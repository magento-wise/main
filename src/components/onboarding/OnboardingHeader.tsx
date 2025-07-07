
import React from 'react';
import { Button } from '@/components/ui/button';
import { CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { X, Sparkles, Globe, Search, Calendar, Rocket, CheckCircle, ArrowRight } from 'lucide-react';
import { OnboardingStep } from '@/hooks/useOnboarding';

interface OnboardingHeaderProps {
  progress: number;
  currentStep: number;
  steps: OnboardingStep[];
  onSkip: () => void;
}

const OnboardingHeader = ({ progress, currentStep, steps, onSkip }: OnboardingHeaderProps) => {
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={onSkip}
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
        {steps[currentStep]?.title || 'Welcome to AuthorityRank!'}
      </CardTitle>
      <CardDescription className="text-gray-600 text-lg">
        {steps[currentStep]?.description || 'Let\'s get you set up in just 5 minutes to start generating amazing content'}
      </CardDescription>
      
      <div className="mt-6">
        {/* Visual Progress with Icons */}
        <div className="flex items-center justify-center space-x-2 mb-6">
          {steps.map((step, index) => {
            const isCompleted = index < currentStep;
            const isCurrent = index === currentStep;
            const isActive = isCompleted || isCurrent;
            
            // Icon mapping for each step
            const getStepIcon = (stepId: string) => {
              switch (stepId) {
                case 'intro': return Sparkles;
                case 'website': return Globe;
                case 'channels': return Search;
                case 'strategy': return Calendar;
                case 'launch': return Rocket;
                default: return CheckCircle;
              }
            };
            
            const IconComponent = getStepIcon(step.id);
            
            return (
              <React.Fragment key={step.id}>
                <div className="flex flex-col items-center">
                  <div 
                    className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
                      isActive 
                        ? 'bg-gradient-to-br from-blue-500 to-purple-500 text-white shadow-lg' 
                        : 'bg-gray-200 text-gray-400'
                    }`}
                  >
                    <IconComponent className="w-6 h-6" />
                  </div>
                  <span className={`text-xs mt-2 font-medium transition-colors duration-300 ${
                    isActive ? 'text-blue-600' : 'text-gray-400'
                  }`}>
                    {step.id === 'intro' ? 'Welcome' : 
                     step.id === 'website' ? 'Analyze' : 
                     step.id === 'channels' ? 'Sources' : 
                     step.id === 'strategy' ? 'Strategy' : 
                     step.id === 'launch' ? 'Launch' : 'Step'}
                  </span>
                </div>
                
                {/* Arrow between steps */}
                {index < steps.length - 1 && (
                  <ArrowRight 
                    className={`w-4 h-4 transition-colors duration-300 ${
                      isCompleted ? 'text-blue-500' : 'text-gray-300'
                    }`} 
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
        
        <Progress value={progress} className="w-full h-2 bg-blue-100" />
        <p className="text-sm text-gray-500 mt-3 text-center">
          Step {currentStep + 1} of {steps.length} • {steps[currentStep]?.estimatedTime}
        </p>
      </div>
    </>
  );
};

export default OnboardingHeader;
