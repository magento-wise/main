
import React from 'react';
import { Customer } from '@/types/customer';
import { Card, CardContent } from '@/components/ui/card';
import { CheckCircle } from 'lucide-react';
import { useContentStrategyWizard } from './hooks/useContentStrategyWizard';
import WizardHeader from './components/WizardHeader';
import WizardStepHeader from './components/WizardStepHeader';
import WizardStepContent from './components/WizardStepContent';
import WizardNavigation from './components/WizardNavigation';

interface ContentStrategyWizardProps {
  customer: Customer;
  onUpdate: () => void;
}

const ContentStrategyWizard: React.FC<ContentStrategyWizardProps> = ({
  customer,
  onUpdate
}) => {
  const {
    currentStep,
    totalSteps,
    formData,
    isLoading,
    updateFormData,
    handleNext,
    handlePrevious,
    handleFinish,
    handleSkip,
    handleStepNavigation
  } = useContentStrategyWizard(customer, onUpdate);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-6">
      <div className="max-w-4xl mx-auto">
        <WizardHeader />

        {/* Progress Indicator - Now clickable */}
        <div className="flex justify-center mb-8">
          <div className="flex items-center space-x-2">
            {Array.from({ length: totalSteps }, (_, i) => i + 1).map((step) => (
              <div key={step} className="flex items-center">
                <button
                  onClick={() => handleStepNavigation(step)}
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors cursor-pointer hover:scale-110 ${
                    step <= currentStep 
                      ? 'bg-blue-500 text-white hover:bg-blue-600' 
                      : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                  }`}
                  title={`Go to step ${step}`}
                >
                  {step < currentStep ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    step
                  )}
                </button>
                {step < totalSteps && (
                  <div className={`w-8 h-0.5 mx-2 ${
                    step < currentStep ? 'bg-blue-500' : 'bg-gray-600'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        <WizardStepHeader currentStep={currentStep} totalSteps={totalSteps} />

        {/* Main Content */}
        <Card className="bg-white/5 backdrop-blur-sm border-white/10 shadow-2xl">
          <CardContent className="p-8">
            {/* Step Content */}
            <div className="mb-8">
              <WizardStepContent
                currentStep={currentStep}
                formData={formData}
                updateFormData={updateFormData}
                onFinish={handleFinish}
                onEdit={() => handleStepNavigation(1)}
                isLoading={isLoading}
              />
            </div>

            {/* Navigation */}
            <WizardNavigation
              currentStep={currentStep}
              isLoading={isLoading}
              onPrevious={handlePrevious}
              onNext={handleNext}
              onFinish={handleFinish}
              onSkip={handleSkip}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ContentStrategyWizard;
