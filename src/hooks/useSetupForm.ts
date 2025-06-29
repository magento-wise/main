
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

export interface SetupData {
  phone: string;
  company: string;
  industry: string;
  websiteUrl: string;
  wpSiteUrl: string;
  wpUsername: string;
  wpPassword: string;
  blogCategory: string;
  publishingMode: string;
  automationStatus: string;
  youtubeApiKey: string;
}

export const useSetupForm = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [setupData, setSetupData] = useState<SetupData>({
    phone: '',
    company: '',
    industry: '',
    websiteUrl: '',
    wpSiteUrl: '',
    wpUsername: '',
    wpPassword: '',
    blogCategory: '',
    publishingMode: 'automatic',
    automationStatus: 'active',
    youtubeApiKey: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleInputChange = (field: string, value: string) => {
    setSetupData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const validateStep = (step: number) => {
    switch (step) {
      case 1:
        return setupData.phone && setupData.industry;
      case 2:
        return setupData.wpSiteUrl && setupData.wpUsername && setupData.wpPassword;
      case 3:
        return setupData.youtubeApiKey;
      default:
        return true;
    }
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => prev + 1);
    } else {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields before continuing.",
        variant: "destructive"
      });
    }
  };

  const handleComplete = async () => {
    setIsSubmitting(true);

    try {
      if (!user) {
        throw new Error('User not authenticated');
      }

      console.log('Attempting to complete setup for user:', user.id);

      // First, check if customer record exists
      const { data: existingCustomer, error: checkError } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (checkError) {
        console.error('Error checking existing customer:', checkError);
        throw checkError;
      }

      console.log('Existing customer found:', existingCustomer);

      let customerData;

      if (existingCustomer) {
        // Update existing customer
        const { data, error } = await supabase
          .from('customers')
          .update({
            company: setupData.company,
            wordpress_url: setupData.wpSiteUrl,
            wordpress_username: setupData.wpUsername,
            wordpress_password: setupData.wpPassword, // TODO: Encrypt before storing
            wordpress_default_category: setupData.blogCategory || 'blog',
            publishing_mode: setupData.publishingMode as 'automatic' | 'manual',
            automation_status: setupData.automationStatus as 'active' | 'inactive',
            youtube_api_key: setupData.youtubeApiKey,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', user.id)
          .select()
          .single();

        if (error) throw error;
        customerData = data;
      } else {
        // Create new customer record
        console.log('Creating new customer record');
        const { data, error } = await supabase
          .from('customers')
          .insert({
            user_id: user.id,
            email: user.email || '',
            full_name: user.user_metadata?.full_name || user.email || '',
            company: setupData.company,
            wordpress_url: setupData.wpSiteUrl,
            wordpress_username: setupData.wpUsername,
            wordpress_password: setupData.wpPassword, // TODO: Encrypt before storing
            wordpress_default_category: setupData.blogCategory || 'blog',
            publishing_mode: setupData.publishingMode as 'automatic' | 'manual',
            automation_status: setupData.automationStatus as 'active' | 'inactive',
            youtube_api_key: setupData.youtubeApiKey
          })
          .select()
          .single();

        if (error) throw error;
        customerData = data;
      }

      console.log('Customer data updated/created:', customerData);

      toast({
        title: "Setup Complete! 🎉",
        description: "Your account is now configured. Welcome to Authority Rank!",
      });

      // Redirect to customer dashboard
      navigate('/customer-dashboard');

    } catch (error: any) {
      console.error('Setup error:', error);
      toast({
        title: "Setup Failed",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    currentStep,
    setCurrentStep,
    setupData,
    isSubmitting,
    handleInputChange,
    validateStep,
    handleNext,
    handleComplete
  };
};
