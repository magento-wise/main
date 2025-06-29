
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
    hasUnsavedChanges,
    setWebsiteUrl,
    handleAnalyzeWebsite,
    handleSaveAndContinue,
    handleGoToAdvanced,
    handleSaveAdvancedSettings,
    updateStrategyField,
    error,
    setCurrentStage
  } = useSmartContentStrategyWizard(customer, onUpdate);

  // Handler for adding channels from suggested channels
  const handleChannelAdd = async (channelId: string, channelName: string) => {
    try {
      console.log(`Adding channel: ${channelName} (${channelId})`);
      // This would integrate with the channel management system
      // For now, we'll just log it
    } catch (error) {
      console.error('Error adding channel:', error);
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
            analysisComplete={analysisComplete}
            error={error}
            customer={customer}
            onChannelAdd={handleChannelAdd}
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
                  onClick={() => setCurrentStage(stage)}
                  className={`
                    w-12 h-12 rounded-full flex items-center justify-center 
                    text-lg font-bold transition-all duration-300 
                    focus:outline-none focus:ring-4 focus:ring-blue-300
                    ${currentStage >= stage 
                      ? 'bg-blue-500 text-white shadow-lg transform hover:scale-110 hover:bg-blue-600 cursor-pointer' 
                      : 'bg-gray-700 text-gray-200 cursor-pointer hover:bg-gray-600 hover:text-white hover:scale-105 shadow-md'
                    }
                    ${hasUnsavedChanges && currentStage === stage ? 'ring-2 ring-yellow-400' : ''}
                  `}
                  title={
                    stage === 1 ? 'שלב 1: קלט אתר אינטרנט' :
                    stage === 2 ? 'שלב 2: סקירת אסטרטגיה' :
                    'שלב 3: הגדרות מתקדמות'
                  }
                  aria-label={`Navigate to stage ${stage}`}
                >
                  {stage}
                  {hasUnsavedChanges && currentStage === stage && (
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full animate-pulse" />
                  )}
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

        {/* Unsaved Changes Indicator */}
        {hasUnsavedChanges && (
          <div className="mb-4 p-3 bg-yellow-500/20 border border-yellow-400/30 rounded-lg text-center">
            <p className="text-yellow-100 text-sm">
              You have unsaved changes. They will be automatically saved when you navigate between stages.
            </p>
          </div>
        )}

        {/* Stage Content */}
        {renderCurrentStage()}
      </div>
    </div>
  );
};

export default SmartContentStrategyWizard;
