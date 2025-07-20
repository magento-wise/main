
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

export interface UserBannerSettings {
  id?: string;
  user_id: string;
  customer_id: string;
  primary_brand_color?: string;
  secondary_brand_color?: string;
  accent_color?: string;
  design_style?: string;
  visual_mood?: string;
  business_industry?: string;
  banner_style?: string;
  color_intensity?: string;
  complexity_level?: string;
  preferred_elements?: string[];
  avoid_elements?: string[];
  inspiration_keywords?: string[];
  brand_color_usage?: string;
  visual_elements?: string[];
  default_ai_service?: string;
  ai_service_settings?: any;
  // Customization tracking fields
  primary_color_custom?: boolean;
  secondary_color_custom?: boolean;
  accent_color_custom?: boolean;
  design_style_custom?: boolean;
  visual_mood_custom?: boolean;
  business_industry_custom?: boolean;
}

export const useBannerSettings = () => {
  const { user } = useAuth();
  const [bannerSettings, setBannerSettings] = useState<UserBannerSettings | null>(null);
  const [loading, setLoading] = useState(false);

  // Load banner settings for the current user
  const loadBannerSettings = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('user_banner_settings')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;
      setBannerSettings(data);
    } catch (error) {
      console.error('Error loading banner settings:', error);
      toast({
        title: "Error",
        description: "Failed to load banner settings",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Save banner settings
  const saveBannerSettings = async (settings: Partial<UserBannerSettings>) => {
    if (!user) return;

    try {
      setLoading(true);

      // Get customer_id from customers table
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (customerError) throw customerError;

      const settingsData = {
        ...settings,
        user_id: user.id,
        customer_id: customerData.id
      };

      let result;
      if (bannerSettings?.id) {
        // Update existing settings
        result = await supabase
          .from('user_banner_settings')
          .update(settingsData)
          .eq('id', bannerSettings.id)
          .select()
          .single();
      } else {
        // Create new settings
        result = await supabase
          .from('user_banner_settings')
          .insert([settingsData])
          .select()
          .single();
      }

      if (result.error) throw result.error;
      setBannerSettings(result.data);

      toast({
        title: "Success",
        description: "Banner settings saved successfully"
      });
    } catch (error) {
      console.error('Error saving banner settings:', error);
      toast({
        title: "Error",
        description: "Failed to save banner settings",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBannerSettings();
  }, [user]);

  return {
    bannerSettings,
    loading,
    saveBannerSettings,
    loadBannerSettings
  };
};
