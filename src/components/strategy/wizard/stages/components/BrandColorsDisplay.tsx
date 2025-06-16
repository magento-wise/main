
import React from 'react';
import { BrandColors } from '../types';

interface BrandColorsDisplayProps {
  colors: BrandColors;
  visualStyle: string;
}

const BrandColorsDisplay: React.FC<BrandColorsDisplayProps> = ({ 
  colors, 
  visualStyle 
}) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center space-x-2">
        <div 
          className="w-4 h-4 rounded-full border border-white/20" 
          style={{ backgroundColor: colors.primary }}
        />
        <span className="text-gray-300 text-sm">Primary: {colors.primary}</span>
      </div>
      <div className="flex items-center space-x-2">
        <div 
          className="w-4 h-4 rounded-full border border-white/20" 
          style={{ backgroundColor: colors.secondary }}
        />
        <span className="text-gray-300 text-sm">Secondary: {colors.secondary}</span>
      </div>
      <p className="text-gray-300 text-sm">Style: {visualStyle || 'Professional'}</p>
    </div>
  );
};

export default BrandColorsDisplay;
