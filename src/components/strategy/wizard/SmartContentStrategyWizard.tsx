
import React from 'react';
import { Customer } from '@/types/customer';
import { useSmartContentStrategyWizard } from './hooks/useSmartContentStrategyWizard';
import Stage1WebsiteInput from './stages/Stage1WebsiteInput';
import Stage2StrategyReview from './stages/Stage2StrategyReview';
import Stage3AdvancedSettings from './stages/Stage3AdvancedSettings';

interface SmartContentStrategyWizardProps {
  customer: Customer;
  onUpdate: () => void;
}

const SmartContentStrategyWizard: React.FC<SmartContentStrategyWizardProps> = ({
  customer,
  onUpdate
}) => {
  const {
    currentStage,
    websiteUrl,
    isAnalyzing,
    analysisComplete,
    generatedStrategy,
    brandColors,
    setWebsiteUrl,
    handleAnalyzeWebsite,
    handleSaveAndContinue,
    handleGoToAdvanced,
    handleSaveAdvancedSettings,
    updateStrategyField,
    error,
    setCurrentStage
  } = useSmartContentStrategyWizard(customer, onUpdate);

  const handleStageClick = (stage: number) => {
    console.log(`Clicking on stage ${stage}, current: ${currentStage}, analysisComplete: ${analysisComplete}`);
    
    // Always allow stage 1
    if (stage === 1) {
      setCurrentStage(stage);
      return;
    }
    
    // Allow stage 2 only if analysis is complete
    if (stage === 2 && !analysisComplete) {
      console.log('Cannot go to stage 2 - analysis not complete');
      return;
    }
    
    // Allow stage 3 from any stage
    setCurrentStage(stage);
  };

  const renderCurrentStage = () => {
    switch (currentStage) {
      case 1:
        return (
          <Stage1WebsiteInput
            websiteUrl={websiteUrl}
            setWebsiteUrl={setWebsiteUrl}
            onAnalyze={handleAnalyzeWebsite}
            isAnalyzing={isAnalyzing}
            error={error}
          />
        );
      case 2:
        return (
          <Stage2StrategyReview
            strategy={generatedStrategy}
            brandColors={brandColors}
            onSaveAndContinue={handleSaveAndContinue}
            onGoToAdvanced={handleGoToAdvanced}
            onUpdateField={updateStrategyField}
          />
        );
      case 3:
        return (
          <Stage3AdvancedSettings
            strategy={generatedStrategy}
            brandColors={brandColors}
            onSaveSettings={handleSaveAdvancedSettings}
            onUpdateField={updateStrategyField}
            customer={customer}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div 
      className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-6"
      style={{
        '--brand-primary': brandColors.primary || '#0066CC',
        '--brand-secondary': brandColors.secondary || '#FF6600'
      } as React.CSSProperties}
    >
      <div className="max-w-4xl mx-auto">
        {/* Clickable Progress Indicator */}
        <div className="flex justify-center mb-8">
          <div className="flex items-center space-x-4">
            {[1, 2, 3].map((stage) => (
              <div key={stage} className="flex items-center">
                <button
                  onClick={() => handleStageClick(stage)}
                  disabled={stage === 2 && !analysisComplete}
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-all duration-200 ${
                    currentStage >= stage 
                      ? 'bg-blue-500 text-white cursor-pointer hover:bg-blue-600 hover:scale-110' 
                      : stage === 2 && !analysisComplete
                        ? 'bg-gray-600 text-gray-400 cursor-not-allowed opacity-50'
                        : 'bg-gray-600 text-gray-300 cursor-pointer hover:bg-gray-500 hover:scale-105'
                  }`}
                  title={
                    stage === 1 ? 'Website Input' :
                    stage === 2 ? (analysisComplete ? 'Strategy Review' : 'Complete analysis first') :
                    'Advanced Settings'
                  }
                >
                  {stage}
                </button>
                {stage < 3 && (
                  <div className={`w-8 h-0.5 mx-2 transition-colors duration-200 ${
                    currentStage > stage ? 'bg-blue-500' : 'bg-gray-600'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {renderCurrentStage()}
      </div>
    </div>
  );
};

export default SmartContentStrategyWizard;
