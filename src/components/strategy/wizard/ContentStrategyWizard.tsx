
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { ContentStrategyWizardProps } from './types/wizardTypes';
import { useWizardForm } from './hooks/useWizardForm';
import WizardProgressIndicator from './WizardProgressIndicator';
import AudienceStep from './steps/AudienceStep';
import GoalsStep from './steps/GoalsStep';
import ToneStep from './steps/ToneStep';
import MainDashboard from './steps/MainDashboard';
import ContentPreviewPanel from './ContentPreviewPanel';
import NavigationButtons from './components/NavigationButtons';
import AutoSaveStatus from './components/AutoSaveStatus';
import { Button } from '@/components/ui/button';
import { CheckCircle, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const ContentStrategyWizard: React.FC<ContentStrategyWizardProps> = ({ customer, onUpdate }) => {
  const navigate = useNavigate();
  
  const {
    currentStep,
    formData,
    isLoading,
    autoSaveStatus,
    lastSaved,
    isCompleted,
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
      case 4:
        return (
          <MainDashboard 
            formData={formData} 
            updateFormData={updateFormData}
          />
        );
      default:
        return null;
    }
  };

  const handleGoToChannels = () => {
    navigate('/channels');
  };

  // Show completion screen if wizard is completed
  if (isCompleted) {
    return (
      <div className="space-y-6" role="main" aria-label="Content Strategy Wizard Completed">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-8 text-center">
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center">
                <CheckCircle className="w-8 h-8 text-white" />
              </div>
            </div>
            
            <h2 className="text-3xl font-bold text-white mb-4">
              Strategy Setup Complete!
            </h2>
            
            <p className="text-gray-300 text-lg mb-8 max-w-2xl mx-auto">
              Your content strategy has been successfully configured. Now add your YouTube channels 
              to start generating targeted content that resonates with your audience.
            </p>

            <div className="space-y-4">
              <Button
                onClick={handleGoToChannels}
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-lg"
              >
                Add YouTube Channels
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
              
              <p className="text-gray-400 text-sm">
                Add channels to begin content generation
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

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
    </div>
  );
};

export default ContentStrategyWizard;
