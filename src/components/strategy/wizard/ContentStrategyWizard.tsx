
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { ContentStrategyWizardProps } from './types/wizardTypes';
import { useWizardForm } from './hooks/useWizardForm';
import WizardProgressIndicator from './WizardProgressIndicator';
import AudienceStep from './steps/AudienceStep';
import GoalsStep from './steps/GoalsStep';
import ToneStep from './steps/ToneStep';
import ContentPreviewPanel from './ContentPreviewPanel';
import NavigationButtons from './components/NavigationButtons';
import AutoSaveStatus from './components/AutoSaveStatus';
import StickyCTA from './components/StickyCTA';

const ContentStrategyWizard: React.FC<ContentStrategyWizardProps> = ({ customer, onUpdate }) => {
  const {
    currentStep,
    formData,
    isLoading,
    autoSaveStatus,
    lastSaved,
    updateFormData,
    canProceedToNext,
    handleNext,
    handlePrevious,
    handleFinish,
    isFormSubstantiallyComplete
  } = useWizardForm(customer, onUpdate);

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <AudienceStep 
            formData={formData} 
            updateFormData={updateFormData}
          />
        );
      case 2:
        return (
          <GoalsStep 
            formData={formData} 
            updateFormData={updateFormData}
          />
        );
      case 3:
        return (
          <ToneStep 
            formData={formData} 
            updateFormData={updateFormData}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6" role="main" aria-label="Content Strategy Wizard">
      {/* Progress Indicator */}
      <WizardProgressIndicator currentStep={currentStep} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Wizard Form */}
        <div className="lg:col-span-2">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-6">
              {/* Auto-save Status */}
              <AutoSaveStatus status={autoSaveStatus} lastSaved={lastSaved} />

              {/* Step Content */}
              {renderStep()}

              {/* Navigation */}
              <NavigationButtons
                currentStep={currentStep}
                canProceedToNext={canProceedToNext}
                isLoading={isLoading}
                onPrevious={handlePrevious}
                onNext={handleNext}
                onFinish={handleFinish}
              />
            </CardContent>
          </Card>
        </div>

        {/* Content Preview Panel */}
        <div className="lg:col-span-1">
          <ContentPreviewPanel formData={formData} />
        </div>
      </div>

      {/* Sticky CTA */}
      <StickyCTA 
        isVisible={isFormSubstantiallyComplete()} 
        onFinish={handleFinish} 
      />
    </div>
  );
};

export default ContentStrategyWizard;
