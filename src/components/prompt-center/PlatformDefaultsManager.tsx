
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Settings, Save, RefreshCw, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { PLATFORM_DEFAULTS } from '@/lib/prompt-system/platform-defaults';
import type { PlatformDefaults } from '@/lib/prompt-system/types';

const PlatformDefaultsManager = () => {
  const { toast } = useToast();
  const [defaults, setDefaults] = useState<PlatformDefaults>(PLATFORM_DEFAULTS);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const handleDefaultChange = (field: keyof PlatformDefaults, value: any) => {
    setDefaults(prev => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleArrayFieldChange = (field: keyof PlatformDefaults, index: number, value: string) => {
    setDefaults(prev => {
      const array = [...(prev[field] as string[])];
      array[index] = value;
      return { ...prev, [field]: array };
    });
    setHasChanges(true);
  };

  const addArrayItem = (field: keyof PlatformDefaults) => {
    setDefaults(prev => ({
      ...prev,
      [field]: [...(prev[field] as string[]), '']
    }));
    setHasChanges(true);
  };

  const removeArrayItem = (field: keyof PlatformDefaults, index: number) => {
    setDefaults(prev => {
      const array = [...(prev[field] as string[])];
      array.splice(index, 1);
      return { ...prev, [field]: array };
    });
    setHasChanges(true);
  };

  const saveDefaults = async () => {
    setIsSaving(true);
    try {
      // In a real implementation, this would save to database
      console.log('Saving platform defaults:', defaults);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setHasChanges(false);
      toast({
        title: "Platform Defaults Saved",
        description: "Changes will apply to all new article generations"
      });
    } catch (error) {
      console.error('Error saving platform defaults:', error);
      toast({
        title: "Save Failed",
        description: "Failed to save platform defaults. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const resetToOriginal = () => {
    setDefaults(PLATFORM_DEFAULTS);
    setHasChanges(true);
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Settings className="w-5 h-5 text-orange-400" />
          Platform Defaults Manager
        </CardTitle>
        <CardDescription className="text-gray-300">
          Configure the core business rules and quality standards that apply to all users.
        </CardDescription>
        <div className="flex items-center gap-2">
          <Badge className="bg-orange-500/20 text-orange-400">
            Admin Only
          </Badge>
          <Badge className="bg-red-500/20 text-red-400">
            Affects All Users
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Speaker Attribution Settings */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-white">Speaker Attribution Rules</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Default Speaker Attribution
              </label>
              <select
                value={defaults.speakerAttribution.toString()}
                onChange={(e) => handleDefaultChange('speakerAttribution', e.target.value === 'true')}
                className="w-full bg-white/10 border border-white/20 text-white rounded px-3 py-2"
              >
                <option value="false">No Attribution (Default)</option>
                <option value="true">Include Attribution</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Minimum Word Count
              </label>
              <Input
                type="number"
                value={defaults.minimumWordCount}
                onChange={(e) => handleDefaultChange('minimumWordCount', parseInt(e.target.value))}
                className="bg-white/10 border-white/20 text-white"
                min="300"
                max="10000"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Speaker Attribution Rule
            </label>
            <Textarea
              value={defaults.speakerRule}
              onChange={(e) => handleDefaultChange('speakerRule', e.target.value)}
              className="bg-white/10 border-white/20 text-white"
              rows={3}
            />
          </div>
        </div>

        {/* Core Forbidden Actions */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">Core Forbidden Actions</h3>
            <Button
              size="sm"
              variant="outline"
              onClick={() => addArrayItem('coreForbiddenActions')}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              Add Rule
            </Button>
          </div>
          {defaults.coreForbiddenActions.map((action, index) => (
            <div key={index} className="flex gap-2">
              <Textarea
                value={action}
                onChange={(e) => handleArrayFieldChange('coreForbiddenActions', index, e.target.value)}
                className="bg-white/10 border-white/20 text-white flex-1"
                rows={2}
                placeholder="Enter forbidden action rule..."
              />
              <Button
                size="sm"
                variant="destructive"
                onClick={() => removeArrayItem('coreForbiddenActions', index)}
                className="mt-1"
              >
                Remove
              </Button>
            </div>
          ))}
        </div>

        {/* Quality Standards */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">Quality Standards</h3>
            <Button
              size="sm"
              variant="outline"
              onClick={() => addArrayItem('qualityStandards')}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              Add Standard
            </Button>
          </div>
          {defaults.qualityStandards.map((standard, index) => (
            <div key={index} className="flex gap-2">
              <Textarea
                value={standard}
                onChange={(e) => handleArrayFieldChange('qualityStandards', index, e.target.value)}
                className="bg-white/10 border-white/20 text-white flex-1"
                rows={2}
                placeholder="Enter quality standard..."
              />
              <Button
                size="sm"
                variant="destructive"
                onClick={() => removeArrayItem('qualityStandards', index)}
                className="mt-1"
              >
                Remove
              </Button>
            </div>
          ))}
        </div>

        {/* SEO Requirements */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-white">SEO Requirements</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Keyword Density (%)
              </label>
              <Input
                type="number"
                value={defaults.seoRequirements.keywordDensity}
                onChange={(e) => handleDefaultChange('seoRequirements', {
                  ...defaults.seoRequirements,
                  keywordDensity: parseFloat(e.target.value)
                })}
                className="bg-white/10 border-white/20 text-white"
                min="0.5"
                max="5.0"
                step="0.1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Default Language
              </label>
              <Input
                value={defaults.defaultLanguage}
                onChange={(e) => handleDefaultChange('defaultLanguage', e.target.value)}
                className="bg-white/10 border-white/20 text-white"
              />
            </div>
          </div>
        </div>

        {/* Warning Section */}
        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded p-4">
          <div className="flex items-center gap-2 text-yellow-400 mb-2">
            <AlertTriangle className="w-4 h-4" />
            <span className="font-medium">Important Notice</span>
          </div>
          <p className="text-yellow-300 text-sm">
            Changes to platform defaults will affect all future article generations for all users. 
            Existing user overrides will still take priority, but default behavior will change 
            for users who haven't specified preferences.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          <div className="text-sm text-gray-400">
            {hasChanges ? 'You have unsaved changes' : 'All changes saved'}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={resetToOriginal}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Reset to Original
            </Button>
            <Button
              onClick={saveDefaults}
              disabled={!hasChanges || isSaving}
              className="bg-orange-600 hover:bg-orange-700 text-white"
            >
              {isSaving ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save Platform Defaults
                </>
              )}
            </Button>
          </div>
        </div>

        <div className="text-xs text-gray-400 bg-slate-800/50 p-3 rounded">
          <strong>System Impact:</strong> These settings define the foundational rules for content generation. 
          Users can override specific settings through their strategy preferences, but these defaults ensure 
          consistent quality and brand standards across all generated content.
        </div>
      </CardContent>
    </Card>
  );
};

export default PlatformDefaultsManager;
