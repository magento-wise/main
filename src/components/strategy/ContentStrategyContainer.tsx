
import React, { useState } from 'react';
import { Customer } from '@/types/customer';
import { useContentStrategy } from '@/hooks/strategy/useContentStrategy';
import ContentStrategyTabs from './ContentStrategyTabs';
import ContentStrategyActions from './ContentStrategyActions';
import AutomationStatusBanner from './AutomationStatusBanner';
import QuickSetupTemplates from './QuickSetupTemplates';

interface ContentStrategyContainerProps {
  customer: Customer;
  onUpdate: () => void;
}

const ContentStrategyContainer: React.FC<ContentStrategyContainerProps> = ({
  customer,
  onUpdate
}) => {
  const [activeTab, setActiveTab] = useState<string>('goals');
  
  const {
    settings,
    isLoading,
    isSyncing,
    savedTabs,
    handleQuickSetup,
    handleSettingChange,
    handleMessageStyleToggle,
    handleVisualDesignChange,
    syncWithActivepieces,
    saveStrategy,
    resetSettings
  } = useContentStrategy(customer, onUpdate);

  // Calculate if there are unsaved changes
  const hasUnsavedChanges = !savedTabs.has('goals') || !savedTabs.has('psychology') || 
                           !savedTabs.has('demographics') || !savedTabs.has('structure') || 
                           !savedTabs.has('visual') || !savedTabs.has('builder');

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Automation Status Banner */}
        <AutomationStatusBanner 
          customer={customer}
          onSync={syncWithActivepieces}
          isSyncing={isSyncing}
        />

        {/* Quick Setup Templates */}
        <QuickSetupTemplates onQuickSetup={handleQuickSetup} />

        {/* Main Content Strategy Tabs */}
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg shadow-2xl">
          <div className="p-6">
            <ContentStrategyTabs
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              settings={settings}
              customer={customer}
              onSettingChange={handleSettingChange}
              onMessageStyleToggle={handleMessageStyleToggle}
              onVisualDesignChange={handleVisualDesignChange}
            />
          </div>
        </div>

        {/* Action Buttons */}
        <ContentStrategyActions
          hasUnsavedChanges={hasUnsavedChanges}
          isLoading={isLoading}
          onSaveStrategy={saveStrategy}
          onResetSettings={resetSettings}
        />
      </div>
    </div>
  );
};

export default ContentStrategyContainer;
