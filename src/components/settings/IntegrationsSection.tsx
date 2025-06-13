
import React, { useState } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import SetupInstructionsPanel from './SetupInstructionsPanel';
import ConnectionStatusPanel from './ConnectionStatusPanel';
import AdvancedPublishingOptions from './AdvancedPublishingOptions';
import AIIntegrationsCard from './AIIntegrationsCard';
import WordPressConnectionCard from './WordPressConnectionCard';
import { Customer } from '@/types/customer';
import { defaultSettings } from '@/hooks/strategy/types';
import { Integration, WordPressSettings, AdvancedPublishingSettings } from './IntegrationTypes';

const IntegrationsSection = () => {
  const { user } = useAuth();
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(false);
  
  const [wpSettings, setWpSettings] = useState<WordPressSettings>({
    wordpress_url: '',
    wordpress_username: '',
    wordpress_password: '',
    wordpress_default_category: 'blog',
    publishing_mode: 'automatic',
    automation_status: 'inactive',
    company: ''
  });

  const [advancedSettings, setAdvancedSettings] = useState<AdvancedPublishingSettings>({
    defaultAuthor: 'admin',
    defaultStatus: 'publish',
    featuredImageEnabled: true,
    seoFieldsEnabled: true,
    customFields: '',
    publishingFrequency: 'unlimited',
    timeZone: 'UTC',
    bulkScheduleEnabled: false
  });

  // Load customer data on component mount
  React.useEffect(() => {
    const loadCustomerData = async () => {
      if (!user) return;

      try {
        const { data, error } = await supabase
          .from('customers')
          .select('*')
          .eq('user_id', user.id)
          .single();

        if (error) throw error;

        if (data) {
          // Ensure proper type casting for the database response
          const customerData: Customer = {
            id: data.id,
            email: data.email,
            full_name: data.full_name,
            company: data.company,
            wordpress_url: data.wordpress_url,
            wordpress_username: data.wordpress_username,
            wordpress_password: data.wordpress_password,
            wordpress_default_category: data.wordpress_default_category,
            publishing_mode: (data.publishing_mode as 'automatic' | 'manual') || 'automatic',
            automation_status: (data.automation_status as 'active' | 'inactive' | 'setup') || 'inactive',
            brand_settings: data.brand_settings || {},
            strategy_settings: data.strategy_settings ? (data.strategy_settings as Customer['strategy_settings']) : defaultSettings,
            airtable_table_id: data.airtable_table_id,
            activepieces_workflow_id: data.activepieces_workflow_id,
            user_id: data.user_id,
            created_at: data.created_at,
            updated_at: data.updated_at,
            youtube_api_key: data.youtube_api_key
          };
          
          setCustomer(customerData);
          setWpSettings({
            wordpress_url: data.wordpress_url || '',
            wordpress_username: data.wordpress_username || '',
            wordpress_password: data.wordpress_password || '',
            wordpress_default_category: data.wordpress_default_category || 'blog',
            publishing_mode: (data.publishing_mode as 'automatic' | 'manual') || 'automatic',
            automation_status: (data.automation_status as 'active' | 'inactive') || 'inactive',
            company: data.company || ''
          });
        }
      } catch (error) {
        console.error('Error loading customer data:', error);
      }
    };

    loadCustomerData();
  }, [user]);

  const handleIntegrationAdded = (integration: Integration) => {
    setIntegrations(prev => [...prev, integration]);
  };

  const handleDeleteIntegration = (id: string) => {
    setIntegrations(prev => prev.filter(integration => integration.id !== id));
  };

  const handleWpInputChange = (field: string, value: string) => {
    setWpSettings(prev => ({ ...prev, [field]: value }));
  };

  const handleAdvancedSettingChange = (field: string, value: any) => {
    setAdvancedSettings(prev => ({ ...prev, [field]: value }));
  };

  const saveWordPressSettings = async () => {
    if (!customer) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('customers')
        .update({
          company: wpSettings.company,
          wordpress_url: wpSettings.wordpress_url,
          wordpress_username: wpSettings.wordpress_username,
          wordpress_password: wpSettings.wordpress_password,
          wordpress_default_category: wpSettings.wordpress_default_category,
          publishing_mode: wpSettings.publishing_mode,
          automation_status: wpSettings.automation_status,
          updated_at: new Date().toISOString()
        })
        .eq('id', customer.id);

      if (error) throw error;

      toast({
        title: "Settings saved!",
        description: "Your WordPress settings have been updated successfully",
      });

      // Update local customer state with proper typing
      setCustomer(prev => prev ? { 
        ...prev, 
        company: wpSettings.company,
        wordpress_url: wpSettings.wordpress_url,
        wordpress_username: wpSettings.wordpress_username,
        wordpress_password: wpSettings.wordpress_password,
        wordpress_default_category: wpSettings.wordpress_default_category,
        publishing_mode: wpSettings.publishing_mode,
        automation_status: wpSettings.automation_status as 'active' | 'inactive' | 'setup'
      } : null);

    } catch (error: any) {
      console.error('Error saving settings:', error);
      toast({
        title: "Error saving settings",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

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
