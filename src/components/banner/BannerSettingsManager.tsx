
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Palette, Settings, Save } from 'lucide-react';
import { useBannerSettings } from '@/hooks/useBannerSettings';
import type { UserBannerSettings } from '@/hooks/useBannerSettings';
import { useAuth } from '@/hooks/useAuth';

const BannerSettingsManager: React.FC = () => {
  const { user } = useAuth();
  const { settings: bannerSettings, isLoading: loading, updateSettings: saveBannerSettings } = useBannerSettings(user?.id || '');
  const [localSettings, setLocalSettings] = useState<Partial<UserBannerSettings>>(bannerSettings || {});
  const [newKeyword, setNewKeyword] = useState('');
  const [newAvoidElement, setNewAvoidElement] = useState('');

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
    'natural textures'
  ];

  React.useEffect(() => {
    if (bannerSettings) {
      setLocalSettings(bannerSettings);
    }
  }, [bannerSettings]);

  const handleSave = async () => {
    await saveBannerSettings(localSettings);
  };

  const updateSetting = (key: keyof UserBannerSettings, value: any) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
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

  const togglePreferredElement = (element: string) => {
    const elements = localSettings.preferred_elements || [];
    if (elements.includes(element)) {
      updateSetting('preferred_elements', elements.filter(e => e !== element));
    } else {
      updateSetting('preferred_elements', [...elements, element]);
    }
  };

  if (loading && !localSettings) {
    return <div className="p-4">Loading banner settings...</div>;
  }

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center">
          <Palette className="w-5 h-5 mr-2" />
          AI Banner Generation Settings
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Brand Colors */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label>Primary Brand Color</Label>
            <Input
              type="color"
              value={localSettings.primary_brand_color || '#007BFF'}
              onChange={(e) => updateSetting('primary_brand_color', e.target.value)}
            />
          </div>
          <div>
            <Label>Secondary Brand Color</Label>
            <Input
              type="color"
              value={localSettings.secondary_brand_color || '#6C757D'}
              onChange={(e) => updateSetting('secondary_brand_color', e.target.value)}
            />
          </div>
          <div>
            <Label>Accent Color</Label>
            <Input
              type="color"
              value={localSettings.accent_color || '#28A745'}
              onChange={(e) => updateSetting('accent_color', e.target.value)}
            />
          </div>
        </div>

        {/* Style Settings */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>Design Style</Label>
            <Select
              value={localSettings.design_style || 'modern'}
              onValueChange={(value) => updateSetting('design_style', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="modern">Modern</SelectItem>
                <SelectItem value="professional">Professional</SelectItem>
                <SelectItem value="minimal">Minimal</SelectItem>
                <SelectItem value="creative">Creative</SelectItem>
                <SelectItem value="tech">Tech</SelectItem>
                <SelectItem value="corporate">Corporate</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Visual Mood</Label>
            <Select
              value={localSettings.visual_mood || 'sophisticated'}
              onValueChange={(value) => updateSetting('visual_mood', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="energetic">Energetic</SelectItem>
                <SelectItem value="calm">Calm</SelectItem>
                <SelectItem value="sophisticated">Sophisticated</SelectItem>
                <SelectItem value="playful">Playful</SelectItem>
                <SelectItem value="authoritative">Authoritative</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Banner Settings */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label>Banner Style</Label>
            <Select
              value={localSettings.banner_style || 'abstract'}
              onValueChange={(value) => updateSetting('banner_style', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="abstract">Abstract</SelectItem>
                <SelectItem value="geometric">Geometric</SelectItem>
                <SelectItem value="organic">Organic</SelectItem>
                <SelectItem value="tech">Tech</SelectItem>
                <SelectItem value="artistic">Artistic</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Color Intensity</Label>
            <Select
              value={localSettings.color_intensity || 'moderate'}
              onValueChange={(value) => updateSetting('color_intensity', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="subtle">Subtle</SelectItem>
                <SelectItem value="moderate">Moderate</SelectItem>
                <SelectItem value="vibrant">Vibrant</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Complexity Level</Label>
            <Select
              value={localSettings.complexity_level || 'moderate'}
              onValueChange={(value) => updateSetting('complexity_level', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="simple">Simple</SelectItem>
                <SelectItem value="moderate">Moderate</SelectItem>
                <SelectItem value="complex">Complex</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Business Industry */}
        <div>
          <Label>Business Industry</Label>
          <Input
            value={localSettings.business_industry || ''}
            onChange={(e) => updateSetting('business_industry', e.target.value)}
            placeholder="e.g., Technology, Healthcare, Finance..."
          />
        </div>

        {/* Preferred Elements */}
        <div>
          <Label className="mb-3 block">Preferred Visual Elements</Label>
          <div className="grid grid-cols-2 gap-2">
            {availableElements.map((element) => (
              <div key={element} className="flex items-center space-x-2">
                <Checkbox
                  id={element}
                  checked={(localSettings.preferred_elements || []).includes(element)}
                  onCheckedChange={() => togglePreferredElement(element)}
                />
                <Label htmlFor={element} className="text-sm cursor-pointer">
                  {element}
                </Label>
              </div>
            ))}
          </div>
        </div>

        {/* Inspiration Keywords */}
        <div>
          <Label className="mb-2 block">Inspiration Keywords</Label>
          <div className="flex gap-2 mb-2">
            <Input
              value={newKeyword}
              onChange={(e) => setNewKeyword(e.target.value)}
              placeholder="Add inspiration keyword..."
              onKeyPress={(e) => e.key === 'Enter' && addKeyword()}
            />
            <Button onClick={addKeyword} size="sm">
              Add
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {(localSettings.inspiration_keywords || []).map((keyword) => (
              <Badge
                key={keyword}
                className="cursor-pointer"
                onClick={() => removeKeyword(keyword)}
              >
                {keyword} ×
              </Badge>
            ))}
          </div>
        </div>

        {/* Elements to Avoid */}
        <div>
          <Label className="mb-2 block">Elements to Avoid</Label>
          <div className="flex gap-2 mb-2">
            <Input
              value={newAvoidElement}
              onChange={(e) => setNewAvoidElement(e.target.value)}
              placeholder="Add element to avoid..."
              onKeyPress={(e) => e.key === 'Enter' && addAvoidElement()}
            />
            <Button onClick={addAvoidElement} size="sm" variant="outline">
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

        {/* Save Button */}
        <div className="pt-4 border-t">
          <Button onClick={handleSave} disabled={loading} className="w-full">
            <Save className="w-4 h-4 mr-2" />
            {loading ? 'Saving...' : 'Save Banner Settings'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default BannerSettingsManager;
