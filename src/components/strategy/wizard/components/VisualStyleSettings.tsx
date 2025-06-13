
import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface VisualStyleSettingsProps {
  visualStyle: string;
  onUpdateVisualStyle: (value: string) => void;
}

const VisualStyleSettings: React.FC<VisualStyleSettingsProps> = ({
  visualStyle,
  onUpdateVisualStyle
}) => {
  return (
    <div>
      <h3 className="text-lg font-semibold text-white mb-4">Visual Style Preferences</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="design-style" className="text-white">Design Style</Label>
          <Select 
            value={visualStyle || 'professional'}
            onValueChange={onUpdateVisualStyle}
          >
            <SelectTrigger className="bg-white/10 border-white/20 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="professional">Professional</SelectItem>
              <SelectItem value="modern">Modern</SelectItem>
              <SelectItem value="minimal">Minimalist</SelectItem>
              <SelectItem value="creative">Creative</SelectItem>
              <SelectItem value="tech">Tech</SelectItem>
              <SelectItem value="corporate">Corporate</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="visual-mood" className="text-white">Visual Mood</Label>
          <Select defaultValue="authoritative">
            <SelectTrigger className="bg-white/10 border-white/20 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="authoritative">Authoritative</SelectItem>
              <SelectItem value="energetic">Energetic</SelectItem>
              <SelectItem value="calm">Calm</SelectItem>
              <SelectItem value="sophisticated">Sophisticated</SelectItem>
              <SelectItem value="playful">Playful</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
};

export default VisualStyleSettings;
