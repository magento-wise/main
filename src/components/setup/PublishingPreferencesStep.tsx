
import React from 'react';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { SetupData } from '@/hooks/useSetupForm';

interface PublishingPreferencesStepProps {
  setupData: SetupData;
  onInputChange: (field: string, value: string) => void;
}

const PublishingPreferencesStep = ({ setupData, onInputChange }: PublishingPreferencesStepProps) => {
  return (
    <div className="space-y-6">
      <div>
        <Label className="text-white text-lg font-medium">Publishing Mode</Label>
        <div className="mt-4 space-y-4">
          <div className="flex items-center space-x-3">
            <input
              type="radio"
              id="automatic"
              name="publishing_mode"
              value="automatic"
              checked={setupData.publishingMode === 'automatic'}
              onChange={(e) => onInputChange('publishingMode', e.target.value)}
              className="text-blue-500"
            />
            <div>
              <Label htmlFor="automatic" className="text-white font-medium">
                Automatic Publishing
              </Label>
              <p className="text-sm text-gray-400">
                Articles are published immediately after generation
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <input
              type="radio"
              id="manual"
              name="publishing_mode"
              value="manual"
              checked={setupData.publishingMode === 'manual'}
              onChange={(e) => onInputChange('publishingMode', e.target.value)}
              className="text-blue-500"
            />
            <div>
              <Label htmlFor="manual" className="text-white font-medium">
                Manual Review
              </Label>
              <p className="text-sm text-gray-400">
                Review and approve articles before publishing
              </p>
            </div>
          </div>
        </div>
      </div>

      <div>
        <Label className="text-white text-lg font-medium">Automation Status</Label>
        <div className="mt-4 flex items-center space-x-3">
          <Switch
            checked={setupData.automationStatus === 'active'}
            onCheckedChange={(checked) => 
              onInputChange('automationStatus', checked ? 'active' : 'inactive')
            }
          />
          <div>
            <p className="text-white font-medium">
              {setupData.automationStatus === 'active' 
                ? 'Content automation is running' 
                : 'Content automation is paused'
              }
            </p>
            <p className="text-sm text-gray-400">
              Enable or disable automatic content generation
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublishingPreferencesStep;
