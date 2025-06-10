
import React, { useState } from 'react';
import { Customer } from '@/types/customer';
import { useContentStrategy } from '@/hooks/strategy/useContentStrategy';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CheckCircle, Clock, Save, Wand2 } from 'lucide-react';
import GoalsStep from './steps/GoalsStep';
import ToneStep from './steps/ToneStep';
import AudienceStep from './steps/AudienceStep';
import MainDashboard from './steps/MainDashboard';
import WizardProgressIndicator from './WizardProgressIndicator';
import { useWizardForm } from './hooks/useWizardForm';
import NavigationButtons from './components/NavigationButtons';
import AutoSaveStatus from './components/AutoSaveStatus';

interface ContentStrategyWizardProps {
  customer: Customer;
  onUpdate: () => void;
}

const ContentStrategyWizard: React.FC<ContentStrategyWizardProps> = ({
  customer,
  onUpdate
}) => {
  const {
    settings,
    isLoading,
    savedTabs,
    handleQuickSetup,
    handleSettingChange,
    handleMessageStyleToggle,
    saveStrategy
  } = useContentStrategy(customer, onUpdate);

  const {
    currentStep,
    formData,
    updateFormData,
    nextStep,
    previousStep,
    goToStep,
    isLastStep,
    isFirstStep
  } = useWizardForm();

  const [activeTab, setActiveTab] = useState('setup');

  const handleSave = async () => {
    await saveStrategy();
  };

  const steps = [
    { id: 'goals', label: 'Goals', component: GoalsStep },
    { id: 'tone', label: 'Tone & Style', component: ToneStep },
    { id: 'audience', label: 'Target Audience', component: AudienceStep }
  ];

  const renderStep = () => {
    const step = steps[currentStep];
    if (!step) return null;

    const StepComponent = step.component;
    return (
      <StepComponent
        formData={formData}
        updateFormData={updateFormData}
        settings={settings}
        onSettingChange={handleSettingChange}
        onMessageStyleToggle={handleMessageStyleToggle}
      />
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      <div className="max-w-6xl mx-auto p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6 bg-black/20 border border-white/10">
            <TabsTrigger 
              value="setup" 
              className="data-[state=active]:bg-white/10 data-[state=active]:text-white text-gray-300"
            >
              Setup Wizard
            </TabsTrigger>
            <TabsTrigger 
              value="dashboard" 
              className="data-[state=active]:bg-white/10 data-[state=active]:text-white text-gray-300"
            >
              Dashboard
            </TabsTrigger>
          </TabsList>

          <TabsContent value="setup" className="space-y-6">
            <Card className="bg-white/5 backdrop-blur-sm border-white/10 shadow-2xl">
              <CardContent className="p-6">
                {/* Progress Indicator */}
                <WizardProgressIndicator
                  steps={steps.map(s => s.label)}
                  currentStep={currentStep}
                  completedSteps={[]}
                />

                {/* Step Content */}
                <div className="mt-8">
                  {renderStep()}
                </div>

                {/* Navigation */}
                <div className="mt-8 flex justify-between items-center">
                  <NavigationButtons
                    currentStep={currentStep}
                    totalSteps={steps.length}
                    onPrevious={previousStep}
                    onNext={nextStep}
                    isFirstStep={isFirstStep}
                    isLastStep={isLastStep}
                  />

                  <div className="flex items-center space-x-4">
                    <AutoSaveStatus 
                      isSaving={isLoading}
                      lastSaved={new Date()}
                    />
                    
                    <Button
                      onClick={handleSave}
                      disabled={isLoading}
                      className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white"
                    >
                      {isLoading ? (
                        <>
                          <Clock className="w-4 h-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4 mr-2" />
                          Save Strategy
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="dashboard">
            <MainDashboard
              customer={customer}
              settings={settings}
              onQuickSetup={handleQuickSetup}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default ContentStrategyWizard;
