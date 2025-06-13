
import React from 'react';
import AdvancedPublishingOptions from '../AdvancedPublishingOptions';
import { AdvancedPublishingSettings } from '../IntegrationTypes';

interface AdvancedPublishingSectionProps {
  settings: AdvancedPublishingSettings;
  onSettingChange: (field: string, value: any) => void;
}

const AdvancedPublishingSection: React.FC<AdvancedPublishingSectionProps> = ({
  settings,
  onSettingChange
}) => {
  return (
    <div className="md:col-span-2">
      <AdvancedPublishingOptions
        settings={settings}
        onSettingChange={onSettingChange}
      />
    </div>
  );
};

export default AdvancedPublishingSection;
