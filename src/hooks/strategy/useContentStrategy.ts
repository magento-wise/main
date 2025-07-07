
import { Customer } from '@/types/customer';
import { StrategySettings } from './types';
import { useStrategySettings } from './useStrategySettings';
import { useStrategyQuickSetup } from './useStrategyQuickSetup';
import { useStrategySync } from './useStrategySync';

export const useContentStrategy = (customer: Customer, onUpdate: () => void) => {
  const {
    settings,
    setSettings,
    isLoading,
    savedTabs,
    setSavedTabs,
    saveStrategy: saveStrategyInternal,
    resetSettings,
    autoSaveSettings
  } = useStrategySettings(customer, onUpdate);

  const { handleQuickSetup } = useStrategyQuickSetup(setSettings);
  const { syncWithActivepieces, isSyncing } = useStrategySync(customer);

  const handleSettingChange = (key: keyof StrategySettings, value: any) => {
    console.log(`Setting ${key} changed to:`, value);
    setSettings(prev => ({ ...prev, [key]: value }));
    
    // For language changes, save immediately to ensure persistence
    if (key === 'language') {
      console.log('Language changed to:', value, '- triggering immediate save');
      setTimeout(() => {
        autoSaveSettings();
      }, 100); // Very short delay to ensure state is updated
    }
    
    const tabMapping: Record<string, string> = {
      contentGoal: 'goals',
      messageStyle: 'psychology',
      language: 'structure',
      audienceProfile: 'demographics',
      contentDepth: 'structure',
      communicationStyle: 'structure',
      campaignStrategy: 'structure',
      visualDesign: 'visual'
    };
    
    const affectedTab = tabMapping[key];
    if (affectedTab) {
      setSavedTabs(prev => {
        const newSet = new Set(prev);
        newSet.delete(affectedTab);
        return newSet;
      });
    }
  };

  const handleMessageStyleToggle = (style: string) => {
    setSettings(prev => ({
      ...prev,
      messageStyle: prev.messageStyle.includes(style)
        ? prev.messageStyle.filter(s => s !== style)
        : [...prev.messageStyle, style]
    }));
    
    setSavedTabs(prev => {
      const newSet = new Set(prev);
      newSet.delete('psychology');
      return newSet;
    });
  };

  const handleVisualDesignChange = (visualDesign: any) => {
    console.log('handleVisualDesignChange called with:', visualDesign);
    setSettings(prev => ({ ...prev, visualDesign }));
    setSavedTabs(prev => {
      const newSet = new Set(prev);
      newSet.delete('visual');
      return newSet;
    });
  };

  const saveStrategy = async (): Promise<void> => {
    await saveStrategyInternal(settings);
    
    if (customer.activepieces_workflow_id) {
      await syncWithActivepieces(settings);
    }
  };

  return {
    settings,
    setSettings,
    isLoading,
    isSyncing,
    savedTabs,
    handleQuickSetup,
    handleSettingChange,
    handleMessageStyleToggle,
    handleVisualDesignChange,
    syncWithActivepieces: () => syncWithActivepieces(settings),
    saveStrategy,
    resetSettings
  };
};

export type { StrategySettings };
