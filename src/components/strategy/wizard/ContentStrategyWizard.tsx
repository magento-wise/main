import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Customer } from '@/types/customer';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ArrowRight, Clock, CheckCircle } from 'lucide-react';
import { useContentStrategy } from '@/hooks/strategy/useContentStrategy';
import { toast } from '@/hooks/use-toast';
import AudienceStep from './steps/AudienceStep';
import GoalsStep from './steps/GoalsStep';
import StyleStep from './steps/StyleStep';
import PublishingStep from './steps/PublishingStep';
import SummaryStep from './steps/SummaryStep';
import { WizardFormData, defaultFormData } from './types/wizardTypes';

interface ContentStrategyWizardProps {
  customer: Customer;
  onUpdate: () => void;
}

const ContentStrategyWizard: React.FC<ContentStrategyWizardProps> = ({
  customer,
  onUpdate
}) => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<WizardFormData>(defaultFormData);
  const [isLoading, setIsLoading] = useState(false);

  const {
    saveStrategy
  } = useContentStrategy(customer, onUpdate);

  const totalSteps = 5;

  const updateFormData = (field: keyof WizardFormData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleNext = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleFinish = async () => {
    setIsLoading(true);
    try {
      // Convert wizard form data to strategy settings format
      const strategySettings = {
        contentGoal: formData.contentGoals.join(', '),
        messageStyle: [formData.contentTone],
        language: 'english',
        audienceProfile: {
          ageGroup: formData.ageRange as any,
          genderFocus: 'neutral' as any,
          incomeLevel: 'middle' as any,
          education: 'university' as any,
          professionalLevel: 'mid-management' as any,
          companySize: 'small' as any,
          techSavviness: 'comfortable' as any,
          lifestyle: 'balanced' as any
        },
        contentDepth: 'overview',
        communicationStyle: 'semiformal',
        campaignStrategy: 'standalone',
        contentLength: 'middle',
        customPrompt: `Target Audience: ${formData.targetAudience}\nGoals: ${formData.contentGoals.join(', ')}\nTone: ${formData.contentTone}\nContent Types: ${formData.contentTypes.join(', ')}`
      };

      await saveStrategy();
      onUpdate();

      // Show success message
      toast({
        title: "🎉 Strategy Complete!",
        description: "Your content strategy has been saved. Redirecting to your dashboard...",
      });

      // Redirect to dashboard after a short delay to let the user see the success message
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);

    } catch (error) {
      console.error('Error saving strategy:', error);
      toast({
        title: "Setup Failed",
        description: "There was an error saving your strategy. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = () => {
    if (currentStep < totalSteps) {
      handleNext();
    } else {
      handleFinish();
    }
  };

  const getStepTitle = () => {
    switch (currentStep) {
      case 1: return "Who's Your Ideal Audience?";
      case 2: return "Set Your Goals";
      case 3: return "Choose Your Voice & Style";
      case 4: return "Set Your Publishing Schedule";
      case 5: return "Your Strategy Is Ready! 🎉";
      default: return "";
    }
  };

  const getStepSubtitle = () => {
    switch (currentStep) {
      case 1: return "Help us understand who you're creating content for so we can make it perfect for them.";
      case 2: return "What would you love your content to accomplish for you?";
      case 3: return "How should your content sound and feel?";
      case 4: return "How hands-on do you want to be with your content?";
      case 5: return "Here's what we'll use to create amazing content for you.";
      default: return "";
    }
  };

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
          <StyleStep
            formData={formData}
            updateFormData={updateFormData}
          />
        );
      case 4:
        return (
          <PublishingStep
            formData={formData}
            updateFormData={updateFormData}
          />
        );
      case 5:
        return (
          <SummaryStep
            formData={formData}
            onFinish={handleFinish}
            onEdit={() => setCurrentStep(1)}
            isLoading={isLoading}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            ✨ Build Your Content Strategy Together
          </h1>
          <div className="flex items-center justify-center space-x-2 text-gray-300">
            <Clock className="w-4 h-4" />
            <span>Takes about 3 minutes</span>
          </div>
        </div>

        {/* Progress Indicator */}
        <div className="flex justify-center mb-8">
          <div className="flex items-center space-x-2">
            {Array.from({ length: totalSteps }, (_, i) => i + 1).map((step) => (
              <div key={step} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  step <= currentStep 
                    ? 'bg-blue-500 text-white' 
                    : 'bg-gray-600 text-gray-300'
                }`}>
                  {step < currentStep ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    step
                  )}
                </div>
                {step < totalSteps && (
                  <div className={`w-8 h-0.5 mx-2 ${
                    step < currentStep ? 'bg-blue-500' : 'bg-gray-600'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="text-center mb-6">
          <p className="text-gray-300">Step {currentStep} of {totalSteps}</p>
        </div>

        {/* Main Content */}
        <Card className="bg-white/5 backdrop-blur-sm border-white/10 shadow-2xl">
          <CardContent className="p-8">
            {/* Step Header */}
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-white mb-2">
                {getStepTitle()}
              </h2>
              <p className="text-gray-300 text-lg">
                {getStepSubtitle()}
              </p>
            </div>

            {/* Step Content */}
            <div className="mb-8">
              {renderStep()}
            </div>

            {/* Navigation - Only show for steps 1-4 */}
            {currentStep < 5 && (
              <div className="flex justify-between items-center pt-6 border-t border-white/10">
                <div className="flex items-center space-x-4">
                  {currentStep > 1 && (
                    <Button
                      variant="outline"
                      onClick={handlePrevious}
                      className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                    >
                      <ArrowLeft className="w-4 h-4 mr-2" />
                      Previous
                    </Button>
                  )}
                  
                  <Button
                    variant="ghost"
                    onClick={handleSkip}
                    className="text-gray-400 hover:text-white"
                  >
                    Skip this step
                  </Button>
                </div>

                <Button
                  onClick={currentStep === 4 ? handleFinish : handleNext}
                  disabled={isLoading}
                  className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-8"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 mr-2 animate-spin border-2 border-white border-t-transparent rounded-full" />
                      Saving...
                    </>
                  ) : currentStep === 4 ? (
                    'Finish Setup'
                  ) : (
                    <>
                      Next: {currentStep === 1 ? 'What Are Your Goals?' : 
                             currentStep === 2 ? 'Your Style' :
                             currentStep === 3 ? 'Publishing Plan' : 'Summary'}
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ContentStrategyWizard;
