
import { useState, useEffect } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Customer } from '@/types/customer';
import { StrategySettings, defaultSettings, defaultSections } from './types';

export const useStrategySettings = (customer: Customer, onUpdate: () => void) => {
  const [settings, setSettings] = useState<StrategySettings>(defaultSettings);
  const [isLoading, setIsLoading] = useState(false);
  const [savedTabs, setSavedTabs] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadStrategySettings();
  }, [customer.id]);

  // Auto-save when settings change
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (settings !== defaultSettings) {
        autoSaveSettings();
      }
    }, 2000); // Auto-save after 2 seconds of inactivity

    return () => clearTimeout(timeoutId);
  }, [settings, customer.id]);

  const loadStrategySettings = async () => {
    try {
      console.log('Loading strategy settings for customer:', customer.id);
      
      const { data, error } = await supabase
        .from('customers')
        .select('strategy_settings')
        .eq('id', customer.id)
        .single();

      if (error) {
        console.error('Error loading strategy settings:', error);
        return;
      }

      if (data?.strategy_settings) {
        const strategyData = data.strategy_settings as Record<string, any>;
        const loadedSettings: StrategySettings = {
          ...defaultSettings,
          ...strategyData,
          enableLLMO: strategyData.enableLLMO ?? false,
          audienceProfile: {
            ...defaultSettings.audienceProfile,
            ...strategyData.audienceProfile,
            companySize: strategyData.audienceProfile?.companySize || 'not-available'
          },
          visualDesign: {
            ...defaultSettings.visualDesign,
            ...strategyData.visualDesign,
            visual_elements: Array.isArray(strategyData.visualDesign?.visual_elements) 
              ? strategyData.visualDesign.visual_elements 
              : []
          },
          messageStyle: Array.isArray(strategyData.messageStyle) ? strategyData.messageStyle : ['authoritative'],
          language: strategyData.language || defaultSettings.language,
          customPrompt: strategyData.customPrompt || defaultSettings.customPrompt,
          articleStructure: {
            sections: Array.isArray(strategyData.articleStructure?.sections) 
              ? strategyData.articleStructure.sections 
              : defaultSections,
            template: strategyData.articleStructure?.template || null,
            structureEnabled: strategyData.articleStructure?.structureEnabled ?? true
          }
        };
        
        console.log('Loaded strategy settings:', loadedSettings);
        setSettings(loadedSettings);
        setSavedTabs(new Set(['goals', 'psychology', 'demographics', 'structure', 'visual']));
      } else {
        console.log('No strategy settings found, using defaults');
        setSettings(defaultSettings);
      }
    } catch (error) {
      console.error('Error loading strategy settings:', error);
    }
  };

  const autoSaveSettings = async () => {
    try {
      console.log('Auto-saving strategy settings...');
      
      const settingsForDb = {
        contentGoal: settings.contentGoal,
        messageStyle: Array.isArray(settings.messageStyle) ? settings.messageStyle : ['authoritative'],
        language: settings.language,
        enableLLMO: settings.enableLLMO,
        audienceProfile: settings.audienceProfile,
        contentDepth: settings.contentDepth,
        communicationStyle: settings.communicationStyle,
        campaignStrategy: settings.campaignStrategy,
        contentLength: settings.contentLength,
        customPrompt: settings.customPrompt || '',
        visualDesign: {
          ...settings.visualDesign,
          visual_elements: Array.isArray(settings.visualDesign?.visual_elements) 
            ? settings.visualDesign.visual_elements 
            : []
        },
        articleStructure: settings.articleStructure
      };

      const { error } = await supabase
        .from('customers')
        .update({
          strategy_settings: settingsForDb as any,
          updated_at: new Date().toISOString()
        })
        .eq('id', customer.id);

      if (error) {
        console.error('Auto-save error:', error);
        return;
      }

      console.log('Strategy settings auto-saved successfully');
      setSavedTabs(new Set(['goals', 'psychology', 'demographics', 'structure', 'visual']));
    } catch (error) {
      console.error('Auto-save failed:', error);
    }
  };

  const saveStrategy = async (settingsToSave: StrategySettings) => {
    setIsLoading(true);
    try {
      console.log('Manually saving strategy settings:', settingsToSave);
      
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
        customPrompt: settingsToSave.customPrompt || '',
        visualDesign: {
          ...settingsToSave.visualDesign,
          visual_elements: Array.isArray(settingsToSave.visualDesign?.visual_elements) 
            ? settingsToSave.visualDesign.visual_elements 
            : []
        },
        articleStructure: settingsToSave.articleStructure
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
        description: "Your content strategy and article structure have been updated successfully."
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
