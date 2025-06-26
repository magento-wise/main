
import React from 'react';
import VisualDesign from './VisualDesign';
import { VisualDesign as VisualDesignType } from '@/hooks/strategy/types';

interface VisualDesignSettingsProps {
  visualDesign: VisualDesignType;
  onVisualDesignChange: (visualDesign: VisualDesignType) => void;
}

const VisualDesignSettings: React.FC<VisualDesignSettingsProps> = ({
  visualDesign,
  onVisualDesignChange
}) => {
  return (
    <VisualDesign
      visualDesign={visualDesign}
      onVisualDesignChange={onVisualDesignChange}
    />
  );
};

export default VisualDesignSettings;
