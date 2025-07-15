
import { useState } from 'react';
import { Customer } from '@/types/customer';
import { useContentStrategy } from '@/hooks/strategy/useContentStrategy';
import { useAutoSave } from '@/hooks/strategy/useAutoSave';
import ContentStrategyCard from './ContentStrategyCard';
import ContentAdvancedSettings from './ContentAdvancedSettings';
import CustomInstructionsBlock from './CustomInstructionsBlock';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import AutoSaveIndicator from './AutoSaveIndicator';

interface ContentStrategyContainerProps {
  customer: Customer;
  onUpdate: () => void;
}

const ContentStrategyContainer = ({ customer, onUpdate }: ContentStrategyContainerProps) => {
  const [activeTab, setActiveTab] = useState('goals');
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  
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

  // Enhanced auto-save with popup messages
  const handleAutoSave = async () => {
    setAutoSaveStatus('saving');
    
    // Show saving toast
    toast({
      title: "Auto-saving...",
      description: "Your content strategy changes are being saved.",
      duration: 2000,
    });

    try {
      await saveStrategy();
      setAutoSaveStatus('saved');
      setLastSaved(new Date());
      
      // Show success toast
      toast({
        title: "Auto-saved ✓",
        description: "Your content strategy has been saved automatically.",
        duration: 3000,
      });
      
      // Reset status after showing success
      setTimeout(() => {
        setAutoSaveStatus('idle');
      }, 3000);
      
    } catch (error) {
      setAutoSaveStatus('error');
      console.error('Auto-save failed:', error);
      
      // Show error toast
      toast({
        title: "Auto-save failed",
        description: "There was an issue saving your changes. Please try saving manually.",
        variant: "destructive",
        duration: 5000,
      });
      
      // Reset error status
      setTimeout(() => {
        setAutoSaveStatus('idle');
      }, 5000);
    }
  };

  // Add auto-save functionality with enhanced feedback
  useAutoSave({
    settings,
    onSave: handleAutoSave,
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
    setAutoSaveStatus('saving');
    
    toast({
      title: "Saving strategy...",
      description: "Your content strategy is being saved.",
      duration: 2000,
    });

    try {
      await saveStrategy();
      setAutoSaveStatus('saved');
      setLastSaved(new Date());
      
      toast({
        title: "Strategy Saved Successfully ✓",
        description: "All your content strategy settings have been saved.",
        duration: 3000,
      });
      
      setTimeout(() => {
        setAutoSaveStatus('idle');
      }, 3000);
      
    } catch (error) {
      setAutoSaveStatus('error');
      console.error('Manual save failed:', error);
      
      toast({
        title: "Save Failed",
        description: "There was an issue saving your strategy. Please try again.",
        variant: "destructive",
        duration: 5000,
      });
      
      setTimeout(() => {
        setAutoSaveStatus('idle');
      }, 5000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Auto-save status indicator */}
      <AutoSaveIndicator 
        status={autoSaveStatus}
        lastSaved={lastSaved}
      />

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
        autoSaveStatus={autoSaveStatus}
      />

      <CustomInstructionsBlock />
      
      <ContentAdvancedSettings 
        customer={customer}
        onUpdate={handleAdvancedSettingsUpdate}
      />
    </div>
  );
};

export default ContentStrategyContainer;
