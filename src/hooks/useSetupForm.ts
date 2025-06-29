
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface SetupData {
  fullName: string;
  email: string;
  company: string;
  wordpressUrl: string;
  wordpressUsername: string;
  wordpressPassword: string;
  youtubeApiKey: string;
}

export const useSetupForm = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [setupData, setSetupData] = useState<SetupData>({
    fullName: '',
    email: '',
    company: '',
    wordpressUrl: '',
    wordpressUsername: '',
    wordpressPassword: '',
    youtubeApiKey: ''
  });

  const handleInputChange = (field: string, value: string) => {
    setSetupData(prev => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    // Validate current step
    if (currentStep === 1) {
      if (!setupData.fullName || !setupData.email || !setupData.company) {
        toast({
          title: "Missing Information",
          description: "Please fill in all required fields.",
          variant: "destructive"
        });
        return;
      }
    } else if (currentStep === 2) {
      if (!setupData.wordpressUrl || !setupData.wordpressUsername || !setupData.wordpressPassword) {
        toast({
          title: "Missing Information",
          description: "Please fill in all WordPress connection details.",
          variant: "destructive"
        });
        return;
      }
    }

    if (currentStep < 2) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleComplete = async () => {
    if (!user) {
      toast({
        title: "Authentication Error",
        description: "Please log in to complete setup.",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Create or update customer record
      const { data: existingCustomer, error: fetchError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      let customerId;

      if (existingCustomer) {
        // Update existing customer
        const { error: updateError } = await supabase
          .from('customers')
          .update({
            full_name: setupData.fullName,
            email: setupData.email,
            company: setupData.company,
            wordpress_url: setupData.wordpressUrl,
            wordpress_username: setupData.wordpressUsername,
            wordpress_password: setupData.wordpressPassword,
            youtube_api_key: setupData.youtubeApiKey,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingCustomer.id);

        if (updateError) throw updateError;
        customerId = existingCustomer.id;
      } else {
        // Create new customer
        const { data: newCustomer, error: createError } = await supabase
          .from('customers')
          .insert({
            user_id: user.id,
            full_name: setupData.fullName,
            email: setupData.email,
            company: setupData.company,
            wordpress_url: setupData.wordpressUrl,
            wordpress_username: setupData.wordpressUsername,
            wordpress_password: setupData.wordpressPassword,
            youtube_api_key: setupData.youtubeApiKey
          })
          .select('id')
          .single();

        if (createError) throw createError;
        customerId = newCustomer.id;
      }

      toast({
        title: "Setup Complete!",
        description: "Your account has been successfully configured.",
      });

      // Navigate to articles page instead of dashboard to avoid 404
      navigate('/articles');

    } catch (error: any) {
      console.error('Setup error:', error);
      toast({
        title: "Setup Failed",
        description: error.message || "An error occurred during setup.",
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
    handleNext,
    handleComplete
  };
};
