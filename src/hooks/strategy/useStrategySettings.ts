
import { useState, useEffect } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Customer } from '@/types/customer';
import { StrategySettings, defaultSettings } from './types';

export const useStrategySettings = (customer: Customer, onUpdate: () => void) => {
  const [settings, setSettings] = useState<StrategySettings>(defaultSettings);
  const [isLoading, setIsLoading] = useState(false);
  const [savedTabs, setSavedTabs] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadStrategySettings();
  }, [customer.id]);

  const loadStrategySettings = async () => {
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('strategy_settings')
        .eq('id', customer.id)
        .single();

      if (error) throw error;

      if (data?.strategy_settings) {
        const strategyData = data.strategy_settings as Record<string, any>;
        const loadedSettings: StrategySettings = {
          ...defaultSettings,
          ...strategyData,
          enableLLMO: strategyData.enableLLMO ?? false,
          audienceProfile: {
            ...defaultSettings.audienceProfile,
            ...strategyData.audienceProfile
          },
          visualDesign: {
            ...defaultSettings.visualDesign,
            ...strategyData.visualDesign,
            visual_elements: Array.isArray(strategyData.visualDesign?.visual_elements) 
              ? strategyData.visualDesign.visual_elements 
              : []
          },
          messageStyle: Array.isArray(strategyData.messageStyle) ? strategyData.messageStyle : ['authoritative'],
          language: strategyData.language || defaultSettings.language
        };
        
        setSettings(loadedSettings);
        setSavedTabs(new Set(['goals', 'psychology', 'demographics', 'structure', 'visual']));
      }
    } catch (error) {
      console.error('Error loading strategy settings:', error);
    }
  };

  const saveStrategy = async (settingsToSave: StrategySettings) => {
    setIsLoading(true);
    try {
      const settingsForDb = {
        contentGoal: settingsToSave.contentGoal,
        messageStyle: Array.isArray(settingsToSave.messageStyle) ? settingsToSave.messageStyle : ['authoritative'],
        language: settingsToSave.language,
        enableLLMO: settingsToSave.enableLLMO,
        audienceProfile: settingsToSave.audienceProfile,
        contentDepth: settingsToSave.contentDepth,
        communicationStyle: settingsToSave.communicationStyle,
        campaignStrategy: settingsToSave.campaignStrategy,
        contentLength: settingsToSave.contentLength,
        customPrompt: settingsToSave.customPrompt,
        visualDesign: {
          ...settingsToSave.visualDesign,
          visual_elements: Array.isArray(settingsToSave.visualDesign?.visual_elements) 
            ? settingsToSave.visualDesign.visual_elements 
            : []
        }
      };

      const { error } = await supabase
        .from('customers')
        .update({
          strategy_settings: settingsForDb as any,
          updated_at: new Date().toISOString()
        })
        .eq('id', customer.id);

      if (error) throw error;

      toast({
        title: "Strategy Saved",
        description: "Your content strategy has been updated successfully."
      });

      setSavedTabs(new Set(['goals', 'psychology', 'demographics', 'structure', 'visual']));
      onUpdate();
    } catch (error: any) {
      console.error('Error saving strategy:', error);
      toast({
        title: "Save Failed",
        description: error.message || "Failed to save strategy settings.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const resetSettings = () => {
    setSettings(defaultSettings);
    setSavedTabs(new Set());
  };

  return {
    settings,
    setSettings,
    isLoading,
    savedTabs,
    setSavedTabs,
    saveStrategy,
    resetSettings
  };
};
