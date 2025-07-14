
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Building } from 'lucide-react';

interface RestrictionsOutputSettings {
  avoid_elements?: string[];
  avoid_colors?: string;
  image_format?: string;
  image_quality?: string;
  adapt_to_post_mood?: boolean;
  include_trends?: boolean;
  use_layers?: boolean;
  use_metaphors?: boolean;
  enforce_colors?: boolean;
  enforce_consistency?: boolean;
  include_content_icons?: boolean;
  creative_freedom?: number;
}

interface RestrictionsOutputPreferencesProps {
  localSettings: Partial<RestrictionsOutputSettings>;
  updateSetting: (key: keyof RestrictionsOutputSettings, value: any) => void;
}

const RestrictionsOutputPreferences: React.FC<RestrictionsOutputPreferencesProps> = ({
  localSettings,
  updateSetting
}) => {
  const [newAvoidElement, setNewAvoidElement] = useState('');

  const addAvoidElement = () => {
    if (newAvoidElement.trim()) {
      const elements = localSettings.avoid_elements || [];
      if (!elements.includes(newAvoidElement.trim())) {
        updateSetting('avoid_elements', [...elements, newAvoidElement.trim()]);
        setNewAvoidElement('');
      }
    }
  };

  const removeAvoidElement = (element: string) => {
    const elements = localSettings.avoid_elements || [];
    updateSetting('avoid_elements', elements.filter(e => e !== element));
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Building className="w-5 h-5 mr-2" />
          Restrictions & Output Preferences
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-white">Visual Elements to Avoid</Label>
            <div className="flex gap-2 mb-2">
              <Input
                value={newAvoidElement}
                onChange={(e) => setNewAvoidElement(e.target.value)}
                placeholder="Add element to avoid..."
                onKeyPress={(e) => e.key === 'Enter' && addAvoidElement()}
                className="bg-white/10 border-white/20 text-white"
              />
              <Button onClick={addAvoidElement} size="sm" variant="outline" className="bg-white/10 border-white/20 text-white">
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {(localSettings.avoid_elements || []).map((element) => (
                <Badge
                  key={element}
                  variant="destructive"
                  className="cursor-pointer"
                  onClick={() => removeAvoidElement(element)}
                >
                  {element} ×
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <Label className="text-white">Colors or Styles to Avoid</Label>
            <Textarea
              value={localSettings.avoid_colors || ''}
              onChange={(e) => updateSetting('avoid_colors', e.target.value)}
              placeholder="e.g. 'No red colors, avoid neon styles'"
              className="bg-white/10 border-white/20 text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-white">Output Format</Label>
              <Select
                value={localSettings.image_format || 'Landscape (1792x1024)'}
                onValueChange={(value) => updateSetting('image_format', value)}
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Square (1024x1024)">Square (1024x1024)</SelectItem>
                  <SelectItem value="Landscape (1792x1024)">Landscape (1792x1024)</SelectItem>
                  <SelectItem value="Portrait (1024x1792)">Portrait (1024x1792)</SelectItem>
                </SelectContent>
              </Select>
          </div>

          <div>
            <Label className="text-white">Image Quality</Label>
            <Select
              value={localSettings.image_quality || 'HD'}
              onValueChange={(value) => updateSetting('image_quality', value)}
            >
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Standard">Standard</SelectItem>
                <SelectItem value="HD">HD</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center justify-between">
            <Label className="text-white">Adapt visuals to post tone</Label>
            <Switch
              checked={localSettings.adapt_to_post_mood || false}
              onCheckedChange={(checked) => updateSetting('adapt_to_post_mood', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label className="text-white">Include seasonal/trending visuals</Label>
            <Switch
              checked={localSettings.include_trends || false}
              onCheckedChange={(checked) => updateSetting('include_trends', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label className="text-white">Use multiple visual layers</Label>
            <Switch
              checked={localSettings.use_layers || false}
              onCheckedChange={(checked) => updateSetting('use_layers', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label className="text-white">Use metaphorical/symbolic visuals</Label>
            <Switch
              checked={localSettings.use_metaphors || false}
              onCheckedChange={(checked) => updateSetting('use_metaphors', checked)}
            />
          </div>
        </div>

        <Separator className="bg-white/20" />

        <div>
          <h4 className="text-white font-medium mb-3">Prompt Rules for AI Generation</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between">
              <Label className="text-white">Enforce use of brand colors</Label>
              <Switch
                checked={localSettings.enforce_colors !== false}
                onCheckedChange={(checked) => updateSetting('enforce_colors', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label className="text-white">Keep visual style consistent</Label>
              <Switch
                checked={localSettings.enforce_consistency !== false}
                onCheckedChange={(checked) => updateSetting('enforce_consistency', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label className="text-white">Include content-related icons/objects</Label>
              <Switch
                checked={localSettings.include_content_icons !== false}
                onCheckedChange={(checked) => updateSetting('include_content_icons', checked)}
              />
            </div>
          </div>

          <div className="mt-4">
            <Label className="text-white">Creative Freedom Level: {localSettings.creative_freedom || 5}</Label>
            <Slider
              value={[localSettings.creative_freedom || 5]}
              onValueChange={(value) => updateSetting('creative_freedom', value[0])}
              max={10}
              min={1}
              step={1}
              className="mt-2"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>Strict (Follow rules exactly)</span>
              <span>Balanced</span>
              <span>Creative (More interpretation)</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default RestrictionsOutputPreferences;
