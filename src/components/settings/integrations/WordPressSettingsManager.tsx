
import React, { useState, useEffect } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Customer } from '@/types/customer';
import { defaultSettings, StrategySettings } from '@/hooks/strategy/types';
import { WordPressSettings } from '../IntegrationTypes';
import { testBasicAuthPlugin } from '../diagnostics/tests/BasicAuthTester';

export const useWordPressSettingsManager = () => {
  const { user } = useAuth();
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

  // Load customer data on component mount
  useEffect(() => {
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
            brand_settings: (data.brand_settings as Record<string, any>) || {},
            strategy_settings: data.strategy_settings ? (data.strategy_settings as unknown as StrategySettings) : defaultSettings,
            airtable_table_id: data.airtable_table_id,
            activepieces_workflow_id: data.activepieces_workflow_id,
            audience_challenges: data.audience_challenges || [],
            audience_aspirations: data.audience_aspirations || '',
            website_analysis_data: (data.website_analysis_data as Record<string, any>) || {},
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

  // Auto-save WordPress settings whenever they change
  useEffect(() => {
    const autoSaveSettings = async () => {
      if (!customer || !user) return;
      
      // Only auto-save if we have actual data to save (not empty initial state)
      if (!wpSettings.wordpress_url && !wpSettings.wordpress_username && !wpSettings.company) {
        return;
      }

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

      } catch (error) {
        console.error('Auto-save failed:', error);
      }
    };

    // Debounce auto-save to avoid too many requests
    const timeoutId = setTimeout(autoSaveSettings, 1000);
    return () => clearTimeout(timeoutId);
  }, [wpSettings, customer, user]);

  const handleWpInputChange = (field: string, value: string) => {
    setWpSettings(prev => ({ ...prev, [field]: value }));
  };

  const saveWordPressSettings = async () => {
    if (!customer) return;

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
      // Test connection first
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
        // IMPORTANT: Don't reset form data on connection failure
        // User data is already auto-saved, just show the error
        throw new Error(connectionResult.error || 'WordPress connection test failed');
      }

      // Connection successful
      toast({
        title: "Connection successful!",
        description: "WordPress settings verified and saved.",
      });

    } catch (error: any) {
      console.error('Error testing connection:', error);
      
      // PRESERVE USER INPUT - Don't reset wpSettings here
      // Data is already auto-saved, just show helpful error message
      
      let errorMessage = error.message;
      let suggestion = '';
      
      if (error.message.includes('Failed to fetch') || error.message.includes('CORS')) {
        errorMessage = 'Connection failed due to CORS restrictions.';
        suggestion = 'Your settings have been saved. Please check that your WordPress URL is correct and accessible.';
      } else if (error.message.includes('401')) {
        errorMessage = 'Invalid WordPress credentials.';
        suggestion = 'Your settings have been saved. Please check your username and password.';
      } else if (error.message.includes('404')) {
        errorMessage = 'WordPress REST API not found.';
        suggestion = 'Your settings have been saved. Please verify your WordPress URL is correct.';
      } else {
        suggestion = 'Your settings have been saved. You can try the connection test again.';
      }
      
      toast({
        title: "Connection test failed",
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
    handleWpInputChange,
    saveWordPressSettings
  };
};
