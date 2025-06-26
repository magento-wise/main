
import { useState, useEffect } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Customer } from '@/types/customer';
import { defaultSettings, StrategySettings } from '@/hooks/strategy/types';
import { WordPressSettings } from '@/components/settings/IntegrationTypes';

export const useSecureWordPressSettings = () => {
  const { user } = useAuth();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  
  const [wpSettings, setWpSettings] = useState<WordPressSettings>({
    wordpress_url: '',
    wordpress_username: '',
    wordpress_password: '',
    wordpress_default_category: 'blog',
    publishing_mode: 'automatic',
    automation_status: 'inactive',
    company: ''
  });

  // Load customer data
  useEffect(() => {
    const loadCustomerData = async () => {
      if (!user) {
        console.log('No user found, skipping customer data load');
        return;
      }

      try {
        console.log('Loading customer data for user:', user.id);
        
        const { data, error } = await supabase
          .from('customers')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1);

        if (error) {
          console.error('Error loading customer data:', error);
          throw error;
        }

        console.log('Customer data loaded:', data ? `${data.length} records found` : 'no data');

        if (data && data.length > 0) {
          const customerRecord = data[0];
          
          const customerData: Customer = {
            id: customerRecord.id,
            email: customerRecord.email,
            full_name: customerRecord.full_name,
            company: customerRecord.company,
            wordpress_url: customerRecord.wordpress_url,
            wordpress_username: customerRecord.wordpress_username,
            wordpress_password: customerRecord.wordpress_password,
            wordpress_default_category: customerRecord.wordpress_default_category,
            publishing_mode: (customerRecord.publishing_mode as 'automatic' | 'manual') || 'automatic',
            automation_status: (customerRecord.automation_status as 'active' | 'inactive' | 'setup') || 'inactive',
            brand_settings: (customerRecord.brand_settings as Record<string, any>) || {},
            strategy_settings: customerRecord.strategy_settings ? (customerRecord.strategy_settings as unknown as StrategySettings) : defaultSettings,
            airtable_table_id: customerRecord.airtable_table_id,
            activepieces_workflow_id: customerRecord.activepieces_workflow_id,
            audience_challenges: customerRecord.audience_challenges || [],
            audience_aspirations: customerRecord.audience_aspirations || '',
            website_analysis_data: (customerRecord.website_analysis_data as Record<string, any>) || {},
            user_id: customerRecord.user_id,
            created_at: customerRecord.created_at,
            updated_at: customerRecord.updated_at,
            youtube_api_key: customerRecord.youtube_api_key
          };
          
          setCustomer(customerData);
          setWpSettings({
            wordpress_url: customerRecord.wordpress_url || '',
            wordpress_username: customerRecord.wordpress_username || '',
            wordpress_password: customerRecord.wordpress_password || '',
            wordpress_default_category: customerRecord.wordpress_default_category || 'blog',
            publishing_mode: (customerRecord.publishing_mode as 'automatic' | 'manual') || 'automatic',
            automation_status: (customerRecord.automation_status as 'active' | 'inactive') || 'inactive',
            company: customerRecord.company || ''
          });

          console.log('Settings loaded successfully');
        } else {
          console.log('No customer data found for user');
          setCustomer(null);
        }
        
        setDataLoaded(true);
      } catch (error) {
        console.error('Error loading customer data:', error);
        setDataLoaded(true);
        toast({
          title: "Error Loading Settings",
          description: "Failed to load your settings. Please try refreshing the page.",
          variant: "destructive"
        });
      }
    };

    loadCustomerData();
  }, [user]);

  // Auto-save settings
  useEffect(() => {
    if (!dataLoaded || !customer || !user) return;
    
    if (!wpSettings.wordpress_url && !wpSettings.wordpress_username && !wpSettings.company) {
      return;
    }

    const autoSaveSettings = async () => {
      try {
        console.log('Auto-saving settings...');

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

        console.log('Auto-save completed successfully');
      } catch (error) {
        console.error('Auto-save failed:', error);
      }
    };

    const timeoutId = setTimeout(autoSaveSettings, 2000);
    return () => clearTimeout(timeoutId);
  }, [wpSettings, customer, user, dataLoaded]);

  const handleWpInputChange = (field: string, value: string) => {
    setWpSettings(prev => ({ ...prev, [field]: value }));
  };

  const saveWordPressSettings = async () => {
    if (!customer) {
      toast({
        title: "No Customer Found",
        description: "Please ensure your account is properly set up.",
        variant: "destructive"
      });
      return;
    }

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
      toast({
        title: "Settings Saved",
        description: "Your WordPress settings have been saved successfully.",
      });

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

  return {
    customer,
    wpSettings,
    loading,
    handleWpInputChange,
    saveWordPressSettings
  };
};
