
import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Save } from 'lucide-react';
import { Customer } from '@/types/customer';
import { useContentStrategy } from '@/hooks/strategy/useContentStrategy';
import WizardProgressIndicator from './WizardProgressIndicator';
import AudienceStep from './steps/AudienceStep';
import GoalsStep from './steps/GoalsStep';
import ToneStep from './steps/ToneStep';
import ContentPreviewPanel from './ContentPreviewPanel';

interface WizardFormData {
  // Step 1: Target Audience
  targetAudience: string;
  ageRange: string;
  primaryLocation: string;
  audienceInterests: string[];
  
  // Step 2: Goals & Pain Points
  contentGoals: string[];
  audiencePainPoints: string[];
  desiredAchievements: string;
  desiredEmotions: string[];
  
  // Step 3: Tone & Preferences
  contentTone: string;
  videoSources: string[];
  contentTypes: string[];
  postingFrequency: string;
  callToAction: string;
}

const defaultFormData: WizardFormData = {
  targetAudience: '',
  ageRange: '',
  primaryLocation: '',
  audienceInterests: [],
  contentGoals: [],
  audiencePainPoints: [],
  desiredAchievements: '',
  desiredEmotions: [],
  contentTone: '',
  videoSources: [],
  contentTypes: [],
  postingFrequency: '',
  callToAction: ''
};

interface ContentStrategyWizardProps {
  customer: Customer;
  onUpdate: () => void;
}

const ContentStrategyWizard: React.FC<ContentStrategyWizardProps> = ({ customer, onUpdate }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<WizardFormData>(defaultFormData);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  
  const { saveStrategy, isLoading } = useContentStrategy(customer, onUpdate);

  // Auto-save functionality
  useEffect(() => {
    const timer = setTimeout(() => {
      if (formData.targetAudience || formData.contentGoals.length > 0) {
        handleAutoSave();
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [formData]);

  const handleAutoSave = async () => {
    setIsAutoSaving(true);
    // Simulate auto-save delay
    setTimeout(() => {
      setIsAutoSaving(false);
      setLastSaved(new Date());
    }, 500);
  };

  const updateFormData = (updates: Partial<WizardFormData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  };

  const canProceedToNext = () => {
    switch (currentStep) {
      case 1:
        return formData.targetAudience && formData.ageRange && formData.primaryLocation;
      case 2:
        return formData.contentGoals.length > 0 && formData.audiencePainPoints.length > 0;
      case 3:
        return formData.contentTone && formData.videoSources.length > 0;
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (canProceedToNext() && currentStep < 3) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleFinish = async () => {
    // Convert wizard data to strategy settings format
    const strategySettings = {
      contentGoal: formData.contentGoals[0] || 'brandBuilding',
      messageStyle: formData.desiredEmotions,
      audienceProfile: {
        ageGroup: formData.ageRange,
        genderFocus: 'neutral',
        incomeLevel: 'middle',
        education: 'university',
        professionalLevel: 'mid-management',
        companySize: 'small',
        techSavviness: 'comfortable',
        lifestyle: 'balanced'
      },
      contentDepth: 'overview',
      communicationStyle: formData.contentTone.includes('Professional') ? 'formal' : 'conversational',
      campaignStrategy: 'standalone',
      contentLength: 'middle',
      customPrompt: `Target Audience: ${formData.targetAudience}\nGoals: ${formData.contentGoals.join(', ')}\nPain Points: ${formData.audiencePainPoints.join(', ')}\nDesired Achievements: ${formData.desiredAchievements}\nContent Types: ${formData.contentTypes.join(', ')}\nVideo Sources: ${formData.videoSources.join(', ')}\nCTA: ${formData.callToAction}`
    };

    await saveStrategy();
    onUpdate();
  };

  const isFormSubstantiallyComplete = () => {
    return formData.targetAudience && 
           formData.contentGoals.length > 0 && 
           formData.contentTone;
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
    <div className="space-y-6">
      {/* Progress Indicator */}
      <WizardProgressIndicator currentStep={currentStep} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Wizard Form */}
        <div className="lg:col-span-2">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-6">
              {/* Auto-save Status */}
              <div className="flex justify-between items-center mb-6">
                <div className="text-sm text-gray-400">
                  {isAutoSaving && (
                    <span className="flex items-center">
                      <div className="w-3 h-3 mr-2 animate-spin border border-white border-t-transparent rounded-full" />
                      Saving...
                    </span>
                  )}
                  {lastSaved && !isAutoSaving && (
                    <span className="text-green-400">
                      ✓ Saved {lastSaved.toLocaleTimeString()}
                    </span>
                  )}
                </div>
              </div>

              {/* Step Content */}
              {renderStep()}

              {/* Navigation */}
              <div className="flex justify-between mt-8 pt-6 border-t border-white/10">
                <Button
                  variant="outline"
                  onClick={handlePrevious}
                  disabled={currentStep === 1}
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  <ChevronLeft className="w-4 h-4 mr-2" />
                  Previous
                </Button>

                {currentStep < 3 ? (
                  <Button
                    onClick={handleNext}
                    disabled={!canProceedToNext()}
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    Next
                    <ChevronRight className="w-4 h-4 ml-2" />
                  </Button>
                ) : (
                  <Button
                    onClick={handleFinish}
                    disabled={isLoading || !canProceedToNext()}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    {isLoading ? (
                      <>
                        <div className="w-4 h-4 mr-2 animate-spin border-2 border-white border-t-transparent rounded-full" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        Complete Setup
                      </>
                    )}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Content Preview Panel */}
        <div className="lg:col-span-1">
          <div className="sticky top-6">
            <ContentPreviewPanel formData={formData} />
          </div>
        </div>
      </div>

      {/* Sticky CTA */}
      {isFormSubstantiallyComplete() && (
        <div className="fixed bottom-0 left-0 right-0 bg-purple-900/90 backdrop-blur-md border-t border-white/10 p-4 z-50">
          <div className="max-w-7xl mx-auto flex justify-center">
            <Button
              onClick={handleFinish}
              size="lg"
              className="bg-purple-600 hover:bg-purple-700 text-white px-8"
            >
              🚀 Start Creating Content
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContentStrategyWizard;
