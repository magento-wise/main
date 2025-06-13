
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
        description: "Verifying WordPress credentials before saving.",
      });

      const connectionResult = await testBasicAuthPlugin(
        wpSettings.wordpress_url,
        wpSettings.wordpress_username,
        wpSettings.wordpress_password
      );

      if (!connectionResult.success) {
        throw new Error(connectionResult.error || 'WordPress connection test failed');
      }

      // Connection successful, proceed with saving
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
        title: "Settings saved successfully!",
        description: "WordPress connection verified and settings updated.",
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
      
      // Provide helpful error messages based on the error
      let errorMessage = error.message;
      if (error.message.includes('Failed to fetch') || error.message.includes('CORS')) {
        errorMessage = 'Connection failed due to CORS restrictions. Please check the CORS Help tab for solutions.';
      } else if (error.message.includes('401')) {
        errorMessage = 'Invalid WordPress credentials. Please check your username and password.';
      } else if (error.message.includes('404')) {
        errorMessage = 'WordPress REST API not found. Please verify your WordPress URL.';
      }
      
      toast({
        title: "Save failed",
        description: errorMessage,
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
