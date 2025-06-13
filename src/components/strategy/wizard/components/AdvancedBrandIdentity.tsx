import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import BrandBannerPreview from './BrandBannerPreview';

interface Strategy {
  contentGoals: string[];
  targetAudience: string;
  toneStyle: string[];
  contentTopics: string[];
  callToActions: string[];
  brandColors: {
    primary: string;
    secondary: string;
    accent?: string;
  };
  visualStyle: string;
}

interface AdvancedBrandIdentityProps {
  strategy: Strategy;
  onUpdateField: (field: keyof Strategy, value: any) => void;
}

const AdvancedBrandIdentity: React.FC<AdvancedBrandIdentityProps> = ({
  strategy,
  onUpdateField
}) => {
  const updateBrandColors = (colorType: string, value: string) => {
    onUpdateField('brandColors', {
      ...strategy.brandColors,
      [colorType]: value
    });
  };

  return (
    <div className="space-y-6">
      {/* Add Banner Preview at the top */}
      <BrandBannerPreview strategy={strategy} />

      {/* Brand Colors Section */}
      <div>
        <h3 className="text-lg font-semibold text-white mb-4">Brand Colors</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label htmlFor="primary-color" className="text-white">Primary Color</Label>
            <div className="flex items-center space-x-2">
              <Input
                type="color"
                value={strategy.brandColors.primary}
                onChange={(e) => updateBrandColors('primary', e.target.value)}
                className="w-12 h-8 p-0 border-none"
              />
              <Input
                value={strategy.brandColors.primary}
                onChange={(e) => updateBrandColors('primary', e.target.value)}
                className="bg-white/10 border-white/20 text-white"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="secondary-color" className="text-white">Secondary Color</Label>
            <div className="flex items-center space-x-2">
              <Input
                type="color"
                value={strategy.brandColors.secondary}
                onChange={(e) => updateBrandColors('secondary', e.target.value)}
                className="w-12 h-8 p-0 border-none"
              />
              <Input
                value={strategy.brandColors.secondary}
                onChange={(e) => updateBrandColors('secondary', e.target.value)}
                className="bg-white/10 border-white/20 text-white"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="accent-color" className="text-white">Accent Color</Label>
            <div className="flex items-center space-x-2">
              <Input
                type="color"
                value={strategy.brandColors.accent || '#10b981'}
                onChange={(e) => updateBrandColors('accent', e.target.value)}
                className="w-12 h-8 p-0 border-none"
              />
              <Input
                value={strategy.brandColors.accent || '#10b981'}
                onChange={(e) => updateBrandColors('accent', e.target.value)}
                className="bg-white/10 border-white/20 text-white"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Visual Style Preferences Section */}
      <div>
        <h3 className="text-lg font-semibold text-white mb-4">Visual Style Preferences</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="design-style" className="text-white">Design Style</Label>
            <Select defaultValue="professional">
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="professional">Professional</SelectItem>
                <SelectItem value="modern">Modern</SelectItem>
                <SelectItem value="minimalist">Minimalist</SelectItem>
                <SelectItem value="creative">Creative</SelectItem>
                <SelectItem value="bold">Bold</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="visual-mood" className="text-white">Visual Mood</Label>
            <Select defaultValue="trustworthy">
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="trustworthy">Trustworthy</SelectItem>
                <SelectItem value="innovative">Innovative</SelectItem>
                <SelectItem value="approachable">Approachable</SelectItem>
                <SelectItem value="premium">Premium</SelectItem>
                <SelectItem value="energetic">Energetic</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Elements to Avoid Section */}
      <div>
        <Label htmlFor="brand-elements" className="text-white">Elements to Avoid</Label>
        <Textarea
          id="brand-elements"
          placeholder="Describe any visual elements, colors, or styles to avoid..."
          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
          rows={3}
        />
      </div>

      {/* Typography Preferences Section */}
      <div>
        <Label htmlFor="typography" className="text-white">Typography Preferences</Label>
        <Select defaultValue="modern">
          <SelectTrigger className="bg-white/10 border-white/20 text-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="modern">Modern Sans-serif</SelectItem>
            <SelectItem value="classic">Classic Serif</SelectItem>
            <SelectItem value="elegant">Elegant Script</SelectItem>
            <SelectItem value="bold">Bold Display</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};

export default AdvancedBrandIdentity;
