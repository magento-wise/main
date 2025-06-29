
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Globe, RefreshCw } from 'lucide-react';

interface ExtendedBannerSettings {
  brand_color_1?: string;
  brand_color_2?: string;
  brand_color_3?: string;
  brand_color_4?: string;
  brand_color_usage?: string;
  business_industry?: string;
  custom_industry?: string;
  primary_brand_color?: string;
  secondary_brand_color?: string;
  accent_color?: string;
}

interface AutoDetectedBrandSettingsProps {
  localSettings: Partial<ExtendedBannerSettings>;
  updateSetting: (key: keyof ExtendedBannerSettings, value: any) => void;
  onAutoDetect: () => void;
}

const AutoDetectedBrandSettings: React.FC<AutoDetectedBrandSettingsProps> = ({
  localSettings,
  updateSetting,
  onAutoDetect
}) => {
  return (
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
            onClick={onAutoDetect}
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
  );
};

export default AutoDetectedBrandSettings;
