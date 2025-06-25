
import { useState, useEffect } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Customer } from '@/types/customer';
import { defaultSettings } from '@/hooks/strategy/types';
import { WordPressSettings } from '@/components/settings/IntegrationTypes';
import { encryptSensitiveData, decryptSensitiveData, logAuditAction } from '@/utils/securityUtils';
import { validateWordPressConnection } from '@/utils/wordpressApiUtils';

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

  // Load customer data with enhanced error handling
  useEffect(() => {
    const loadCustomerData = async () => {
      if (!user) {
        console.log('No user found, skipping customer data load');
        return;
      }

      try {
        console.log('Loading customer data for user:', user.id);
        
        // Get the most recent customer record for this user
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
          const customerRecord = data[0]; // Take the most recent record
          
          // Handle decryption safely
          let decryptedPassword = '';
          if (customerRecord.wordpress_password) {
            try {
              decryptedPassword = await decryptSensitiveData(customerRecord.wordpress_password);
            } catch (decryptError) {
              console.error('Error decrypting password, using as-is:', decryptError);
              // If decryption fails, treat as plain text (might be unencrypted)
              decryptedPassword = customerRecord.wordpress_password;
            }
          }

          const customerData: Customer = {
            id: customerRecord.id,
            email: customerRecord.email,
            full_name: customerRecord.full_name,
            company: customerRecord.company,
            wordpress_url: customerRecord.wordpress_url,
            wordpress_username: customerRecord.wordpress_username,
            wordpress_password: decryptedPassword,
            wordpress_default_category: customerRecord.wordpress_default_category,
            publishing_mode: (customerRecord.publishing_mode as 'automatic' | 'manual') || 'automatic',
            automation_status: (customerRecord.automation_status as 'active' | 'inactive' | 'setup') || 'inactive',
            brand_settings: customerRecord.brand_settings || {},
            strategy_settings: customerRecord.strategy_settings ? (customerRecord.strategy_settings as Customer['strategy_settings']) : defaultSettings,
            airtable_table_id: customerRecord.airtable_table_id,
            activepieces_workflow_id: customerRecord.activepieces_workflow_id,
            user_id: customerRecord.user_id,
            created_at: customerRecord.created_at,
            updated_at: customerRecord.updated_at,
            youtube_api_key: customerRecord.youtube_api_key
          };
          
          setCustomer(customerData);
          setWpSettings({
            wordpress_url: customerRecord.wordpress_url || '',
            wordpress_username: customerRecord.wordpress_username || '',
            wordpress_password: decryptedPassword,
            wordpress_default_category: customerRecord.wordpress_default_category || 'blog',
            publishing_mode: (customerRecord.publishing_mode as 'automatic' | 'manual') || 'automatic',
            automation_status: (customerRecord.automation_status as 'active' | 'inactive') || 'inactive',
            company: customerRecord.company || ''
          });

          console.log('Settings loaded successfully');
        } else {
          console.log('No customer data found for user');
          // Reset to default settings if no customer found
          setCustomer(null);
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

  // Auto-save with encryption - only run after initial data is loaded
  useEffect(() => {
    if (!dataLoaded || !customer || !user) return;
    
    // Only auto-save if we have actual changes to save
    if (!wpSettings.wordpress_url && !wpSettings.wordpress_username && !wpSettings.company) {
      return;
    }

    const autoSaveSettings = async () => {
      try {
        console.log('Auto-saving settings...');
        
        // Encrypt sensitive data before saving
        const encryptedPassword = wpSettings.wordpress_password 
          ? await encryptSensitiveData(wpSettings.wordpress_password)
          : '';

        const { error } = await supabase
          .from('customers')
          .update({
            company: wpSettings.company,
            wordpress_url: wpSettings.wordpress_url,
            wordpress_username: wpSettings.wordpress_username,
            wordpress_password: encryptedPassword,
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

        // Log the settings update
        await logAuditAction(
          'WORDPRESS_SETTINGS_UPDATED',
          'customers',
          customer.id,
          undefined,
          {
            wordpress_url: wpSettings.wordpress_url,
            wordpress_username: wpSettings.wordpress_username,
            publishing_mode: wpSettings.publishing_mode,
            automation_status: wpSettings.automation_status
          }
        );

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

        console.log('Auto-save completed successfully');
      } catch (error) {
        console.error('Auto-save failed:', error);
      }
    };

    // Debounce auto-save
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
      // Test connection with secure validation
      toast({
        title: "Testing connection...",
        description: "Verifying WordPress credentials securely.",
      });

      const connectionResult = await validateWordPressConnection(customer.id);

      if (!connectionResult.success) {
        throw new Error(connectionResult.error || 'WordPress connection test failed');
      }

      // Log successful connection test
      await logAuditAction(
        'WORDPRESS_CONNECTION_TESTED',
        'customers',
        customer.id,
        undefined,
        {
          success: true,
          wordpress_url: wpSettings.wordpress_url,
          user: connectionResult.user
        }
      );

      toast({
        title: "Connection successful!",
        description: "WordPress settings verified and saved securely.",
      });

    } catch (error: any) {
      console.error('Error testing connection:', error);
      
      // Log failed connection attempt
      await logAuditAction(
        'WORDPRESS_CONNECTION_FAILED',
        'customers',
        customer.id,
        undefined,
        {
          error: error.message,
          wordpress_url: wpSettings.wordpress_url,
          wordpress_username: wpSettings.wordpress_username
        }
      );
      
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
      } else if (error.message.includes('Rate limit')) {
        errorMessage = 'Rate limit exceeded.';
        suggestion = 'Please wait a moment before testing the connection again.';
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
