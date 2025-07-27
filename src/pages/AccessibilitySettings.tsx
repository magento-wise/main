import React from 'react';
import { AccessibilitySettings as AccessibilitySettingsComponent } from '@/components/accessibility/AccessibilitySettings';
import { ResponsiveLayout } from '@/components/accessibility/ResponsiveLayout';

export const AccessibilitySettingsPage: React.FC = () => {
  return (
    <ResponsiveLayout className="container mx-auto py-6">
      <AccessibilitySettingsComponent />
    </ResponsiveLayout>
  );
};