
import React from 'react';
import SetupInstructionsPanel from './SetupInstructionsPanel';
import ConnectionStatusPanel from './ConnectionStatusPanel';
import AdvancedPublishingOptions from './AdvancedPublishingOptions';
import AIIntegrationsCard from './AIIntegrationsCard';
import WordPressConnectionCard from './WordPressConnectionCard';
import { useWordPressSettingsManager } from './integrations/WordPressSettingsManager';
import { useAIIntegrationsManager } from './integrations/AIIntegrationsManager';
import { useAdvancedSettingsManager } from './integrations/AdvancedSettingsManager';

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

  const isWebsiteConnected = Boolean(customer?.wordpress_url);

  return (
    <>
      {/* Setup Instructions Panel */}
      <SetupInstructionsPanel />

      {/* Connection Status Panel */}
      <ConnectionStatusPanel 
        isConnected={isWebsiteConnected}
        wordpressUrl={customer?.wordpress_url}
      />

      {/* AI Integrations Card */}
      <AIIntegrationsCard
        integrations={integrations}
        onIntegrationAdded={handleIntegrationAdded}
        onDeleteIntegration={handleDeleteIntegration}
      />

      {/* WordPress Connection Cards - Now returns two cards */}
      <div className="md:col-span-2 space-y-6">
        <WordPressConnectionCard
          customer={customer}
          wpSettings={wpSettings}
          onWpInputChange={handleWpInputChange}
          onSaveSettings={saveWordPressSettings}
          loading={loading}
        />
      </div>

      {/* Advanced Publishing Options */}
      <div className="md:col-span-2">
        <AdvancedPublishingOptions
          settings={advancedSettings}
          onSettingChange={handleAdvancedSettingChange}
        />
      </div>
    </>
  );
};

export default IntegrationsSection;
