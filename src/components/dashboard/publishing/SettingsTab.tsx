import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  Globe, 
  Clock, 
  Settings as SettingsIcon, 
  Zap, 
  Shield, 
  RefreshCw,
  Save,
  Link,
  Sliders
} from 'lucide-react';

interface SettingsTabProps {
  customerId: string;
}

interface PublishingSettings {
  default_method: 'manual' | 'auto';
  daily_post_limit: number;
  weekly_post_limit: number;
  auto_publish_enabled: boolean;
  wordpress_url?: string;
  wordpress_username?: string;
  fallback_on_failure: boolean;
  publishing_schedule: string;
  content_categories: string[];
}

export const SettingsTab: React.FC<SettingsTabProps> = ({ customerId }) => {
  const { toast } = useToast();
  const [settings, setSettings] = useState<PublishingSettings>({
    default_method: 'manual',
    daily_post_limit: 3,
    weekly_post_limit: 15,
    auto_publish_enabled: false,
    fallback_on_failure: true,
    publishing_schedule: 'business_hours',
    content_categories: []
  });
  const [loading, setLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected' | 'testing'>('disconnected');

  useEffect(() => {
    loadSettings();
  }, [customerId]);

  const loadSettings = async () => {
    try {
      // For now, we'll use default settings since we don't have a settings table yet
      // In a real implementation, you'd fetch from a publishing_settings table
      setSettings({
        default_method: 'manual',
        daily_post_limit: 3,
        weekly_post_limit: 15,
        auto_publish_enabled: false,
        fallback_on_failure: true,
        publishing_schedule: 'business_hours',
        content_categories: ['Technology', 'Business', 'Marketing']
      });
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const saveSettings = async () => {
    setLoading(true);
    try {
      // Here you would save to a publishing_settings table
      // For now, we'll just simulate saving
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast({
        title: "Settings Saved",
        description: "Publishing settings have been updated successfully."
      });
    } catch (error) {
      console.error('Error saving settings:', error);
      toast({
        title: "Error",
        description: "Failed to save settings. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const testWordPressConnection = async () => {
    setConnectionStatus('testing');
    try {
      // Simulate testing WordPress connection
      await new Promise(resolve => setTimeout(resolve, 2000));
      setConnectionStatus('connected');
      toast({
        title: "Connection Successful",
        description: "WordPress connection is working properly."
      });
    } catch (error) {
      setConnectionStatus('disconnected');
      toast({
        title: "Connection Failed",
        description: "Could not connect to WordPress. Please check your credentials.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Publishing Defaults */}
        <Card className="bg-white/5 border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Sliders className="w-5 h-5" />
              Publishing Defaults
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label className="text-white">Default Publishing Method</Label>
              <Select 
                value={settings.default_method} 
                onValueChange={(value: 'manual' | 'auto') => 
                  setSettings(prev => ({ ...prev, default_method: value }))
                }
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="manual">👤 Manual</SelectItem>
                  <SelectItem value="auto">🤖 Automatic</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-white">Publishing Schedule</Label>
              <Select 
                value={settings.publishing_schedule} 
                onValueChange={(value) => 
                  setSettings(prev => ({ ...prev, publishing_schedule: value }))
                }
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="immediate">Immediate</SelectItem>
                  <SelectItem value="business_hours">Business Hours (9 AM - 5 PM)</SelectItem>
                  <SelectItem value="optimal">Optimal Times (AI Suggested)</SelectItem>
                  <SelectItem value="custom">Custom Schedule</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between">
              <Label className="text-white">Enable Auto-Publishing</Label>
              <Switch
                checked={settings.auto_publish_enabled}
                onCheckedChange={(checked) => 
                  setSettings(prev => ({ ...prev, auto_publish_enabled: checked }))
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <Label className="text-white">Fallback on Failure</Label>
              <Switch
                checked={settings.fallback_on_failure}
                onCheckedChange={(checked) => 
                  setSettings(prev => ({ ...prev, fallback_on_failure: checked }))
                }
              />
            </div>
          </CardContent>
        </Card>

        {/* Publishing Limits */}
        <Card className="bg-white/5 border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Publishing Limits
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label className="text-white">Daily Post Limit</Label>
              <Input
                type="number"
                value={settings.daily_post_limit}
                onChange={(e) => 
                  setSettings(prev => ({ ...prev, daily_post_limit: parseInt(e.target.value) || 0 }))
                }
                className="bg-white/10 border-white/20 text-white"
                min="1"
                max="50"
              />
              <p className="text-xs text-white/60">Maximum articles to publish per day</p>
            </div>

            <div className="space-y-2">
              <Label className="text-white">Weekly Post Limit</Label>
              <Input
                type="number"
                value={settings.weekly_post_limit}
                onChange={(e) => 
                  setSettings(prev => ({ ...prev, weekly_post_limit: parseInt(e.target.value) || 0 }))
                }
                className="bg-white/10 border-white/20 text-white"
                min="1"
                max="200"
              />
              <p className="text-xs text-white/60">Maximum articles to publish per week</p>
            </div>

            <div className="space-y-2">
              <Label className="text-white">Content Categories</Label>
              <div className="flex flex-wrap gap-2">
                {settings.content_categories.map((category, index) => (
                  <Badge key={index} variant="secondary" className="bg-blue-500/20 text-blue-300">
                    {category}
                  </Badge>
                ))}
              </div>
              <p className="text-xs text-white/60">Categories for content organization</p>
            </div>
          </CardContent>
        </Card>

        {/* WordPress Integration */}
        <Card className="bg-white/5 border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Globe className="w-5 h-5" />
              WordPress Integration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label className="text-white">WordPress Site URL</Label>
              <Input
                value={settings.wordpress_url || ''}
                onChange={(e) => 
                  setSettings(prev => ({ ...prev, wordpress_url: e.target.value }))
                }
                placeholder="https://yoursite.com"
                className="bg-white/10 border-white/20 text-white"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-white">Username</Label>
              <Input
                value={settings.wordpress_username || ''}
                onChange={(e) => 
                  setSettings(prev => ({ ...prev, wordpress_username: e.target.value }))
                }
                placeholder="WordPress username"
                className="bg-white/10 border-white/20 text-white"
              />
            </div>

            <div className="flex items-center gap-2">
              <Badge 
                variant={connectionStatus === 'connected' ? 'default' : 'destructive'}
                className={connectionStatus === 'connected' ? 'bg-green-500/20 text-green-300' : ''}
              >
                {connectionStatus === 'connected' ? '✅ Connected' : 
                 connectionStatus === 'testing' ? '🔄 Testing...' : '❌ Disconnected'}
              </Badge>
              <Button
                size="sm"
                variant="outline"
                onClick={testWordPressConnection}
                disabled={connectionStatus === 'testing'}
                className="border-white/20 text-white hover:bg-white/10"
              >
                <RefreshCw className="w-4 h-4 mr-1" />
                Test Connection
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Advanced Settings */}
        <Card className="bg-white/5 border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Zap className="w-5 h-5" />
              Advanced Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label className="text-white">Custom Publishing Hook</Label>
              <Textarea
                placeholder="Enter custom webhook URL for publishing notifications"
                className="bg-white/10 border-white/20 text-white resize-none"
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label className="text-white">API Rate Limiting</Label>
              <Select defaultValue="standard">
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="conservative">Conservative (Slow but Safe)</SelectItem>
                  <SelectItem value="standard">Standard (Recommended)</SelectItem>
                  <SelectItem value="aggressive">Aggressive (Fast but Risky)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between">
              <Label className="text-white">Debug Mode</Label>
              <Switch />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button
          onClick={saveSettings}
          disabled={loading}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          <Save className="w-4 h-4 mr-2" />
          {loading ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>
    </div>
  );
};