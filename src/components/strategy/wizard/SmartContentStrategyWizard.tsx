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

  const handleStageNavigation = (targetStage: number) => {
    console.log(`Attempting to navigate to stage ${targetStage}`);
    console.log(`Current stage: ${currentStage}`);
    
    // Allow free navigation between all stages
    if (targetStage >= 1 && targetStage <= 3) {
      console.log(`Navigating to stage ${targetStage}`);
      setCurrentStage(targetStage);
    }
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
        {/* Interactive Progress Indicator */}
        <div className="flex justify-center mb-8">
          <div className="flex items-center space-x-4">
            {[1, 2, 3].map((stage) => (
              <div key={stage} className="flex items-center">
                <button
                  type="button"
                  onClick={() => handleStageNavigation(stage)}
                  className={`
                    w-12 h-12 rounded-full flex items-center justify-center 
                    text-lg font-bold transition-all duration-300 
                    focus:outline-none focus:ring-4 focus:ring-blue-300
                    ${currentStage >= stage 
                      ? 'bg-blue-500 text-white shadow-lg transform hover:scale-110 hover:bg-blue-600 cursor-pointer' 
                      : 'bg-gray-700 text-gray-200 cursor-pointer hover:bg-gray-600 hover:text-white hover:scale-105 shadow-md'
                    }
                  `}
                  title={
                    stage === 1 ? 'שלב 1: קלט אתר אינטרנט' :
                    stage === 2 ? 'שלב 2: סקירת אסטרטגיה' :
                    'שלב 3: הגדרות מתקדמות'
                  }
                  aria-label={`Navigate to stage ${stage}`}
                >
                  {stage}
                </button>
                {stage < 3 && (
                  <div className={`w-12 h-1 mx-3 rounded-full transition-all duration-300 ${
                    currentStage > stage ? 'bg-blue-500 shadow-sm' : 'bg-gray-600'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Stage Content */}
        {renderCurrentStage()}
      </div>
    </div>
  );
};

export default SmartContentStrategyWizard;
