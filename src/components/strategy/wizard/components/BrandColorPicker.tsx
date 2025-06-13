
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

interface BrandColors {
  primary: string;
  secondary: string;
  accent?: string;
}

interface BrandColorPickerProps {
  brandColors: BrandColors;
  onUpdateBrandColors: (colorType: string, value: string) => void;
}

const BrandColorPicker: React.FC<BrandColorPickerProps> = ({
  brandColors,
  onUpdateBrandColors
}) => {
  return (
    <div>
      <h3 className="text-lg font-semibold text-white mb-4">Brand Colors</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <Label htmlFor="primary-color" className="text-white">Primary Color</Label>
          <div className="flex items-center space-x-2">
            <Input
              type="color"
              value={brandColors.primary}
              onChange={(e) => onUpdateBrandColors('primary', e.target.value)}
              className="w-12 h-8 p-0 border-none"
            />
            <Input
              value={brandColors.primary}
              onChange={(e) => onUpdateBrandColors('primary', e.target.value)}
              className="bg-white/10 border-white/20 text-white"
            />
          </div>
        </div>

        <div>
          <Label htmlFor="secondary-color" className="text-white">Secondary Color</Label>
          <div className="flex items-center space-x-2">
            <Input
              type="color"
              value={brandColors.secondary}
              onChange={(e) => onUpdateBrandColors('secondary', e.target.value)}
              className="w-12 h-8 p-0 border-none"
            />
            <Input
              value={brandColors.secondary}
              onChange={(e) => onUpdateBrandColors('secondary', e.target.value)}
              className="bg-white/10 border-white/20 text-white"
            />
          </div>
        </div>

        <div>
          <Label htmlFor="accent-color" className="text-white">Accent Color</Label>
          <div className="flex items-center space-x-2">
            <Input
              type="color"
              value={brandColors.accent || '#10b981'}
              onChange={(e) => onUpdateBrandColors('accent', e.target.value)}
              className="w-12 h-8 p-0 border-none"
            />
            <Input
              value={brandColors.accent || '#10b981'}
              onChange={(e) => onUpdateBrandColors('accent', e.target.value)}
              className="bg-white/10 border-white/20 text-white"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default BrandColorPicker;
