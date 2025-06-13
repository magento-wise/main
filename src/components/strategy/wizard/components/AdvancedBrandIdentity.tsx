
import React from 'react';
import BrandColorPicker from './BrandColorPicker';
import VisualStyleSettings from './VisualStyleSettings';
import BrandElementsSettings from './BrandElementsSettings';
import BrandPreviewTabs from './BrandPreviewTabs';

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

  const updateVisualStyle = (value: string) => {
    onUpdateField('visualStyle', value);
  };

  // Convert strategy to brand settings for DALL-E
  const brandSettings = {
    primaryColor: strategy.brandColors.primary,
    secondaryColor: strategy.brandColors.secondary,
    accentColor: strategy.brandColors.accent,
    style: strategy.visualStyle as any || 'professional',
    industry: 'business', // Default or could be derived from strategy
    mood: 'professional' as any, // Could be mapped from toneStyle
    visualElements: ['modern elements', 'professional patterns'],
    brandPersonality: strategy.toneStyle || ['professional']
  };

  return (
    <div className="space-y-6">
      <BrandColorPicker
        brandColors={strategy.brandColors}
        onUpdateBrandColors={updateBrandColors}
      />

      <VisualStyleSettings
        visualStyle={strategy.visualStyle}
        onUpdateVisualStyle={updateVisualStyle}
      />

      <BrandElementsSettings />

      <BrandPreviewTabs
        strategy={strategy}
        brandSettings={brandSettings}
      />
    </div>
  );
};

export default AdvancedBrandIdentity;
