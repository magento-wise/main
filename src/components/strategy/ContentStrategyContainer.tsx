
import { useState } from 'react';
import { Customer } from '@/types/customer';
import { useContentStrategy } from '@/hooks/strategy/useContentStrategy';
import { useAutoSave } from '@/hooks/strategy/useAutoSave';
import ContentStrategyCard from './ContentStrategyCard';
import ContentAdvancedSettings from './ContentAdvancedSettings';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface ContentStrategyContainerProps {
  customer: Customer;
  onUpdate: () => void;
}

const ContentStrategyContainer = ({ customer, onUpdate }: ContentStrategyContainerProps) => {
  const [activeTab, setActiveTab] = useState('goals');
  
  const {
    settings,
    isLoading,
    savedTabs,
    handleSettingChange,
    handleMessageStyleToggle,
    handleVisualDesignChange,
    saveStrategy,
    resetSettings
  } = useContentStrategy(customer, onUpdate);

  // Add auto-save functionality
  useAutoSave({
    settings,
    onSave: saveStrategy,
    delay: 3000, // Auto-save after 3 seconds of inactivity
    enabled: true
  });

  const handleAdvancedSettingsUpdate = async (challenges: string[], aspirations: string) => {
    try {
      const { error } = await supabase
        .from('customers')
        .update({
          audience_challenges: challenges,
          audience_aspirations: aspirations,
          updated_at: new Date().toISOString()
        })
        .eq('id', customer.id);

      if (error) throw error;

      toast({
        title: "Advanced Settings Updated",
        description: "Audience targeting preferences have been saved successfully."
      });

      onUpdate();
    } catch (error: any) {
      console.error('Error updating advanced settings:', error);
      toast({
        title: "Update Failed",
        description: error.message || "Failed to save advanced settings.",
        variant: "destructive"
      });
    }
  };

  const handleSaveStrategy = async (): Promise<void> => {
    await saveStrategy();
  };

  return (
    <div className="space-y-6">
      <ContentStrategyCard
        customer={customer}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        settings={settings}
        isLoading={isLoading}
        savedTabs={savedTabs}
        onSettingChange={handleSettingChange}
        onMessageStyleToggle={handleMessageStyleToggle}
        onVisualDesignChange={handleVisualDesignChange}
        onSaveStrategy={handleSaveStrategy}
        onResetSettings={resetSettings}
      />

      <ContentAdvancedSettings 
        customer={customer}
        onUpdate={handleAdvancedSettingsUpdate}
      />
    </div>
  );
};

export default ContentStrategyContainer;
