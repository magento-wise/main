import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Clock, Save, RotateCcw, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface DurationSettings {
  youtube_min_duration_seconds: number;
  youtube_shorts_max_duration_seconds: number;
  youtube_max_duration_seconds: number;
  youtube_exclude_shorts: boolean;
}

const YouTubeDurationSettings = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<DurationSettings>({
    youtube_min_duration_seconds: 240,
    youtube_shorts_max_duration_seconds: 60,
    youtube_max_duration_seconds: 7200,
    youtube_exclude_shorts: false
  });
  const [originalSettings, setOriginalSettings] = useState<DurationSettings>({
    youtube_min_duration_seconds: 240,
    youtube_shorts_max_duration_seconds: 60,
    youtube_max_duration_seconds: 7200,
    youtube_exclude_shorts: false
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      
      // First try to get from youtube_duration_settings table
      const { data: durationSettings, error: durationError } = await supabase
        .from('youtube_duration_settings')
        .select('*')
        .limit(1)
        .single();

      if (durationSettings && !durationError) {
        // Use settings from youtube_duration_settings table
        const settingsMap = {
          youtube_min_duration_seconds: durationSettings.min_duration_seconds,
          youtube_shorts_max_duration_seconds: durationSettings.shorts_max_duration_seconds,
          youtube_max_duration_seconds: durationSettings.max_duration_seconds,
          youtube_exclude_shorts: durationSettings.exclude_shorts
        };
        
        setSettings(settingsMap);
        setOriginalSettings(settingsMap);
        return;
      }

      // Fallback to system_controls table
      const { data, error } = await supabase
        .from('system_controls')
        .select('setting_key, setting_value')
        .in('setting_key', [
          'youtube_min_duration_seconds',
          'youtube_shorts_max_duration_seconds',
          'youtube_max_duration_seconds',
          'youtube_exclude_shorts'
        ]);

      if (error) throw error;

      const settingsMap: any = {};
      data?.forEach(item => {
        if (item.setting_key === 'youtube_exclude_shorts') {
          settingsMap[item.setting_key] = String(item.setting_value) === 'true';
        } else {
          settingsMap[item.setting_key] = parseInt(String(item.setting_value));
        }
      });

      setSettings(settingsMap);
      setOriginalSettings(settingsMap);
    } catch (error) {
      console.error('Error loading settings:', error);
      toast({
        title: "Error",
        description: "Failed to load YouTube duration settings",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    try {
      setSaving(true);

      // Validation
      if (settings.youtube_min_duration_seconds <= settings.youtube_shorts_max_duration_seconds) {
        toast({
          title: "Validation Error",
          description: "Minimum duration must be greater than Shorts max duration",
          variant: "destructive"
        });
        return;
      }

      if (settings.youtube_min_duration_seconds >= settings.youtube_max_duration_seconds) {
        toast({
          title: "Validation Error", 
          description: "Minimum duration must be less than maximum duration",
          variant: "destructive"
        });
        return;
      }

      // Update both system_controls and youtube_duration_settings tables
      
      // First, update system_controls table
      const updates = [
        {
          setting_key: 'youtube_min_duration_seconds',
          setting_value: settings.youtube_min_duration_seconds.toString(),
          updated_at: new Date().toISOString(),
          updated_by: (await supabase.auth.getUser()).data.user?.id
        },
        {
          setting_key: 'youtube_shorts_max_duration_seconds', 
          setting_value: settings.youtube_shorts_max_duration_seconds.toString(),
          updated_at: new Date().toISOString(),
          updated_by: (await supabase.auth.getUser()).data.user?.id
        },
        {
          setting_key: 'youtube_max_duration_seconds',
          setting_value: settings.youtube_max_duration_seconds.toString(),
          updated_at: new Date().toISOString(),
          updated_by: (await supabase.auth.getUser()).data.user?.id
        },
        {
          setting_key: 'youtube_exclude_shorts',
          setting_value: settings.youtube_exclude_shorts.toString(),
          updated_at: new Date().toISOString(),
          updated_by: (await supabase.auth.getUser()).data.user?.id
        }
      ];

      for (const update of updates) {
        const { error } = await supabase
          .from('system_controls')
          .update({
            setting_value: update.setting_value,
            updated_at: update.updated_at,
            updated_by: update.updated_by
          })
          .eq('setting_key', update.setting_key);

        if (error) throw error;
      }

      // Then, update youtube_duration_settings table
      const { error: durationError } = await supabase
        .from('youtube_duration_settings')
        .upsert({
          min_duration_seconds: settings.youtube_min_duration_seconds,
          max_duration_seconds: settings.youtube_max_duration_seconds,
          exclude_shorts: settings.youtube_exclude_shorts,
          shorts_max_duration_seconds: settings.youtube_shorts_max_duration_seconds,
          updated_at: new Date().toISOString()
        });

      if (durationError) {
        console.error('Error updating youtube_duration_settings:', durationError);
        // Don't throw error, as system_controls was updated successfully
      }

      setOriginalSettings(settings);
      toast({
        title: "Settings Saved",
        description: "YouTube duration settings have been updated successfully. Changes will apply to new video processing.",
      });
    } catch (error) {
      console.error('Error saving settings:', error);
      toast({
        title: "Error",
        description: "Failed to save YouTube duration settings",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const resetSettings = () => {
    setSettings(originalSettings);
  };

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    
    if (hours > 0) {
      return `${hours}h ${remainingMinutes}m`;
    }
    return `${minutes}m`;
  };

  const hasChanges = JSON.stringify(settings) !== JSON.stringify(originalSettings);

  if (loading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-400"></div>
            <span className="ml-2 text-white">Loading settings...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Clock className="w-5 h-5 mr-2 text-blue-400" />
          YouTube Duration Settings
        </CardTitle>
        <CardDescription className="text-gray-300">
          Configure duration limits for YouTube video processing and filtering
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        
        <Alert className="bg-blue-500/10 border-blue-500/20">
          <AlertCircle className="h-4 w-4 text-blue-400" />
          <AlertDescription className="text-blue-200">
            Changes to these settings will apply to newly processed videos. Videos already in the queue will use the previous settings.
          </AlertDescription> 
        </Alert>

        {/* Exclude Shorts Toggle */}
        <div className="bg-white/5 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label className="text-white text-sm font-medium">
                Exclude YouTube Shorts
              </Label>
              <p className="text-xs text-gray-400">
                When enabled, all YouTube Shorts (videos under {formatDuration(settings.youtube_shorts_max_duration_seconds)}) will be automatically excluded from article processing
              </p>
            </div>
            <Switch
              checked={settings.youtube_exclude_shorts}
              onCheckedChange={(checked) => setSettings(prev => ({
                ...prev,
                youtube_exclude_shorts: checked
              }))}
              className="data-[state=checked]:bg-blue-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* YouTube Shorts Max Duration */}
          <div className="space-y-2">
            <Label className="text-white text-sm font-medium">
              YouTube Shorts Max Duration
            </Label>
            <div className="relative">
              <Input
                type="number"
                min="15"
                max="120" 
                value={settings.youtube_shorts_max_duration_seconds}
                onChange={(e) => setSettings(prev => ({
                  ...prev,
                  youtube_shorts_max_duration_seconds: parseInt(e.target.value) || 60
                }))}
                className="bg-white/10 border-white/20 text-white"
                placeholder="60"
              />
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
                sec
              </div>
            </div>
            <p className="text-xs text-gray-400">
              Videos shorter than {formatDuration(settings.youtube_shorts_max_duration_seconds)} are rejected as Shorts
            </p>
          </div>

          {/* Minimum Duration */}
          <div className="space-y-2">
            <Label className="text-white text-sm font-medium">
              Minimum Duration for Articles
            </Label>
            <div className="relative">
              <Input
                type="number"
                min="120"
                max="1800"
                value={settings.youtube_min_duration_seconds}
                onChange={(e) => setSettings(prev => ({
                  ...prev,
                  youtube_min_duration_seconds: parseInt(e.target.value) || 240
                }))}
                className="bg-white/10 border-white/20 text-white"
                placeholder="240"
              />
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
                sec
              </div>
            </div>
            <p className="text-xs text-gray-400">
              Videos must be at least {formatDuration(settings.youtube_min_duration_seconds)} for quality articles
            </p>
          </div>

          {/* Maximum Duration */}
          <div className="space-y-2">
            <Label className="text-white text-sm font-medium">
              Maximum Duration Limit
            </Label>
            <div className="relative">
              <Input
                type="number"
                min="1800"
                max="14400"
                value={settings.youtube_max_duration_seconds}
                onChange={(e) => setSettings(prev => ({
                  ...prev,
                  youtube_max_duration_seconds: parseInt(e.target.value) || 7200
                }))}
                className="bg-white/10 border-white/20 text-white"
                placeholder="7200"
              />
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
                sec
              </div>
            </div>
            <p className="text-xs text-gray-400">
              Videos longer than {formatDuration(settings.youtube_max_duration_seconds)} may be skipped (optional limit)
            </p>
          </div>
        </div>

        {/* Current Logic Summary */}
        <div className="bg-white/5 rounded-lg p-4">
          <h4 className="text-white font-medium mb-3">Current Processing Logic:</h4>
          <div className="space-y-2 text-sm">
            {settings.youtube_exclude_shorts ? (
              <>
                <div className="flex items-center text-red-300">
                  <span className="w-3 h-3 bg-red-500 rounded-full mr-2"></span>
                  Videos under {formatDuration(settings.youtube_shorts_max_duration_seconds)} → Rejected as YouTube Shorts (excluded)
                </div>
                <div className="flex items-center text-orange-300">
                  <span className="w-3 h-3 bg-orange-500 rounded-full mr-2"></span>
                  Videos {formatDuration(settings.youtube_shorts_max_duration_seconds)} - {formatDuration(settings.youtube_min_duration_seconds - 1)} → Rejected (too short for quality articles)
                </div>
                <div className="flex items-center text-green-300">
                  <span className="w-3 h-3 bg-green-500 rounded-full mr-2"></span>
                  Videos {formatDuration(settings.youtube_min_duration_seconds)}+ → Accepted for processing
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center text-orange-300">
                  <span className="w-3 h-3 bg-orange-500 rounded-full mr-2"></span>
                  Videos under {formatDuration(settings.youtube_min_duration_seconds)} → Rejected (too short for quality articles)
                </div>
                <div className="flex items-center text-green-300">
                  <span className="w-3 h-3 bg-green-500 rounded-full mr-2"></span>
                  Videos {formatDuration(settings.youtube_min_duration_seconds)}+ → Accepted for processing
                </div>
              </>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        {hasChanges && (
          <div className="flex gap-3 pt-4 border-t border-white/10">
            <Button
              onClick={saveSettings}
              disabled={saving}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              <Save className="w-4 h-4 mr-2" />
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
            <Button
              onClick={resetSettings}
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default YouTubeDurationSettings;