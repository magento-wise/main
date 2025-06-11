
import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';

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

interface AdvancedAIOptionsProps {
  strategy: Strategy;
  onUpdateField: (field: keyof Strategy, value: any) => void;
}

const AdvancedAIOptions: React.FC<AdvancedAIOptionsProps> = ({
  strategy,
  onUpdateField
}) => {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-white mb-4">AI Content Settings</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label htmlFor="quality-level" className="text-white">Content Quality Level</Label>
            <Select defaultValue="standard">
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="basic">Basic</SelectItem>
                <SelectItem value="standard">Standard</SelectItem>
                <SelectItem value="premium">Premium</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="content-length" className="text-white">Article Length</Label>
            <Select defaultValue="medium">
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="short">Short (500-800 words)</SelectItem>
                <SelectItem value="medium">Medium (800-1200 words)</SelectItem>
                <SelectItem value="long">Long (1200+ words)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-white">AI Enhancement Features</h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
            <div>
              <Label className="text-white">SEO Optimization</Label>
              <p className="text-sm text-gray-400">Include keywords and meta descriptions</p>
            </div>
            <Switch defaultChecked />
          </div>

          <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
            <div>
              <Label className="text-white">Include trends</Label>
              <p className="text-sm text-gray-400">Reference current industry trends</p>
            </div>
            <Switch />
          </div>

          <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
            <div>
              <Label className="text-white">Auto-approve content</Label>
              <p className="text-sm text-gray-400">Skip manual review for trusted AI content</p>
            </div>
            <Switch />
          </div>
        </div>
      </div>

      <div>
        <Label className="text-white mb-4 block">Creative Freedom Level</Label>
        <div className="px-4">
          <Slider
            defaultValue={[5]}
            max={10}
            min={1}
            step={1}
            className="w-full"
          />
          <div className="flex justify-between text-sm text-gray-400 mt-2">
            <span>Conservative</span>
            <span>Balanced</span>
            <span>Creative</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdvancedAIOptions;
