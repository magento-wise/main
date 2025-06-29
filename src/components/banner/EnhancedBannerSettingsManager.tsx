
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Save } from 'lucide-react';
import { useBannerSettings, UserBannerSettings } from '@/hooks/useBannerSettings';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import AutoDetectedBrandSettings from './AutoDetectedBrandSettings';
import BannerVisualStyle from './BannerVisualStyle';
import VisualElementsPreferences from './VisualElementsPreferences';
import RestrictionsOutputPreferences from './RestrictionsOutputPreferences';

interface ExtendedBannerSettings extends UserBannerSettings {
  // Visual Design Settings
  brand_color_1?: string;
  brand_color_2?: string;
  brand_color_3?: string;
  brand_color_4?: string;
  brand_color_usage?: string;
  visual_mood?: string;
  color_intensity_level?: number;
  use_gradients?: boolean;
  background_style?: string;
  visual_elements?: string[];
  custom_industry?: string;
  avoid_colors?: string;
  adapt_to_post_mood?: boolean;
  include_trends?: boolean;
  image_format?: string;
  image_quality?: string;
  visual_complexity?: number;
  use_photography?: boolean;
  use_layers?: boolean;
  enforce_colors?: boolean;
  enforce_consistency?: boolean;
  creative_freedom?: number;
  use_metaphors?: boolean;
  include_content_icons?: boolean;
}

const EnhancedBannerSettingsManager: React.FC = () => {
  const { user } = useAuth();
  const { bannerSettings, loading, saveBannerSettings } = useBannerSettings();
  const [localSettings, setLocalSettings] = useState<Partial<ExtendedBannerSettings>>(bannerSettings || {});
  const [customerData, setCustomerData] = useState<any>(null);

  useEffect(() => {
    if (bannerSettings) {
      setLocalSettings(bannerSettings);
    }
  }, [bannerSettings]);

  useEffect(() => {
    const fetchCustomerData = async () => {
      if (!user) return;
      
      try {
        const { data, error } = await supabase
          .from('customers')
          .select('*')
          .eq('user_id', user.id)
          .single();
        
        if (error) throw error;
        setCustomerData(data);
        
        // Auto-detect brand settings from customer data if available
        if (data && (!localSettings.primary_brand_color || !localSettings.business_industry)) {
          autoDetectBrandSettings(data);
        }
      } catch (error) {
        console.error('Error fetching customer data:', error);
      }
    };

    fetchCustomerData();
  }, [user, localSettings.primary_brand_color, localSettings.business_industry]);

  const autoDetectBrandSettings = async (customer = customerData) => {
    if (!customer) return;

    // Auto-detect from website analysis data if available
    if (customer.website_analysis_data) {
      const websiteData = customer.website_analysis_data;
      
      const autoDetected: Partial<ExtendedBannerSettings> = {
        ...localSettings,
        business_industry: websiteData.industry || websiteData.business_type || localSettings.business_industry,
        visual_mood: websiteData.tone || localSettings.visual_mood
      };

      setLocalSettings(autoDetected);
      
      toast({
        title: "Brand Settings Auto-Detected",
        description: "We've pre-filled some settings based on your website analysis"
      });
    }
  };

  const handleSave = async () => {
    await saveBannerSettings(localSettings);
  };

  const updateSetting = (key: keyof ExtendedBannerSettings, value: any) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
  };

  if (loading && !localSettings) {
    return <div className="p-4">Loading banner settings...</div>;
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <AutoDetectedBrandSettings
        localSettings={localSettings}
        updateSetting={updateSetting}
        onAutoDetect={() => autoDetectBrandSettings()}
      />

      <BannerVisualStyle
        localSettings={localSettings}
        updateSetting={updateSetting}
      />

      <VisualElementsPreferences
        localSettings={localSettings}
        updateSetting={updateSetting}
      />

      <RestrictionsOutputPreferences
        localSettings={localSettings}
        updateSetting={updateSetting}
      />

      {/* Save Button */}
      <div className="flex justify-center pt-6">
        <Button 
          onClick={handleSave} 
          disabled={loading} 
          className="h-12 px-8 text-lg font-semibold bg-purple-600 hover:bg-purple-700"
        >
          <Save className="w-5 h-5 mr-2" />
          {loading ? 'Saving...' : 'Save All Banner Settings'}
        </Button>
      </div>
    </div>
  );
};

export default EnhancedBannerSettingsManager;
