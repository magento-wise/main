import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface BannerPrompt {
  id: string;
  user_id: string;
  customer_id: string;
  prompt_name: string;
  base_prompt_template: string;
  custom_instructions?: string;
  technical_specifications?: string;
  style_preferences: any;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const useBannerPrompts = () => {
  const { user } = useAuth();
  const [bannerPrompts, setBannerPrompts] = useState<BannerPrompt[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPrompt, setCurrentPrompt] = useState<BannerPrompt | null>(null);

  // Fetch user's banner prompts
  const fetchBannerPrompts = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('banner_generation_prompts')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setBannerPrompts(data || []);
      
      // Set default prompt as current if none selected
      if (data && data.length > 0 && !currentPrompt) {
        const defaultPrompt = data.find(p => p.prompt_name === 'default') || data[0];
        setCurrentPrompt(defaultPrompt);
      }
    } catch (error) {
      console.error('Error fetching banner prompts:', error);
      toast.error('Failed to load banner prompts');
    } finally {
      setLoading(false);
    }
  };

  // Create or update banner prompt
  const saveBannerPrompt = async (promptData: {
    prompt_name: string;
    base_prompt_template: string;
    custom_instructions?: string;
    technical_specifications?: string;
    style_preferences?: any;
  }) => {
    if (!user) {
      toast.error('User not authenticated');
      return false;
    }

    try {
      // Get customer ID
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (customerError) throw customerError;

      const bannerPromptData = {
        user_id: user.id,
        user_id: customer.user_id,
        ...promptData,
        is_active: true
      };

      // Check if prompt with this name already exists
      const existingPrompt = bannerPrompts.find(p => p.prompt_name === promptData.prompt_name);

      let result;
      if (existingPrompt) {
        // Update existing
        result = await supabase
          .from('banner_generation_prompts')
          .update(bannerPromptData)
          .eq('id', existingPrompt.id)
          .select()
          .single();
      } else {
        // Create new
        result = await supabase
          .from('banner_generation_prompts')
          .insert([bannerPromptData])
          .select()
          .single();
      }

      if (result.error) throw result.error;

      toast.success('Banner prompt saved successfully');
      await fetchBannerPrompts(); // Refresh list
      return true;
    } catch (error) {
      console.error('Error saving banner prompt:', error);
      toast.error('Failed to save banner prompt');
      return false;
    }
  };

  // Get platform default banner prompt
  const getPlatformDefaultPrompt = async () => {
    try {
      const { data, error } = await supabase
        .from('platform_default_prompts')
        .select('prompt_content')
        .eq('prompt_type', 'banner_generation')
        .eq('prompt_name', 'default_template')
        .eq('is_active', true)
        .single();

      if (error) throw error;
      return data?.prompt_content || '';
    } catch (error) {
      console.error('Error fetching platform default prompt:', error);
      return '';
    }
  };

  // Create default banner prompt for user if none exists
  const createDefaultPrompt = async () => {
    const defaultTemplate = await getPlatformDefaultPrompt();
    
    if (defaultTemplate) {
      await saveBannerPrompt({
        prompt_name: 'default',
        base_prompt_template: defaultTemplate,
        custom_instructions: '',
        technical_specifications: 'Create horizontal banner image, 1200x630px, high quality, no text overlays.',
        style_preferences: {}
      });
    }
  };

  useEffect(() => {
    if (user) {
      fetchBannerPrompts();
    }
  }, [user]);

  // Create default prompt if user has none
  useEffect(() => {
    if (user && !loading && bannerPrompts.length === 0) {
      createDefaultPrompt();
    }
  }, [user, loading, bannerPrompts.length]);

  return {
    bannerPrompts,
    currentPrompt,
    setCurrentPrompt,
    loading,
    saveBannerPrompt,
    fetchBannerPrompts,
    getPlatformDefaultPrompt
  };
};