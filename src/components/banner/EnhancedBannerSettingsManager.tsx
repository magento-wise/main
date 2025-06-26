
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import { Palette, Settings, Save, Eye, Shapes, Building, Globe, RefreshCw } from 'lucide-react';
import { useBannerSettings, UserBannerSettings } from '@/hooks/useBannerSettings';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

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
  const [newKeyword, setNewKeyword] = useState('');
  const [newAvoidElement, setNewAvoidElement] = useState('');
  const [customerData, setCustomerData] = useState<any>(null);

  const availableElements = [
    'geometric shapes',
    'organic forms',
    'abstract patterns',
    'data visualization',
    'network connections',
    'flowing lines',
    'gradient meshes',
    'particle systems',
    'architectural elements',
    'natural textures',
    'technology',
    'business',
    'people',
    'nature'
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

  const addKeyword = () => {
    if (newKeyword.trim()) {
      const keywords = localSettings.inspiration_keywords || [];
      if (!keywords.includes(newKeyword.trim())) {
        updateSetting('inspiration_keywords', [...keywords, newKeyword.trim()]);
        setNewKeyword('');
      }
    }
  };

  const removeKeyword = (keyword: string) => {
    const keywords = localSettings.inspiration_keywords || [];
    updateSetting('inspiration_keywords', keywords.filter(k => k !== keyword));
  };

  const addAvoidElement = () => {
    if (newAvoidElement.trim()) {
      const elements = localSettings.avoid_elements || [];
      if (!elements.includes(newAvoidElement.trim())) {
        updateSetting('avoid_elements', [...elements, newAvoidElement.trim()]);
        setNewAvoidElement('');
      }
    }
  };

  const removeAvoidElement = (element: string) => {
    const elements = localSettings.avoid_elements || [];
    updateSetting('avoid_elements', elements.filter(e => e !== element));
  };

  const togglePreferredElement = (element: string) => {
    const elements = localSettings.visual_elements || [];
    if (elements.includes(element)) {
      updateSetting('visual_elements', elements.filter(e => e !== element));
    } else {
      updateSetting('visual_elements', [...elements, element]);
    }
  };

  if (loading && !localSettings) {
    return <div className="p-4">Loading banner settings...</div>;
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* SECTION 1: Auto-detected Brand Settings */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center justify-between">
            <div className="flex items-center">
              <Globe className="w-5 h-5 mr-2" />
              Auto-detected Brand Settings
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => autoDetectBrandSettings()}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Detect Again
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label className="text-white">Primary Brand Color</Label>
              <div className="flex items-center space-x-2">
                <Input
                  type="color"
                  value={localSettings.brand_color_1 || localSettings.primary_brand_color || '#0066CC'}
                  onChange={(e) => {
                    updateSetting('brand_color_1', e.target.value);
                    updateSetting('primary_brand_color', e.target.value);
                  }}
                  className="w-16 h-10 p-1 bg-white/10 border-white/20"
                />
                <Input
                  type="text"
                  value={localSettings.brand_color_1 || localSettings.primary_brand_color || '#0066CC'}
                  onChange={(e) => {
                    updateSetting('brand_color_1', e.target.value);
                    updateSetting('primary_brand_color', e.target.value);
                  }}
                  className="bg-white/10 border-white/20 text-white"
                  placeholder="#0066CC"
                />
              </div>
            </div>
            
            <div>
              <Label className="text-white">Secondary Color</Label>
              <div className="flex items-center space-x-2">
                <Input
                  type="color"
                  value={localSettings.brand_color_2 || localSettings.secondary_brand_color || '#FF6600'}
                  onChange={(e) => {
                    updateSetting('brand_color_2', e.target.value);
                    updateSetting('secondary_brand_color', e.target.value);
                  }}
                  className="w-16 h-10 p-1 bg-white/10 border-white/20"
                />
                <Input
                  type="text"
                  value={localSettings.brand_color_2 || localSettings.secondary_brand_color || '#FF6600'}
                  onChange={(e) => {
                    updateSetting('brand_color_2', e.target.value);
                    updateSetting('secondary_brand_color', e.target.value);
                  }}
                  className="bg-white/10 border-white/20 text-white"
                  placeholder="#FF6600"
                />
              </div>
            </div>

            <div>
              <Label className="text-white">Accent Color 1</Label>
              <div className="flex items-center space-x-2">
                <Input
                  type="color"
                  value={localSettings.brand_color_3 || localSettings.accent_color || '#00CC66'}
                  onChange={(e) => {
                    updateSetting('brand_color_3', e.target.value);
                    updateSetting('accent_color', e.target.value);
                  }}
                  className="w-16 h-10 p-1 bg-white/10 border-white/20"
                />
                <Input
                  type="text"
                  value={localSettings.brand_color_3 || localSettings.accent_color || ''}
                  onChange={(e) => {
                    updateSetting('brand_color_3', e.target.value);
                    updateSetting('accent_color', e.target.value);
                  }}
                  className="bg-white/10 border-white/20 text-white"
                  placeholder="#00CC66"
                />
              </div>
            </div>

            <div>
              <Label className="text-white">Accent Color 2</Label>
              <div className="flex items-center space-x-2">
                <Input
                  type="color"
                  value={localSettings.brand_color_4 || '#CC0066'}
                  onChange={(e) => updateSetting('brand_color_4', e.target.value)}
                  className="w-16 h-10 p-1 bg-white/10 border-white/20"
                />
                <Input
                  type="text"
                  value={localSettings.brand_color_4 || ''}
                  onChange={(e) => updateSetting('brand_color_4', e.target.value)}
                  className="bg-white/10 border-white/20 text-white"
                  placeholder="#CC0066"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-white">Business Industry</Label>
              <Select
                value={localSettings.business_industry || 'Technology'}
                onValueChange={(value) => updateSetting('business_industry', value)}
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Technology">Technology</SelectItem>
                  <SelectItem value="Finance">Finance</SelectItem>
                  <SelectItem value="Healthcare">Healthcare</SelectItem>
                  <SelectItem value="Education">Education</SelectItem>
                  <SelectItem value="Retail">Retail</SelectItem>
                  <SelectItem value="Services">Services</SelectItem>
                  <SelectItem value="Creative">Creative</SelectItem>
                  <SelectItem value="Real Estate">Real Estate</SelectItem>
                  <SelectItem value="Fitness">Fitness</SelectItem>
                  <SelectItem value="Food">Food & Restaurant</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {localSettings.business_industry === 'Other' && (
              <div>
                <Label className="text-white">Custom Industry</Label>
                <Input
                  value={localSettings.custom_industry || ''}
                  onChange={(e) => updateSetting('custom_industry', e.target.value)}
                  className="bg-white/10 border-white/20 text-white"
                  placeholder="Enter your industry"
                />
              </div>
            )}
          </div>

          <div>
            <Label className="text-white">Brand Color Usage Notes</Label>
            <Textarea
              value={localSettings.brand_color_usage || ''}
              onChange={(e) => updateSetting('brand_color_usage', e.target.value)}
              placeholder="e.g. 'Use blue for backgrounds, orange for accents'"
              className="bg-white/10 border-white/20 text-white"
            />
          </div>
        </CardContent>
      </Card>

      {/* SECTION 2: Banner Visual Style */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Eye className="w-5 h-5 mr-2" />
            Banner Visual Style
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label className="text-white">Design Style</Label>
              <Select
                value={localSettings.design_style || 'modern'}
                onValueChange={(value) => updateSetting('design_style', value)}
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="minimalist">Minimalist</SelectItem>
                  <SelectItem value="bold">Bold</SelectItem>
                  <SelectItem value="corporate">Corporate</SelectItem>
                  <SelectItem value="artistic">Artistic</SelectItem>
                  <SelectItem value="sleek">Sleek</SelectItem>
                  <SelectItem value="friendly">Friendly</SelectItem>
                  <SelectItem value="modern">Modern</SelectItem>
                  <SelectItem value="professional">Professional</SelectItem>
                  <SelectItem value="creative">Creative</SelectItem>
                  <SelectItem value="tech">Tech</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-white">Visual Mood</Label>
              <Select
                value={localSettings.visual_mood || 'sophisticated'}
                onValueChange={(value) => updateSetting('visual_mood', value)}
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="energetic">Energetic</SelectItem>
                  <SelectItem value="calm">Calm</SelectItem>
                  <SelectItem value="sophisticated">Sophisticated</SelectItem>
                  <SelectItem value="playful">Playful</SelectItem>
                  <SelectItem value="authoritative">Authoritative</SelectItem>
                  <SelectItem value="elegant">Elegant</SelectItem>
                  <SelectItem value="dynamic">Dynamic</SelectItem>
                  <SelectItem value="professional">Professional</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-white">Banner Style</Label>
              <Select
                value={localSettings.banner_style || 'abstract'}
                onValueChange={(value) => updateSetting('banner_style', value)}
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="abstract">Abstract</SelectItem>
                  <SelectItem value="geometric">Geometric</SelectItem>
                  <SelectItem value="organic">Organic</SelectItem>
                  <SelectItem value="tech">Tech</SelectItem>
                  <SelectItem value="artistic">Artistic</SelectItem>
                  <SelectItem value="realistic">Realistic</SelectItem>
                  <SelectItem value="illustrated">Illustrated</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-white">Color Intensity: {localSettings.color_intensity_level || Number(localSettings.color_intensity) || 6}</Label>
              <Slider
                value={[localSettings.color_intensity_level || Number(localSettings.color_intensity) || 6]}
                onValueChange={(value) => {
                  updateSetting('color_intensity_level', value[0]);
                  updateSetting('color_intensity', value[0].toString());
                }}
                max={10}
                min={1}
                step={1}
                className="mt-2"
              />
            </div>

            <div>
              <Label className="text-white">Complexity Level: {localSettings.visual_complexity || Number(localSettings.complexity_level?.replace(/[^0-9]/g, '')) || 6}</Label>
              <Slider
                value={[localSettings.visual_complexity || Number(localSettings.complexity_level?.replace(/[^0-9]/g, '')) || 6]}
                onValueChange={(value) => {
                  updateSetting('visual_complexity', value[0]);
                  updateSetting('complexity_level', value[0] <= 3 ? 'simple' : value[0] <= 7 ? 'moderate' : 'complex');
                }}
                max={10}
                min={1}
                step={1}
                className="mt-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between">
              <Label className="text-white">Use gradients and color blending</Label>
              <Switch
                checked={localSettings.use_gradients || false}
                onCheckedChange={(checked) => updateSetting('use_gradients', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label className="text-white">Use photography style</Label>
              <Switch
                checked={localSettings.use_photography || false}
                onCheckedChange={(checked) => updateSetting('use_photography', checked)}
              />
            </div>
          </div>

          <div>
            <Label className="text-white">Background Style</Label>
            <RadioGroup
              value={localSettings.background_style || 'Abstract'}
              onValueChange={(value) => updateSetting('background_style', value)}
              className="grid grid-cols-2 md:grid-cols-5 gap-2 mt-2"
            >
              {['Solid', 'Gradient', 'Abstract', 'Realistic', 'Illustrated'].map((style) => (
                <div key={style} className="flex items-center space-x-2">
                  <RadioGroupItem value={style} id={`bg-${style}`} />
                  <Label htmlFor={`bg-${style}`} className="text-white text-sm">{style}</Label>
                </div>
              ))}
            </RadioGroup>
          </div>
        </CardContent>
      </Card>

      {/* SECTION 3: Visual Elements & Preferences */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Shapes className="w-5 h-5 mr-2" />
            Visual Elements & Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-white mb-3 block">Preferred Visual Elements</Label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {availableElements.map((element) => (
                <div key={element} className="flex items-center space-x-2">
                  <Checkbox
                    id={element}
                    checked={(localSettings.visual_elements || localSettings.preferred_elements || []).includes(element)}
                    onCheckedChange={() => togglePreferredElement(element)}
                  />
                  <Label htmlFor={element} className="text-white text-sm cursor-pointer">
                    {element}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <Separator className="bg-white/20" />

          <div>
            <Label className="text-white mb-2 block">Inspiration Keywords</Label>
            <div className="flex gap-2 mb-2">
              <Input
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                placeholder="Add inspiration keyword..."
                onKeyPress={(e) => e.key === 'Enter' && addKeyword()}
                className="bg-white/10 border-white/20 text-white"
              />
              <Button onClick={addKeyword} size="sm" variant="outline" className="bg-white/10 border-white/20 text-white">
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {(localSettings.inspiration_keywords || []).map((keyword) => (
                <Badge
                  key={keyword}
                  className="cursor-pointer bg-blue-500/20 text-blue-400 hover:bg-blue-500/30"
                  onClick={() => removeKeyword(keyword)}
                >
                  {keyword} ×
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* SECTION 4: Industry Restrictions & Output Preferences */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Building className="w-5 h-5 mr-2" />
            Restrictions & Output Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-white">Visual Elements to Avoid</Label>
              <div className="flex gap-2 mb-2">
                <Input
                  value={newAvoidElement}
                  onChange={(e) => setNewAvoidElement(e.target.value)}
                  placeholder="Add element to avoid..."
                  onKeyPress={(e) => e.key === 'Enter' && addAvoidElement()}
                  className="bg-white/10 border-white/20 text-white"
                />
                <Button onClick={addAvoidElement} size="sm" variant="outline" className="bg-white/10 border-white/20 text-white">
                  Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {(localSettings.avoid_elements || []).map((element) => (
                  <Badge
                    key={element}
                    variant="destructive"
                    className="cursor-pointer"
                    onClick={() => removeAvoidElement(element)}
                  >
                    {element} ×
                  </Badge>
                ))}
              </div>
            </div>

            <div>
              <Label className="text-white">Colors or Styles to Avoid</Label>
              <Textarea
                value={localSettings.avoid_colors || ''}
                onChange={(e) => updateSetting('avoid_colors', e.target.value)}
                placeholder="e.g. 'No red colors, avoid neon styles'"
                className="bg-white/10 border-white/20 text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-white">Output Format</Label>
              <Select
                value={localSettings.image_format || 'Landscape (1792x1024)'}
                onValueChange={(value) => updateSetting('image_format', value)}
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Square (1024x1024)">Square (1024x1024)</SelectItem>
                  <SelectItem value="Landscape (1792x1024)">Landscape (1792x1024)</SelectItem>
                  <SelectItem value="Portrait (1024x1792)">Portrait (1024x1792)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-white">Image Quality</Label>
              <Select
                value={localSettings.image_quality || 'HD'}
                onValueChange={(value) => updateSetting('image_quality', value)}
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Standard">Standard</SelectItem>
                  <SelectItem value="HD">HD</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between">
              <Label className="text-white">Adapt visuals to post tone</Label>
              <Switch
                checked={localSettings.adapt_to_post_mood || false}
                onCheckedChange={(checked) => updateSetting('adapt_to_post_mood', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label className="text-white">Include seasonal/trending visuals</Label>
              <Switch
                checked={localSettings.include_trends || false}
                onCheckedChange={(checked) => updateSetting('include_trends', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label className="text-white">Use multiple visual layers</Label>
              <Switch
                checked={localSettings.use_layers || false}
                onCheckedChange={(checked) => updateSetting('use_layers', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label className="text-white">Use metaphorical/symbolic visuals</Label>
              <Switch
                checked={localSettings.use_metaphors || false}
                onCheckedChange={(checked) => updateSetting('use_metaphors', checked)}
              />
            </div>
          </div>

          <Separator className="bg-white/20" />

          <div>
            <h4 className="text-white font-medium mb-3">Prompt Rules for AI Generation</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between">
                <Label className="text-white">Enforce use of brand colors</Label>
                <Switch
                  checked={localSettings.enforce_colors !== false}
                  onCheckedChange={(checked) => updateSetting('enforce_colors', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label className="text-white">Keep visual style consistent</Label>
                <Switch
                  checked={localSettings.enforce_consistency !== false}
                  onCheckedChange={(checked) => updateSetting('enforce_consistency', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label className="text-white">Include content-related icons/objects</Label>
                <Switch
                  checked={localSettings.include_content_icons !== false}
                  onCheckedChange={(checked) => updateSetting('include_content_icons', checked)}
                />
              </div>
            </div>

            <div className="mt-4">
              <Label className="text-white">Creative Freedom Level: {localSettings.creative_freedom || 5}</Label>
              <Slider
                value={[localSettings.creative_freedom || 5]}
                onValueChange={(value) => updateSetting('creative_freedom', value[0])}
                max={10}
                min={1}
                step={1}
                className="mt-2"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>Strict (Follow rules exactly)</span>
                <span>Balanced</span>
                <span>Creative (More interpretation)</span>
              </div>
            </div>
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
