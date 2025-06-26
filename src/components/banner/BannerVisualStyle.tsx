
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Eye } from 'lucide-react';

interface BannerVisualStyleSettings {
  design_style?: string;
  visual_mood?: string;
  banner_style?: string;
  color_intensity_level?: number;
  color_intensity?: string;
  visual_complexity?: number;
  complexity_level?: string;
  use_gradients?: boolean;
  use_photography?: boolean;
  background_style?: string;
}

interface BannerVisualStyleProps {
  localSettings: Partial<BannerVisualStyleSettings>;
  updateSetting: (key: keyof BannerVisualStyleSettings, value: any) => void;
}

const BannerVisualStyle: React.FC<BannerVisualStyleProps> = ({
  localSettings,
  updateSetting
}) => {
  return (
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
  );
};

export default BannerVisualStyle;
