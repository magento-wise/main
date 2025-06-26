
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Palette } from 'lucide-react';
import { VisualDesign as VisualDesignType } from '@/hooks/strategy/types';

interface VisualDesignProps {
  visualDesign: VisualDesignType;
  onVisualDesignChange: (visualDesign: VisualDesignType) => void;
}

const VisualDesign: React.FC<VisualDesignProps> = ({
  visualDesign,
  onVisualDesignChange
}) => {
  const handleChange = (key: keyof VisualDesignType, value: any) => {
    onVisualDesignChange({
      ...visualDesign,
      [key]: value
    });
  };

  return (
    <div className="space-y-6">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Palette className="w-5 h-5 mr-2" />
            Visual Design Settings
          </CardTitle>
          <CardDescription className="text-gray-300">
            Configure the visual style and branding for your content
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Brand Colors */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label className="text-white">Primary Color</Label>
              <Input
                type="color"
                value={visualDesign.brand_color_1}
                onChange={(e) => handleChange('brand_color_1', e.target.value)}
                className="h-10 w-full"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-white">Secondary Color</Label>
              <Input
                type="color"
                value={visualDesign.brand_color_2}
                onChange={(e) => handleChange('brand_color_2', e.target.value)}
                className="h-10 w-full"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-white">Accent Color</Label>
              <Input
                type="color"
                value={visualDesign.brand_color_3}
                onChange={(e) => handleChange('brand_color_3', e.target.value)}
                className="h-10 w-full"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-white">Supporting Color</Label>
              <Input
                type="color"
                value={visualDesign.brand_color_4}
                onChange={(e) => handleChange('brand_color_4', e.target.value)}
                className="h-10 w-full"
              />
            </div>
          </div>

          {/* Design Style */}
          <div className="space-y-2">
            <Label className="text-white">Design Style</Label>
            <Select
              value={visualDesign.design_style}
              onValueChange={(value) => handleChange('design_style', value)}
            >
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-white/20">
                <SelectItem value="Modern Minimalist">Modern Minimalist</SelectItem>
                <SelectItem value="Corporate Professional">Corporate Professional</SelectItem>
                <SelectItem value="Creative Artistic">Creative Artistic</SelectItem>
                <SelectItem value="Tech Futuristic">Tech Futuristic</SelectItem>
                <SelectItem value="Warm Personal">Warm Personal</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Visual Mood */}
          <div className="space-y-2">
            <Label className="text-white">Visual Mood</Label>
            <Select
              value={visualDesign.visual_mood}
              onValueChange={(value) => handleChange('visual_mood', value)}
            >
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-white/20">
                <SelectItem value="Professional">Professional</SelectItem>
                <SelectItem value="Friendly">Friendly</SelectItem>
                <SelectItem value="Energetic">Energetic</SelectItem>
                <SelectItem value="Calm">Calm</SelectItem>
                <SelectItem value="Bold">Bold</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Color Intensity */}
          <div className="space-y-2">
            <Label className="text-white">Color Intensity</Label>
            <Slider
              value={[visualDesign.color_intensity]}
              onValueChange={(value) => handleChange('color_intensity', value[0])}
              max={10}
              min={1}
              step={1}
              className="w-full"
            />
            <div className="text-sm text-gray-400">
              Current: {visualDesign.color_intensity}/10
            </div>
          </div>

          {/* Switches */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between">
              <Label className="text-white">Use Gradients</Label>
              <Switch
                checked={visualDesign.use_gradients}
                onCheckedChange={(checked) => handleChange('use_gradients', checked)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label className="text-white">Enforce Colors</Label>
              <Switch
                checked={visualDesign.enforce_colors}
                onCheckedChange={(checked) => handleChange('enforce_colors', checked)}
              />
            </div>
          </div>

          {/* Industry */}
          <div className="space-y-2">
            <Label className="text-white">Business Industry</Label>
            <Select
              value={visualDesign.business_industry}
              onValueChange={(value) => handleChange('business_industry', value)}
            >
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-white/20">
                <SelectItem value="Technology">Technology</SelectItem>
                <SelectItem value="Healthcare">Healthcare</SelectItem>
                <SelectItem value="Finance">Finance</SelectItem>
                <SelectItem value="Education">Education</SelectItem>
                <SelectItem value="Retail">Retail</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Color Usage Description */}
          <div className="space-y-2">
            <Label className="text-white">Brand Color Usage</Label>
            <Textarea
              value={visualDesign.brand_color_usage}
              onChange={(e) => handleChange('brand_color_usage', e.target.value)}
              placeholder="Describe how brand colors should be used..."
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default VisualDesign;
