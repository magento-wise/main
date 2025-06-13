
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Palette, Settings, Eye } from 'lucide-react';

interface DALLEBrandExtension {
  imageStyle: 'abstract' | 'geometric' | 'organic' | 'tech' | 'artistic';
  colorIntensity: 'subtle' | 'moderate' | 'vibrant';
  complexityLevel: 'simple' | 'moderate' | 'complex';
  preferredElements: string[];
  avoidElements: string[];
  inspirationKeywords: string[];
}

interface DalleBannerSettingsProps {
  settings: DALLEBrandExtension;
  onSettingsChange: (settings: DALLEBrandExtension) => void;
  onPreviewGenerate: () => void;
  isGenerating?: boolean;
}

const DalleBannerSettings: React.FC<DalleBannerSettingsProps> = ({
  settings,
  onSettingsChange,
  onPreviewGenerate,
  isGenerating = false
}) => {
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

  const updateSettings = (key: keyof DALLEBrandExtension, value: any) => {
    onSettingsChange({ ...settings, [key]: value });
  };

  const addKeyword = () => {
    if (newKeyword.trim() && !settings.inspirationKeywords.includes(newKeyword.trim())) {
      updateSettings('inspirationKeywords', [...settings.inspirationKeywords, newKeyword.trim()]);
      setNewKeyword('');
    }
  };

  const removeKeyword = (keyword: string) => {
    updateSettings('inspirationKeywords', settings.inspirationKeywords.filter(k => k !== keyword));
  };

  const addAvoidElement = () => {
    if (newAvoidElement.trim() && !settings.avoidElements.includes(newAvoidElement.trim())) {
      updateSettings('avoidElements', [...settings.avoidElements, newAvoidElement.trim()]);
      setNewAvoidElement('');
    }
  };

  const removeAvoidElement = (element: string) => {
    updateSettings('avoidElements', settings.avoidElements.filter(e => e !== element));
  };

  const togglePreferredElement = (element: string) => {
    const isSelected = settings.preferredElements.includes(element);
    if (isSelected) {
      updateSettings('preferredElements', settings.preferredElements.filter(e => e !== element));
    } else {
      updateSettings('preferredElements', [...settings.preferredElements, element]);
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Sparkles className="w-5 h-5 mr-2" />
          DALL-E Banner Generation Settings
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Image Style */}
        <div>
          <Label className="text-white">Image Style</Label>
          <Select 
            value={settings.imageStyle} 
            onValueChange={(value: any) => updateSettings('imageStyle', value)}
          >
            <SelectTrigger className="bg-white/10 border-white/20 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="abstract">Abstract</SelectItem>
              <SelectItem value="geometric">Geometric</SelectItem>
              <SelectItem value="organic">Organic</SelectItem>
              <SelectItem value="tech">Tech/Digital</SelectItem>
              <SelectItem value="artistic">Artistic</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Color Intensity */}
        <div>
          <Label className="text-white">Color Intensity</Label>
          <Select 
            value={settings.colorIntensity} 
            onValueChange={(value: any) => updateSettings('colorIntensity', value)}
          >
            <SelectTrigger className="bg-white/10 border-white/20 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="subtle">Subtle</SelectItem>
              <SelectItem value="moderate">Moderate</SelectItem>
              <SelectItem value="vibrant">Vibrant</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Complexity Level */}
        <div>
          <Label className="text-white">Complexity Level</Label>
          <Select 
            value={settings.complexityLevel} 
            onValueChange={(value: any) => updateSettings('complexityLevel', value)}
          >
            <SelectTrigger className="bg-white/10 border-white/20 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="simple">Simple</SelectItem>
              <SelectItem value="moderate">Moderate</SelectItem>
              <SelectItem value="complex">Complex</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Preferred Elements */}
        <div>
          <Label className="text-white mb-3 block">Preferred Visual Elements</Label>
          <div className="grid grid-cols-2 gap-2">
            {availableElements.map((element) => (
              <div key={element} className="flex items-center space-x-2">
                <Checkbox
                  id={element}
                  checked={settings.preferredElements.includes(element)}
                  onCheckedChange={() => togglePreferredElement(element)}
                />
                <Label htmlFor={element} className="text-sm text-gray-300 cursor-pointer">
                  {element}
                </Label>
              </div>
            ))}
          </div>
        </div>

        {/* Inspiration Keywords */}
        <div>
          <Label className="text-white mb-2 block">Inspiration Keywords</Label>
          <div className="flex gap-2 mb-2">
            <Input
              value={newKeyword}
              onChange={(e) => setNewKeyword(e.target.value)}
              placeholder="Add inspiration keyword..."
              className="bg-white/10 border-white/20 text-white"
              onKeyPress={(e) => e.key === 'Enter' && addKeyword()}
            />
            <Button onClick={addKeyword} size="sm" className="bg-purple-600 hover:bg-purple-700">
              Add
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {settings.inspirationKeywords.map((keyword) => (
              <Badge
                key={keyword}
                className="bg-purple-600/20 text-purple-300 border-purple-500/20 cursor-pointer"
                onClick={() => removeKeyword(keyword)}
              >
                {keyword} ×
              </Badge>
            ))}
          </div>
        </div>

        {/* Avoid Elements */}
        <div>
          <Label className="text-white mb-2 block">Elements to Avoid</Label>
          <div className="flex gap-2 mb-2">
            <Input
              value={newAvoidElement}
              onChange={(e) => setNewAvoidElement(e.target.value)}
              placeholder="Add element to avoid..."
              className="bg-white/10 border-white/20 text-white"
              onKeyPress={(e) => e.key === 'Enter' && addAvoidElement()}
            />
            <Button onClick={addAvoidElement} size="sm" className="bg-red-600 hover:bg-red-700">
              Add
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {settings.avoidElements.map((element) => (
              <Badge
                key={element}
                className="bg-red-600/20 text-red-300 border-red-500/20 cursor-pointer"
                onClick={() => removeAvoidElement(element)}
              >
                {element} ×
              </Badge>
            ))}
          </div>
        </div>

        {/* Preview Generation */}
        <div className="pt-4 border-t border-white/10">
          <Button
            onClick={onPreviewGenerate}
            disabled={isGenerating}
            className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
          >
            <Eye className="w-4 h-4 mr-2" />
            {isGenerating ? 'Generating Preview...' : 'Generate Preview Banner'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default DalleBannerSettings;
