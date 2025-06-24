
import React, { useState, useEffect } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Customer } from '@/types/customer';
import { defaultSettings } from '@/hooks/strategy/types';
import { WordPressSettings } from '../IntegrationTypes';
import { testBasicAuthPlugin } from '../diagnostics/tests/BasicAuthTester';

export const useWordPressSettingsManager = () => {
  const { user } = useAuth();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  
  const [wpSettings, setWpSettings] = useState<WordPressSettings>({
    wordpress_url: '',
    wordpress_username: '',
    wordpress_password: '',
    wordpress_default_category: 'blog',
    publishing_mode: 'automatic',
    automation_status: 'inactive',
    company: ''
  });

  // Load customer data on component mount
  useEffect(() => {
    const loadCustomerData = async () => {
      if (!user) return;

      try {
        console.log('Loading customer data for user:', user.id);
        
        const { data, error } = await supabase
          .from('customers')
          .select('*')
          .eq('user_id', user.id)
          .single();

        if (error && error.code !== 'PGRST116') {
          console.error('Error loading customer data:', error);
          return;
        }

        if (data) {
          console.log('Customer data loaded:', {
            id: data.id,
            company: data.company,
            wordpress_url: data.wordpress_url,
            wordpress_username: data.wordpress_username,
            hasPassword: !!data.wordpress_password
          });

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
          
          // Update wpSettings with the loaded data
          const loadedSettings: WordPressSettings = {
            wordpress_url: data.wordpress_url || '',
            wordpress_username: data.wordpress_username || '',
            wordpress_password: data.wordpress_password || '',
            wordpress_default_category: data.wordpress_default_category || 'blog',
            publishing_mode: (data.publishing_mode as 'automatic' | 'manual') || 'automatic',
            automation_status: (data.automation_status as 'active' | 'inactive') || 'inactive',
            company: data.company || ''
          };
          
          console.log('Setting wpSettings to loaded data:', loadedSettings);
          setWpSettings(loadedSettings);
        } else {
          console.log('No customer data found, using defaults');
          // Reset to defaults if no customer data
          setWpSettings({
            wordpress_url: '',
            wordpress_username: '',
            wordpress_password: '',
            wordpress_default_category: 'blog',
            publishing_mode: 'automatic',
            automation_status: 'inactive',
            company: ''
          });
        }
      } catch (error) {
        console.error('Error loading customer data:', error);
      } finally {
        setInitialLoad(false);
      }
    };

    loadCustomerData();
  }, [user]);

  // Auto-save WordPress settings whenever they change (with debounce)
  useEffect(() => {
    const autoSaveSettings = async () => {
      if (!customer || !user || initialLoad) {
        console.log('Skipping auto-save:', { hasCustomer: !!customer, hasUser: !!user, initialLoad });
        return;
      }
      
      // Only auto-save if we have meaningful data changes
      const hasChanges = 
        wpSettings.wordpress_url !== (customer.wordpress_url || '') ||
        wpSettings.wordpress_username !== (customer.wordpress_username || '') ||
        wpSettings.wordpress_password !== (customer.wordpress_password || '') ||
        wpSettings.wordpress_default_category !== (customer.wordpress_default_category || 'blog') ||
        wpSettings.publishing_mode !== customer.publishing_mode ||
        wpSettings.automation_status !== customer.automation_status ||
        wpSettings.company !== (customer.company || '');

      if (!hasChanges) {
        console.log('No changes detected, skipping auto-save');
        return;
      }

      console.log('Auto-saving WordPress settings:', wpSettings);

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

        if (error) {
          console.error('Auto-save error:', error);
          return;
        }

        console.log('WordPress settings auto-saved successfully');

        // Update local customer state to match saved data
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

        // Show subtle success indicator
        toast({
          title: "Settings auto-saved",
          description: "Your WordPress settings have been saved automatically.",
          duration: 2000
        });

      } catch (error) {
        console.error('Auto-save failed:', error);
        toast({
          title: "Auto-save failed",
          description: "There was an issue saving your settings. Please try the save button.",
          variant: "destructive"
        });
      }
    };

    // Debounce auto-save to avoid too many requests
    const timeoutId = setTimeout(autoSaveSettings, 1500);
    return () => clearTimeout(timeoutId);
  }, [wpSettings, customer, user, initialLoad]);

  const handleWpInputChange = (field: string, value: string) => {
    console.log(`WordPress setting changed: ${field} = ${value}`);
    setWpSettings(prev => ({ ...prev, [field]: value }));
  };

  const saveWordPressSettings = async () => {
    if (!customer || !user) {
      toast({
        title: "Authentication Error",
        description: "Please log in to save settings.",
        variant: "destructive"
      });
      return;
    }

    // Validate required fields
    if (!wpSettings.wordpress_url || !wpSettings.wordpress_username || !wpSettings.wordpress_password) {
      toast({
        title: "Missing Information",
        description: "Please fill in all WordPress connection details.",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    
    try {
      console.log('Manually saving WordPress settings:', wpSettings);
      
      // First save the settings
      const { error: saveError } = await supabase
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

      if (saveError) {
        throw new Error(`Failed to save settings: ${saveError.message}`);
      }

      console.log('Settings saved successfully, testing connection...');

      // Test connection after saving
      toast({
        title: "Testing connection...",
        description: "Verifying WordPress credentials.",
      });

      const connectionResult = await testBasicAuthPlugin(
        wpSettings.wordpress_url,
        wpSettings.wordpress_username,
        wpSettings.wordpress_password
      );

      if (!connectionResult.success) {
        // Settings are saved but connection failed
        toast({
          title: "Settings saved, connection test failed",
          description: connectionResult.error || 'WordPress connection test failed. Please check your credentials.',
          variant: "destructive"
        });
      } else {
        // Both save and connection successful
        toast({
          title: "Success!",
          description: "WordPress settings saved and connection verified.",
        });
      }

      // Update local customer state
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
      console.error('Error saving/testing WordPress settings:', error);
      
      let errorMessage = error.message || 'Failed to save WordPress settings';
      let suggestion = 'Please try again or check your connection.';
      
      if (error.message.includes('Failed to fetch') || error.message.includes('CORS')) {
        errorMessage = 'Connection failed due to CORS restrictions.';
        suggestion = 'Settings saved. Please check that your WordPress URL is correct and accessible.';
      } else if (error.message.includes('401')) {
        errorMessage = 'Invalid WordPress credentials.';
        suggestion = 'Settings saved. Please check your username and password.';
      } else if (error.message.includes('404')) {
        errorMessage = 'WordPress REST API not found.';
        suggestion = 'Settings saved. Please verify your WordPress URL is correct.';
      }
      
      toast({
        title: "Error",
        description: `${errorMessage} ${suggestion}`,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return {
    customer,
    wpSettings,
    loading,
    initialLoad,
    handleWpInputChange,
    saveWordPressSettings
  };
};
