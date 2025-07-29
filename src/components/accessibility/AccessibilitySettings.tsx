import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Eye, 
  Volume2, 
  MousePointer, 
  Keyboard, 
  Monitor, 
  Smartphone,
  Settings,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';

interface AccessibilitySettingsProps {
  className?: string;
}

export const AccessibilitySettings: React.FC<AccessibilitySettingsProps> = ({ className }) => {
  const [settings, setSettings] = useState({
    highContrast: false,
    reducedMotion: false,
    largeText: false,
    screenReader: false,
    keyboardNavigation: true,
    focusIndicators: true,
    colorBlindMode: false,
    fontSize: 16,
    lineHeight: 1.5,
    theme: 'auto'
  });

  const [activeTab, setActiveTab] = useState('visual');

  const handleSettingChange = (key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));

    // Apply settings immediately
    applyAccessibilitySettings(key, value);
  };

  const applyAccessibilitySettings = (key: string, value: any) => {
    const root = document.documentElement;
    
    switch (key) {
      case 'highContrast':
        if (value) {
          root.style.setProperty('--background', '#000000');
          root.style.setProperty('--foreground', '#ffffff');
        } else {
          root.style.removeProperty('--background');
          root.style.removeProperty('--foreground');
        }
        break;
      
      case 'reducedMotion':
        if (value) {
          root.style.setProperty('--animation-duration', '0.01ms');
        } else {
          root.style.removeProperty('--animation-duration');
        }
        break;
      
      case 'largeText':
        if (value) {
          root.style.setProperty('--font-size', '18px');
        } else {
          root.style.setProperty('--font-size', '16px');
        }
        break;
      
      case 'fontSize':
        root.style.setProperty('--font-size', `${value}px`);
        break;
      
      case 'lineHeight':
        root.style.setProperty('--line-height', value.toString());
        break;
    }
  };

  const resetSettings = () => {
    setSettings({
      highContrast: false,
      reducedMotion: false,
      largeText: false,
      screenReader: false,
      keyboardNavigation: true,
      focusIndicators: true,
      colorBlindMode: false,
      fontSize: 16,
      lineHeight: 1.5,
      theme: 'auto'
    });
    
    // Reset all CSS custom properties
    const root = document.documentElement;
    root.style.removeProperty('--background');
    root.style.removeProperty('--foreground');
    root.style.removeProperty('--animation-duration');
    root.style.setProperty('--font-size', '16px');
    root.style.setProperty('--line-height', '1.5');
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Accessibility Settings
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Customize the interface to meet your accessibility needs
          </p>
        </div>
        <Button onClick={resetSettings} variant="outline">
          <Settings className="w-4 h-4 mr-2" />
          Reset to Default
        </Button>
      </div>

      {/* Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Visual Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Eye className="w-5 h-5 mr-2" />
              Visual Settings
            </CardTitle>
            <CardDescription>
              Adjust visual elements for better visibility
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="high-contrast">High Contrast Mode</Label>
                <p className="text-sm text-gray-500">
                  Increase contrast for better visibility
                </p>
              </div>
              <Switch
                id="high-contrast"
                checked={settings.highContrast}
                onCheckedChange={(value) => handleSettingChange('highContrast', value)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="large-text">Large Text</Label>
                <p className="text-sm text-gray-500">
                  Increase text size for better readability
                </p>
              </div>
              <Switch
                id="large-text"
                checked={settings.largeText}
                onCheckedChange={(value) => handleSettingChange('largeText', value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="font-size">Font Size</Label>
              <Slider
                id="font-size"
                value={[settings.fontSize]}
                onValueChange={([value]) => handleSettingChange('fontSize', value)}
                max={24}
                min={12}
                step={1}
                className="w-full"
              />
              <p className="text-sm text-gray-500">
                Current size: {settings.fontSize}px
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="line-height">Line Height</Label>
              <Slider
                id="line-height"
                value={[settings.lineHeight * 10]}
                onValueChange={([value]) => handleSettingChange('lineHeight', value / 10)}
                max={30}
                min={10}
                step={1}
                className="w-full"
              />
              <p className="text-sm text-gray-500">
                Current: {settings.lineHeight}
              </p>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="color-blind">Color Blind Friendly</Label>
                <p className="text-sm text-gray-500">
                  Use patterns and shapes in addition to color
                </p>
              </div>
              <Switch
                id="color-blind"
                checked={settings.colorBlindMode}
                onCheckedChange={(value) => handleSettingChange('colorBlindMode', value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Interaction Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <MousePointer className="w-5 h-5 mr-2" />
              Interaction Settings
            </CardTitle>
            <CardDescription>
              Customize how you interact with the interface
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="reduced-motion">Reduced Motion</Label>
                <p className="text-sm text-gray-500">
                  Minimize animations and transitions
                </p>
              </div>
              <Switch
                id="reduced-motion"
                checked={settings.reducedMotion}
                onCheckedChange={(value) => handleSettingChange('reducedMotion', value)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="keyboard-nav">Keyboard Navigation</Label>
                <p className="text-sm text-gray-500">
                  Enable keyboard-only navigation
                </p>
              </div>
              <Switch
                id="keyboard-nav"
                checked={settings.keyboardNavigation}
                onCheckedChange={(value) => handleSettingChange('keyboardNavigation', value)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="focus-indicators">Focus Indicators</Label>
                <p className="text-sm text-gray-500">
                  Show clear focus indicators
                </p>
              </div>
              <Switch
                id="focus-indicators"
                checked={settings.focusIndicators}
                onCheckedChange={(value) => handleSettingChange('focusIndicators', value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="theme">Theme</Label>
              <Select
                value={settings.theme}
                onValueChange={(value) => handleSettingChange('theme', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Auto (System)</SelectItem>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="dark">Dark</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Accessibility Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <CheckCircle className="w-5 h-5 mr-2 text-green-500" />
            Accessibility Status
          </CardTitle>
          <CardDescription>
            Current accessibility features and recommendations
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center space-x-2 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <CheckCircle className="w-4 h-4 text-green-500" />
              <span className="text-sm font-medium">Keyboard Navigation</span>
            </div>
            <div className="flex items-center space-x-2 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <CheckCircle className="w-4 h-4 text-green-500" />
              <span className="text-sm font-medium">Focus Indicators</span>
            </div>
            <div className="flex items-center space-x-2 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
              <AlertTriangle className="w-4 h-4 text-yellow-500" />
              <span className="text-sm font-medium">High Contrast</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}; 