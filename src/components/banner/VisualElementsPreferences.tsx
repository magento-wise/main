
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Shapes } from 'lucide-react';

interface VisualElementsSettings {
  visual_elements?: string[];
  preferred_elements?: string[];
  inspiration_keywords?: string[];
}

interface VisualElementsPreferencesProps {
  localSettings: Partial<VisualElementsSettings>;
  updateSetting: (key: keyof VisualElementsSettings, value: any) => void;
}

const VisualElementsPreferences: React.FC<VisualElementsPreferencesProps> = ({
  localSettings,
  updateSetting
}) => {
  const [newKeyword, setNewKeyword] = useState('');

  const availableElements = [
    'geometric shapes',
    'organic forms',
    'abstract patterns',
    'data visualization',
    'network connections',
    'flowing lines',
    'gradient meshes',
    'particle systems',
    'architectural elements',
    'natural textures',
    'technology',
    'business',
    'people',
    'nature'
  ];

  const togglePreferredElement = (element: string) => {
    const elements = localSettings.visual_elements || localSettings.preferred_elements || [];
    if (elements.includes(element)) {
      updateSetting('visual_elements', elements.filter(e => e !== element));
    } else {
      updateSetting('visual_elements', [...elements, element]);
    }
  };

  const addKeyword = () => {
    if (newKeyword.trim()) {
      const keywords = localSettings.inspiration_keywords || [];
      if (!keywords.includes(newKeyword.trim())) {
        updateSetting('inspiration_keywords', [...keywords, newKeyword.trim()]);
        setNewKeyword('');
      }
    }
  };

  const removeKeyword = (keyword: string) => {
    const keywords = localSettings.inspiration_keywords || [];
    updateSetting('inspiration_keywords', keywords.filter(k => k !== keyword));
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Shapes className="w-5 h-5 mr-2" />
          Visual Elements & Preferences
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label className="text-white mb-3 block">Preferred Visual Elements</Label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {availableElements.map((element) => (
              <div key={element} className="flex items-center space-x-2">
                <Checkbox
                  id={element}
                  checked={(localSettings.visual_elements || localSettings.preferred_elements || []).includes(element)}
                  onCheckedChange={() => togglePreferredElement(element)}
                />
                <Label htmlFor={element} className="text-white text-sm cursor-pointer">
                  {element}
                </Label>
              </div>
            ))}
          </div>
        </div>

        <Separator className="bg-white/20" />

        <div>
          <Label className="text-white mb-2 block">Inspiration Keywords</Label>
          <div className="flex gap-2 mb-2">
            <Input
              value={newKeyword}
              onChange={(e) => setNewKeyword(e.target.value)}
              placeholder="Add inspiration keyword..."
              onKeyPress={(e) => e.key === 'Enter' && addKeyword()}
              className="bg-white/10 border-white/20 text-white"
            />
            <Button onClick={addKeyword} size="sm" variant="outline" className="bg-white/10 border-white/20 text-white">
              Add
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {(localSettings.inspiration_keywords || []).map((keyword) => (
              <Badge
                key={keyword}
                className="cursor-pointer bg-blue-500/20 text-blue-400 hover:bg-blue-500/30"
                onClick={() => removeKeyword(keyword)}
              >
                {keyword} ×
              </Badge>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default VisualElementsPreferences;
