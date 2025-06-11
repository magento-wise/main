
import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';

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

interface AdvancedPublishingSettingsProps {
  strategy: Strategy;
  onUpdateField: (field: keyof Strategy, value: any) => void;
}

const AdvancedPublishingSettings: React.FC<AdvancedPublishingSettingsProps> = ({
  strategy,
  onUpdateField
}) => {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-white mb-4">Publishing Preferences</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label htmlFor="frequency" className="text-white">Publishing Frequency</Label>
            <Select defaultValue="weekly">
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="daily">Daily</SelectItem>
                <SelectItem value="weekly">Once a week</SelectItem>
                <SelectItem value="biweekly">Twice a week</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="content-types" className="text-white">Preferred Content Types</Label>
            <Select defaultValue="mixed">
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mixed">Mixed formats</SelectItem>
                <SelectItem value="blog-posts">Blog posts only</SelectItem>
                <SelectItem value="guides">How-to guides</SelectItem>
                <SelectItem value="listicles">List articles</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-white">Automation Settings</h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
            <div>
              <Label className="text-white">Auto-publish articles</Label>
              <p className="text-sm text-gray-400">Automatically publish approved content</p>
            </div>
            <Switch />
          </div>

          <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
            <div>
              <Label className="text-white">Manual review required</Label>
              <p className="text-sm text-gray-400">Review each article before publishing</p>
            </div>
            <Switch defaultChecked />
          </div>

          <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
            <div>
              <Label className="text-white">Generate featured images</Label>
              <p className="text-sm text-gray-400">Create AI-generated images for articles</p>
            </div>
            <Switch defaultChecked />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdvancedPublishingSettings;
