
import React from 'react';
import { useWordPressSettingsManager } from './integrations/WordPressSettingsManager';
import { useAIIntegrationsManager } from './integrations/AIIntegrationsManager';
import { useAdvancedSettingsManager } from './integrations/AdvancedSettingsManager';
import SetupSection from './sections/SetupSection';
import ConnectionStatusSection from './sections/ConnectionStatusSection';
import AIIntegrationsSection from './sections/AIIntegrationsSection';
import WordPressSection from './sections/WordPressSection';
import AdvancedPublishingSection from './sections/AdvancedPublishingSection';

const IntegrationsSection = () => {
  const {
    customer,
    wpSettings,
    loading,
    handleWpInputChange,
    saveWordPressSettings
  } = useWordPressSettingsManager();

  const {
    integrations,
    handleIntegrationAdded,
    handleDeleteIntegration
  } = useAIIntegrationsManager();

  const {
    advancedSettings,
    handleAdvancedSettingChange
  } = useAdvancedSettingsManager();

  return (
    <>
      <SetupSection />
      
      <ConnectionStatusSection customer={customer} />

      <AIIntegrationsSection
        integrations={integrations}
        onIntegrationAdded={handleIntegrationAdded}
        onDeleteIntegration={handleDeleteIntegration}
      />

      <WordPressSection
        customer={customer}
        wpSettings={wpSettings}
        onWpInputChange={handleWpInputChange}
        onSaveSettings={saveWordPressSettings}
        loading={loading}
      />

      <AdvancedPublishingSection
        settings={advancedSettings}
        onSettingChange={handleAdvancedSettingChange}
      />
    </>
  );
};

export default IntegrationsSection;
