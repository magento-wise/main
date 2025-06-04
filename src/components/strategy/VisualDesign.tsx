
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Palette, Eye, Shapes, Building, Settings } from 'lucide-react';

interface VisualDesignSettings {
  brand_color_1: string;
  brand_color_2: string;
  brand_color_3: string;
  brand_color_4: string;
  brand_color_usage: string;
  design_style: string;
  visual_mood: string;
  color_intensity: number;
  use_gradients: boolean;
  visual_elements: string[];
  background_style: string;
  business_industry: string;
  custom_industry: string;
  avoid_elements: string;
  avoid_colors: string;
  adapt_to_post_mood: boolean;
  include_trends: boolean;
  image_format: string;
  image_quality: string;
  visual_complexity: number;
  use_photography: boolean;
  use_layers: boolean;
  enforce_colors: boolean;
  enforce_consistency: boolean;
  creative_freedom: number;
  use_metaphors: boolean;
  include_content_icons: boolean;
}

interface VisualDesignProps {
  settings: VisualDesignSettings;
  onSettingsChange: (settings: VisualDesignSettings) => void;
}

const VisualDesign: React.FC<VisualDesignProps> = ({ settings, onSettingsChange }) => {
  const handleChange = (key: keyof VisualDesignSettings, value: any) => {
    onSettingsChange({
      ...settings,
      [key]: value
    });
  };

  const handleElementToggle = (element: string) => {
    const currentElements = settings.visual_elements || [];
    const newElements = currentElements.includes(element)
      ? currentElements.filter(e => e !== element)
      : [...currentElements, element];
    
    handleChange('visual_elements', newElements);
  };

  return (
    <div className="space-y-6">
      {/* Brand Colors */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Palette className="w-5 h-5 mr-2" />
            Brand Colors
          </CardTitle>
          <CardDescription className="text-gray-300">
            Define your brand color palette for consistent visual identity
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-white">Primary Color</Label>
              <div className="flex items-center space-x-2">
                <Input
                  type="color"
                  value={settings.brand_color_1 || '#0066CC'}
                  onChange={(e) => handleChange('brand_color_1', e.target.value)}
                  className="w-16 h-10 p-1 bg-white/10 border-white/20"
                />
                <Input
                  type="text"
                  value={settings.brand_color_1 || '#0066CC'}
                  onChange={(e) => handleChange('brand_color_1', e.target.value)}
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
                  value={settings.brand_color_2 || '#FF6600'}
                  onChange={(e) => handleChange('brand_color_2', e.target.value)}
                  className="w-16 h-10 p-1 bg-white/10 border-white/20"
                />
                <Input
                  type="text"
                  value={settings.brand_color_2 || '#FF6600'}
                  onChange={(e) => handleChange('brand_color_2', e.target.value)}
                  className="bg-white/10 border-white/20 text-white"
                  placeholder="#FF6600"
                />
              </div>
            </div>

            <div>
              <Label className="text-white">Accent Color 1 (optional)</Label>
              <div className="flex items-center space-x-2">
                <Input
                  type="color"
                  value={settings.brand_color_3 || '#00CC66'}
                  onChange={(e) => handleChange('brand_color_3', e.target.value)}
                  className="w-16 h-10 p-1 bg-white/10 border-white/20"
                />
                <Input
                  type="text"
                  value={settings.brand_color_3 || ''}
                  onChange={(e) => handleChange('brand_color_3', e.target.value)}
                  className="bg-white/10 border-white/20 text-white"
                  placeholder="#00CC66"
                />
              </div>
            </div>

            <div>
              <Label className="text-white">Accent Color 2 (optional)</Label>
              <div className="flex items-center space-x-2">
                <Input
                  type="color"
                  value={settings.brand_color_4 || '#CC0066'}
                  onChange={(e) => handleChange('brand_color_4', e.target.value)}
                  className="w-16 h-10 p-1 bg-white/10 border-white/20"
                />
                <Input
                  type="text"
                  value={settings.brand_color_4 || ''}
                  onChange={(e) => handleChange('brand_color_4', e.target.value)}
                  className="bg-white/10 border-white/20 text-white"
                  placeholder="#CC0066"
                />
              </div>
            </div>
          </div>

          <div>
            <Label className="text-white">Usage Notes (optional)</Label>
            <Textarea
              value={settings.brand_color_usage || ''}
              onChange={(e) => handleChange('brand_color_usage', e.target.value)}
              placeholder="e.g. 'Use blue for backgrounds, orange for accents'"
              className="bg-white/10 border-white/20 text-white"
            />
          </div>
        </CardContent>
      </Card>

      {/* Visual Style */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Eye className="w-5 h-5 mr-2" />
            Visual Style
          </CardTitle>
          <CardDescription className="text-gray-300">
            Define the overall look and feel of your visual content
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-white">Design Style</Label>
            <RadioGroup
              value={settings.design_style || 'Professional'}
              onValueChange={(value) => handleChange('design_style', value)}
              className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2"
            >
              {['Minimalist', 'Bold', 'Corporate', 'Artistic', 'Sleek', 'Friendly'].map((style) => (
                <div key={style} className="flex items-center space-x-2">
                  <RadioGroupItem value={style} id={style} />
                  <Label htmlFor={style} className="text-white text-sm">{style}</Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div>
            <Label className="text-white">Visual Mood</Label>
            <Select value={settings.visual_mood || 'Professional'} onValueChange={(value) => handleChange('visual_mood', value)}>
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['Energetic', 'Calm', 'Professional', 'Playful', 'Elegant', 'Dynamic'].map((mood) => (
                  <SelectItem key={mood} value={mood}>{mood}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-white">Color Intensity: {settings.color_intensity || 6}</Label>
            <Slider
              value={[settings.color_intensity || 6]}
              onValueChange={(value) => handleChange('color_intensity', value[0])}
              max={10}
              min={1}
              step={1}
              className="mt-2"
            />
          </div>

          <div className="flex items-center justify-between">
            <Label className="text-white">Use gradients and color blending</Label>
            <Switch
              checked={settings.use_gradients || false}
              onCheckedChange={(checked) => handleChange('use_gradients', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Visual Elements */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Shapes className="w-5 h-5 mr-2" />
            Visual Elements
          </CardTitle>
          <CardDescription className="text-gray-300">
            Choose preferred visual elements and background styles
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-white">Preferred Elements</Label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
              {['Geometric shapes', 'Abstract patterns', 'Nature', 'Technology', 'Business', 'People'].map((element) => (
                <div key={element} className="flex items-center space-x-2">
                  <Checkbox
                    checked={(settings.visual_elements || []).includes(element)}
                    onCheckedChange={() => handleElementToggle(element)}
                  />
                  <Label className="text-white text-sm">{element}</Label>
                </div>
              ))}
            </div>
          </div>

          <div>
            <Label className="text-white">Background Style</Label>
            <RadioGroup
              value={settings.background_style || 'Abstract'}
              onValueChange={(value) => handleChange('background_style', value)}
              className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2"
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

      {/* Industry & Restrictions */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Building className="w-5 h-5 mr-2" />
            Industry & Restrictions
          </CardTitle>
          <CardDescription className="text-gray-300">
            Specify your industry context and visual restrictions
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-white">Industry</Label>
            <Select value={settings.business_industry || 'Technology'} onValueChange={(value) => handleChange('business_industry', value)}>
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['Technology', 'Finance', 'Healthcare', 'Education', 'Retail', 'Services', 'Creative', 'Other'].map((industry) => (
                  <SelectItem key={industry} value={industry}>{industry}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {settings.business_industry === 'Other' && (
            <div>
              <Label className="text-white">If Other – enter industry</Label>
              <Input
                value={settings.custom_industry || ''}
                onChange={(e) => handleChange('custom_industry', e.target.value)}
                className="bg-white/10 border-white/20 text-white"
                placeholder="Enter your industry"
              />
            </div>
          )}

          <div>
            <Label className="text-white">Visual Elements to Avoid</Label>
            <Textarea
              value={settings.avoid_elements || ''}
              onChange={(e) => handleChange('avoid_elements', e.target.value)}
              placeholder="e.g. 'No religious symbols, avoid dark themes'"
              className="bg-white/10 border-white/20 text-white"
            />
          </div>

          <div>
            <Label className="text-white">Colors or Styles to Avoid</Label>
            <Textarea
              value={settings.avoid_colors || ''}
              onChange={(e) => handleChange('avoid_colors', e.target.value)}
              placeholder="e.g. 'No red colors, avoid neon styles'"
              className="bg-white/10 border-white/20 text-white"
            />
          </div>

          <div className="flex items-center justify-between">
            <Label className="text-white">Adapt visuals to post tone (if known)</Label>
            <Switch
              checked={settings.adapt_to_post_mood || false}
              onCheckedChange={(checked) => handleChange('adapt_to_post_mood', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label className="text-white">Include seasonal or trending visuals</Label>
            <Switch
              checked={settings.include_trends || false}
              onCheckedChange={(checked) => handleChange('include_trends', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Output Preferences */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Settings className="w-5 h-5 mr-2" />
            Output Preferences
          </CardTitle>
          <CardDescription className="text-gray-300">
            Configure image generation settings for Activepieces
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-white">Output Format</Label>
              <Select value={settings.image_format || 'Square (1024x1024)'} onValueChange={(value) => handleChange('image_format', value)}>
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
              <Select value={settings.image_quality || 'HD'} onValueChange={(value) => handleChange('image_quality', value)}>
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

          <div>
            <Label className="text-white">Visual Complexity: {settings.visual_complexity || 6}</Label>
            <Slider
              value={[settings.visual_complexity || 6]}
              onValueChange={(value) => handleChange('visual_complexity', value[0])}
              max={10}
              min={1}
              step={1}
              className="mt-2"
            />
          </div>

          <div className="flex items-center justify-between">
            <Label className="text-white">Use photography style</Label>
            <Switch
              checked={settings.use_photography || false}
              onCheckedChange={(checked) => handleChange('use_photography', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label className="text-white">Use multiple visual layers</Label>
            <Switch
              checked={settings.use_layers || false}
              onCheckedChange={(checked) => handleChange('use_layers', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Rules for Prompt */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Rules for Prompt (for Activepieces)</CardTitle>
          <CardDescription className="text-gray-300">
            Configure how the AI should interpret and apply your visual preferences
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="text-white">Enforce use of brand colors</Label>
            <Switch
              checked={settings.enforce_colors || true}
              onCheckedChange={(checked) => handleChange('enforce_colors', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label className="text-white">Keep visual style consistent</Label>
            <Switch
              checked={settings.enforce_consistency || true}
              onCheckedChange={(checked) => handleChange('enforce_consistency', checked)}
            />
          </div>

          <div>
            <Label className="text-white">Creative Freedom Level: {settings.creative_freedom || 5}</Label>
            <Slider
              value={[settings.creative_freedom || 5]}
              onValueChange={(value) => handleChange('creative_freedom', value[0])}
              max={10}
              min={1}
              step={1}
              className="mt-2"
            />
          </div>

          <div className="flex items-center justify-between">
            <Label className="text-white">Use metaphorical or symbolic visuals</Label>
            <Switch
              checked={settings.use_metaphors || false}
              onCheckedChange={(checked) => handleChange('use_metaphors', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label className="text-white">Include content-related icons or objects</Label>
            <Switch
              checked={settings.include_content_icons || true}
              onCheckedChange={(checked) => handleChange('include_content_icons', checked)}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default VisualDesign;
