
import React from 'react';
import { useWordPressSettingsManager } from './integrations/WordPressSettingsManager';
import { useAIIntegrationsManager } from './integrations/AIIntegrationsManager';
import { useAdvancedSettingsManager } from './integrations/AdvancedSettingsManager';
import SetupSection from './sections/SetupSection';
import ConnectionStatusSection from './sections/ConnectionStatusSection';
import AIIntegrationsSection from './sections/AIIntegrationsSection';
import WordPressSection from './sections/WordPressSection';
import AdvancedPublishingSection from './sections/AdvancedPublishingSection';
import SocialMediaIntegrations from '../social/SocialMediaIntegrations';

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
      <WordPressSection
        customer={customer}
        wpSettings={wpSettings}
        onWpInputChange={handleWpInputChange}
        onSaveSettings={saveWordPressSettings}
        loading={loading}
      />

      <SetupSection />
      
      <ConnectionStatusSection customer={customer} />

      <AIIntegrationsSection
        integrations={integrations}
        onIntegrationAdded={handleIntegrationAdded}
        onDeleteIntegration={handleDeleteIntegration}
      />

      <SocialMediaIntegrations />

      <AdvancedPublishingSection
        settings={advancedSettings}
        onSettingChange={handleAdvancedSettingChange}
      />
    </>
  );
};

export default IntegrationsSection;
