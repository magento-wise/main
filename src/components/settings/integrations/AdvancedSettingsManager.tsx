
import React, { useState } from 'react';
import { AdvancedPublishingSettings } from '../IntegrationTypes';

export const useAdvancedSettingsManager = () => {
  const [advancedSettings, setAdvancedSettings] = useState<AdvancedPublishingSettings>({
    defaultAuthor: 'admin',
    defaultStatus: 'publish',
    featuredImageEnabled: true,
    seoFieldsEnabled: true,
    customFields: '',
    publishingFrequency: 'unlimited',
    timeZone: 'UTC',
    bulkScheduleEnabled: false
  });

  const handleAdvancedSettingChange = (field: string, value: any) => {
    setAdvancedSettings(prev => ({ ...prev, [field]: value }));
  };

  return {
    advancedSettings,
    handleAdvancedSettingChange
  };
};
