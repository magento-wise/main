import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Save, Palette, Sparkles, Settings, Eye, Brush } from 'lucide-react';
import { useBannerSettings, UserBannerSettings } from '@/hooks/useBannerSettings';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface ExtendedBannerSettings extends UserBannerSettings {
  // Additional fields from database
  banner_style?: string;
  complexity_level?: string;
  color_intensity?: string;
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

const EnhancedBannerSettingsManager: React.FC = () => {
  const { user } = useAuth();
  const { bannerSettings, loading, saveBannerSettings } = useBannerSettings();
  const [localSettings, setLocalSettings] = useState<Partial<ExtendedBannerSettings>>(bannerSettings || {});
  const [customerData, setCustomerData] = useState<any>(null);
  const [hasAutoPopulated, setHasAutoPopulated] = useState(false);

  // Default values for dropdowns
  const aiServices = ['dalle', 'midjourney', 'stable-diffusion'];
  const bannerStyles = ['abstract', 'minimalist', 'corporate', 'creative', 'modern', 'vintage', 'bold', 'elegant'];
  const complexityLevels = ['simple', 'moderate', 'complex'];
  const colorIntensities = ['low', 'moderate', 'high', 'vibrant'];
  const designStyles = ['modern', 'classic', 'minimalist', 'creative', 'corporate', 'artistic', 'tech', 'organic'];
  const visualMoods = ['professional', 'friendly', 'energetic', 'calm', 'bold', 'elegant', 'playful', 'serious'];
  const brandColorUsages = ['primary-only', 'primary-secondary', 'all-colors', 'accent-only', 'flexible'];
  const industries = [
    'technology', 'healthcare', 'finance', 'education', 'retail', 'real-estate', 
    'consulting', 'marketing', 'manufacturing', 'food-beverage', 'travel', 'other'
  ];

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
        
        // Auto-populate banner settings from website analysis if no settings exist
        if (!bannerSettings && data?.website_analysis_data) {
          const websiteData = data.website_analysis_data;
          const autoSettings = generateBannerSettingsFromWebsiteData(websiteData);
          setLocalSettings(autoSettings);
          setHasAutoPopulated(true);
          
          toast({
            title: "Settings Auto-Populated! 🎨",
            description: "We've filled your banner settings based on your website analysis.",
          });
        } else if (bannerSettings && data?.website_analysis_data) {
          // Only populate fields that haven't been customized by the user
          const websiteData = data.website_analysis_data;
          const autoSettings = generateBannerSettingsFromWebsiteData(websiteData);
          const updatedSettings = { ...bannerSettings };
          
          // Only populate colors if not customized
          if (!bannerSettings.primary_color_custom && autoSettings.primary_brand_color) {
            updatedSettings.primary_brand_color = autoSettings.primary_brand_color;
          }
          if (!bannerSettings.secondary_color_custom && autoSettings.secondary_brand_color) {
            updatedSettings.secondary_brand_color = autoSettings.secondary_brand_color;
          }
          if (!bannerSettings.accent_color_custom && autoSettings.accent_color) {
            updatedSettings.accent_color = autoSettings.accent_color;
          }
          
          // Only populate other fields if not customized
          if (!bannerSettings.design_style_custom && autoSettings.design_style) {
            updatedSettings.design_style = autoSettings.design_style;
          }
          if (!bannerSettings.visual_mood_custom && autoSettings.visual_mood) {
            updatedSettings.visual_mood = autoSettings.visual_mood;
          }
          if (!bannerSettings.business_industry_custom && autoSettings.business_industry) {
            updatedSettings.business_industry = autoSettings.business_industry;
          }
          
          setLocalSettings(updatedSettings);
        }
      } catch (error) {
        console.error('Error fetching customer data:', error);
      }
    };

    fetchCustomerData();
  }, [user, bannerSettings]);

  // Generate banner settings from website analysis data
  const generateBannerSettingsFromWebsiteData = (websiteData: any): Partial<ExtendedBannerSettings> => {
    const settings: Partial<ExtendedBannerSettings> = {};
    
    // Extract colors from website analysis
    if (websiteData.colors) {
      const colors = websiteData.colors;
      if (colors.primary) settings.primary_brand_color = colors.primary;
      if (colors.secondary) settings.secondary_brand_color = colors.secondary;
      if (colors.accent) settings.accent_color = colors.accent;
    }
    
    // Extract design style based on website characteristics
    if (websiteData.design_style || websiteData.styleAnalysis) {
      const style = websiteData.design_style || websiteData.styleAnalysis?.overall_style;
      if (style) {
        settings.design_style = mapWebsiteStyleToBannerStyle(style);
      }
    }
    
    // Extract business industry
    if (websiteData.industry || websiteData.businessType) {
      const industry = websiteData.industry || websiteData.businessType;
      settings.business_industry = mapIndustryToBannerIndustry(industry);
    }
    
    // Extract visual mood from content analysis
    if (websiteData.tone || websiteData.brandPersonality) {
      const tone = websiteData.tone || websiteData.brandPersonality;
      settings.visual_mood = mapToneToVisualMood(tone);
    }
    
    // Extract keywords and themes
    if (websiteData.keywords || websiteData.themes) {
      const keywords = websiteData.keywords || websiteData.themes || [];
      settings.inspiration_keywords = Array.isArray(keywords) ? keywords.slice(0, 5) : [];
    }
    
    // Extract visual elements from website features
    if (websiteData.visualElements || websiteData.features) {
      const elements = websiteData.visualElements || websiteData.features || [];
      settings.visual_elements = Array.isArray(elements) ? elements.slice(0, 5) : [];
    }
    
    // Set intelligent defaults based on analysis
    settings.banner_style = 'modern';
    settings.complexity_level = 'moderate';
    settings.color_intensity = 'moderate';
    settings.brand_color_usage = 'primary-secondary';
    settings.default_ai_service = 'dalle';
    
    return settings;
  };

  // Helper functions to map website data to banner settings
  const mapWebsiteStyleToBannerStyle = (style: string): string => {
    const styleMap: Record<string, string> = {
      'modern': 'modern',
      'contemporary': 'modern',
      'classic': 'classic',
      'traditional': 'classic',
      'minimal': 'minimalist',
      'minimalist': 'minimalist',
      'creative': 'creative',
      'artistic': 'creative',
      'corporate': 'corporate',
      'business': 'corporate',
      'tech': 'tech',
      'technology': 'tech'
    };
    
    const lowercaseStyle = style.toLowerCase();
    return styleMap[lowercaseStyle] || 'modern';
  };

  const mapIndustryToBannerIndustry = (industry: string): string => {
    const industryMap: Record<string, string> = {
      'tech': 'technology',
      'technology': 'technology',
      'software': 'technology',
      'health': 'healthcare',
      'healthcare': 'healthcare',
      'medical': 'healthcare',
      'finance': 'finance',
      'banking': 'finance',
      'education': 'education',
      'learning': 'education',
      'retail': 'retail',
      'ecommerce': 'retail',
      'realestate': 'real-estate',
      'consulting': 'consulting',
      'marketing': 'marketing',
      'manufacturing': 'manufacturing',
      'food': 'food-beverage',
      'travel': 'travel'
    };
    
    const lowercaseIndustry = industry.toLowerCase().replace(/[\s-]/g, '');
    return industryMap[lowercaseIndustry] || 'other';
  };

  const mapToneToVisualMood = (tone: string): string => {
    const toneMap: Record<string, string> = {
      'professional': 'professional',
      'business': 'professional',
      'formal': 'professional',
      'friendly': 'friendly',
      'approachable': 'friendly',
      'energetic': 'energetic',
      'dynamic': 'energetic',
      'calm': 'calm',
      'peaceful': 'calm',
      'bold': 'bold',
      'strong': 'bold',
      'elegant': 'elegant',
      'sophisticated': 'elegant',
      'playful': 'playful',
      'fun': 'playful',
      'serious': 'serious'
    };
    
    const lowercaseTone = tone.toLowerCase();
    return toneMap[lowercaseTone] || 'professional';
  };

  const handleSave = async () => {
    await saveBannerSettings(localSettings);
  };

  const updateSetting = (key: keyof ExtendedBannerSettings, value: any) => {
    const updates: Partial<ExtendedBannerSettings> = { [key]: value };
    
    // Mark field as customized by user
    if (key === 'primary_brand_color') {
      updates.primary_color_custom = true;
    } else if (key === 'secondary_brand_color') {
      updates.secondary_color_custom = true;
    } else if (key === 'accent_color') {
      updates.accent_color_custom = true;
    } else if (key === 'design_style') {
      updates.design_style_custom = true;
    } else if (key === 'visual_mood') {
      updates.visual_mood_custom = true;
    } else if (key === 'business_industry') {
      updates.business_industry_custom = true;
    }
    
    setLocalSettings(prev => ({ ...prev, ...updates }));
    
    // Auto-save for color settings to ensure persistence
    if (key === 'primary_brand_color' || key === 'secondary_brand_color' || key === 'accent_color') {
      const updatedSettings = { ...localSettings, ...updates };
      saveBannerSettings(updatedSettings);
    }
  };

  const addToArray = (key: keyof ExtendedBannerSettings, value: string) => {
    if (!value.trim()) return;
    const currentArray = (localSettings[key] as string[]) || [];
    if (!currentArray.includes(value.trim())) {
      updateSetting(key, [...currentArray, value.trim()]);
    }
  };

  const removeFromArray = (key: keyof ExtendedBannerSettings, value: string) => {
    const currentArray = (localSettings[key] as string[]) || [];
    updateSetting(key, currentArray.filter(item => item !== value));
  };

  const ArrayInput = ({ 
    label, 
    placeholder, 
    field, 
    description 
  }: { 
    label: string; 
    placeholder: string; 
    field: keyof ExtendedBannerSettings;
    description: string;
  }) => {
    const [inputValue, setInputValue] = useState('');
    const values = (localSettings[field] as string[]) || [];

    return (
      <div className="space-y-2">
        <Label className="text-white">{label}</Label>
        <p className="text-sm text-gray-400">{description}</p>
        <div className="flex gap-2">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={placeholder}
            className="bg-white/5 border-white/20 text-white"
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                addToArray(field, inputValue);
                setInputValue('');
              }
            }}
          />
          <Button
            type="button"
            onClick={() => {
              addToArray(field, inputValue);
              setInputValue('');
            }}
            variant="outline"
            className="border-white/20 text-white hover:bg-white/10"
          >
            Add
          </Button>
        </div>
        <div className="flex flex-wrap gap-1">
          {values.map((value, index) => (
            <Badge
              key={index}
              variant="secondary"
              className="bg-purple-600/20 text-purple-200 border-purple-500/30"
            >
              {value}
              <button
                onClick={() => removeFromArray(field, value)}
                className="ml-1 text-purple-300 hover:text-white"
              >
                ×
              </button>
            </Badge>
          ))}
        </div>
      </div>
    );
  };

  if (loading && !localSettings) {
    return <div className="p-4 text-white">Loading banner settings...</div>;
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Brand Colors Section */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Palette className="w-5 h-5" />
            Brand Colors & Identity
          </CardTitle>
          <CardDescription className="text-gray-400">
            Define your brand's core visual identity and color palette
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label className="text-white">Primary Brand Color</Label>
              <div className="flex gap-2">
                <Input
                  type="color"
                  value={localSettings.primary_brand_color || '#6366f1'}
                  onChange={(e) => updateSetting('primary_brand_color', e.target.value)}
                  className="bg-white/5 border-white/20 h-12 w-16 flex-shrink-0"
                />
                <Input
                  type="text"
                  value={localSettings.primary_brand_color || '#6366f1'}
                  onChange={(e) => {
                    const value = e.target.value;
                    // Allow typing and validate hex color format
                    if (value.match(/^#[0-9A-Fa-f]{0,6}$/)) {
                      updateSetting('primary_brand_color', value);
                    }
                  }}
                  placeholder="#004aad"
                  className="bg-white/5 border-white/20 text-white flex-1"
                />
              </div>
            </div>
            <div>
              <Label className="text-white">Secondary Brand Color</Label>
              <div className="flex gap-2">
                <Input
                  type="color"
                  value={localSettings.secondary_brand_color || '#8b5cf6'}
                  onChange={(e) => updateSetting('secondary_brand_color', e.target.value)}
                  className="bg-white/5 border-white/20 h-12 w-16 flex-shrink-0"
                />
                <Input
                  type="text"
                  value={localSettings.secondary_brand_color || '#8b5cf6'}
                  onChange={(e) => {
                    const value = e.target.value;
                    // Allow typing and validate hex color format
                    if (value.match(/^#[0-9A-Fa-f]{0,6}$/)) {
                      updateSetting('secondary_brand_color', value);
                    }
                  }}
                  placeholder="#8b5cf6"
                  className="bg-white/5 border-white/20 text-white flex-1"
                />
              </div>
            </div>
            <div>
              <Label className="text-white">Accent Color</Label>
              <div className="flex gap-2">
                <Input
                  type="color"
                  value={localSettings.accent_color || '#f59e0b'}
                  onChange={(e) => updateSetting('accent_color', e.target.value)}
                  className="bg-white/5 border-white/20 h-12 w-16 flex-shrink-0"
                />
                <Input
                  type="text"
                  value={localSettings.accent_color || '#f59e0b'}
                  onChange={(e) => {
                    const value = e.target.value;
                    // Allow typing and validate hex color format
                    if (value.match(/^#[0-9A-Fa-f]{0,6}$/)) {
                      updateSetting('accent_color', value);
                    }
                  }}
                  placeholder="#f59e0b"
                  className="bg-white/5 border-white/20 text-white flex-1"
                />
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-white">Brand Color Usage</Label>
              <Select
                value={localSettings.brand_color_usage || 'primary-secondary'}
                onValueChange={(value) => updateSetting('brand_color_usage', value)}
              >
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {brandColorUsages.map(usage => (
                    <SelectItem key={usage} value={usage}>
                      {usage.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-white">Color Intensity</Label>
              <Select
                value={localSettings.color_intensity || 'moderate'}
                onValueChange={(value) => updateSetting('color_intensity', value)}
              >
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {colorIntensities.map(intensity => (
                    <SelectItem key={intensity} value={intensity}>
                      {intensity.charAt(0).toUpperCase() + intensity.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Design Style & Mood */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Brush className="w-5 h-5" />
            Design Style & Visual Mood
          </CardTitle>
          <CardDescription className="text-gray-400">
            Set the overall aesthetic and emotional tone of your banners
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label className="text-white">Design Style</Label>
              <Select
                value={localSettings.design_style || 'modern'}
                onValueChange={(value) => updateSetting('design_style', value)}
              >
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {designStyles.map(style => (
                    <SelectItem key={style} value={style}>
                      {style.charAt(0).toUpperCase() + style.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-white">Visual Mood</Label>
              <Select
                value={localSettings.visual_mood || 'professional'}
                onValueChange={(value) => updateSetting('visual_mood', value)}
              >
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {visualMoods.map(mood => (
                    <SelectItem key={mood} value={mood}>
                      {mood.charAt(0).toUpperCase() + mood.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-white">Business Industry</Label>
              <Select
                value={localSettings.business_industry || 'technology'}
                onValueChange={(value) => updateSetting('business_industry', value)}
              >
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {industries.map(industry => (
                    <SelectItem key={industry} value={industry}>
                      {industry.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Banner Style & Complexity */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Eye className="w-5 h-5" />
            Banner Style & Complexity
          </CardTitle>
          <CardDescription className="text-gray-400">
            Configure the overall banner appearance and detail level
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-white">Banner Style</Label>
              <Select
                value={localSettings.banner_style || 'abstract'}
                onValueChange={(value) => updateSetting('banner_style', value)}
              >
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {bannerStyles.map(style => (
                    <SelectItem key={style} value={style}>
                      {style.charAt(0).toUpperCase() + style.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-white">Complexity Level</Label>
              <Select
                value={localSettings.complexity_level || 'moderate'}
                onValueChange={(value) => updateSetting('complexity_level', value)}
              >
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {complexityLevels.map(level => (
                    <SelectItem key={level} value={level}>
                      {level.charAt(0).toUpperCase() + level.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Visual Elements */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            Visual Elements & Preferences
          </CardTitle>
          <CardDescription className="text-gray-400">
            Specify what elements to include or avoid in your banners
            {hasAutoPopulated && !localSettings.primary_color_custom && !localSettings.secondary_color_custom && !localSettings.accent_color_custom && (
              <span className="block mt-2 px-3 py-2 bg-blue-600/20 text-blue-300 rounded-lg text-sm">
                ✨ Auto-populated from your website analysis data during onboarding
              </span>
            )}
            {(localSettings.primary_color_custom || localSettings.secondary_color_custom || localSettings.accent_color_custom) && (
              <span className="block mt-2 px-3 py-2 bg-green-600/20 text-green-300 rounded-lg text-sm">
                ✅ Your brand colors have been saved and will not be overwritten by auto-detection
              </span>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <ArrayInput
            label="Preferred Elements"
            placeholder="e.g., icons, gradients, patterns"
            field="preferred_elements"
            description="Elements you want to frequently include in banners"
          />
          
          <ArrayInput
            label="Avoid Elements"
            placeholder="e.g., text overlays, people, dark backgrounds"
            field="avoid_elements"
            description="Elements you want to avoid in banner designs"
          />
          
          <ArrayInput
            label="Visual Elements"
            placeholder="e.g., geometric shapes, nature, tech elements"
            field="visual_elements"
            description="Specific visual elements that align with your brand"
          />
          
          <ArrayInput
            label="Inspiration Keywords"
            placeholder="e.g., innovation, growth, trust"
            field="inspiration_keywords"
            description="Keywords that inspire the creative direction"
          />
        </CardContent>
      </Card>

      {/* AI Service Settings */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Settings className="w-5 h-5" />
            AI Service Configuration
          </CardTitle>
          <CardDescription className="text-gray-400">
            Configure your preferred AI service and advanced settings
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-white">Default AI Service</Label>
            <Select
              value={localSettings.default_ai_service || 'dalle'}
              onValueChange={(value) => updateSetting('default_ai_service', value)}
            >
              <SelectTrigger className="bg-white/5 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {aiServices.map(service => (
                  <SelectItem key={service} value={service}>
                    {service.toUpperCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <Label className="text-white">AI Service Settings (JSON)</Label>
            <Textarea
              value={JSON.stringify(localSettings.ai_service_settings || {}, null, 2)}
              onChange={(e) => {
                try {
                  const parsed = JSON.parse(e.target.value);
                  updateSetting('ai_service_settings', parsed);
                } catch (error) {
                  // Invalid JSON, don't update
                }
              }}
              placeholder='{"quality": "high", "style": "vivid"}'
              className="bg-white/5 border-white/20 text-white font-mono h-24"
            />
            <p className="text-sm text-gray-400 mt-1">
              Advanced AI service-specific settings in JSON format
            </p>
          </div>
        </CardContent>
      </Card>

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