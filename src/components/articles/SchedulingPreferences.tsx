
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Clock, Settings, Bell, CheckCircle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface SchedulingPreferencesProps {
  customerId: string;
}

interface StrategySettings {
  monitoringInterval?: number;
  maxArticlesPerRun?: number;
  preferredTimeRange?: string;
  enableNotifications?: boolean;
  lastUpdated?: string;
  [key: string]: any;
}

const SchedulingPreferences: React.FC<SchedulingPreferencesProps> = ({ customerId }) => {
  const [preferences, setPreferences] = useState({
    enableAutoGeneration: true,
    monitoringInterval: 6, // hours
    maxArticlesPerRun: 5,
    preferredTimeRange: 'any', // any, morning, afternoon, evening
    enableNotifications: true
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadPreferences();
  }, [customerId]);

  const loadPreferences = async () => {
    try {
      const { data: customer, error } = await supabase
        .from('customers')
        .select('strategy_settings, automation_status')
        .eq('id', customerId)
        .single();

      if (error) throw error;

      if (customer?.strategy_settings) {
        // Type guard to check if strategy_settings is an object
        const strategySettings = customer.strategy_settings as StrategySettings;
        
        setPreferences({
          enableAutoGeneration: customer.automation_status === 'active',
          monitoringInterval: strategySettings.monitoringInterval || 6,
          maxArticlesPerRun: strategySettings.maxArticlesPerRun || 5,
          preferredTimeRange: strategySettings.preferredTimeRange || 'any',
          enableNotifications: strategySettings.enableNotifications !== false
        });
      }
    } catch (error) {
      console.error('Error loading preferences:', error);
      toast({
        title: "Error",
        description: "Failed to load scheduling preferences",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const savePreferences = async () => {
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('customers')
        .update({
          automation_status: preferences.enableAutoGeneration ? 'active' : 'paused',
          strategy_settings: {
            monitoringInterval: preferences.monitoringInterval,
            maxArticlesPerRun: preferences.maxArticlesPerRun,
            preferredTimeRange: preferences.preferredTimeRange,
            enableNotifications: preferences.enableNotifications,
            lastUpdated: new Date().toISOString()
          }
        })
        .eq('id', customerId);

      if (error) throw error;

      toast({
        title: "Preferences Saved",
        description: "Your scheduling preferences have been updated successfully",
      });
    } catch (error) {
      console.error('Error saving preferences:', error);
      toast({
        title: "Error",
        description: "Failed to save scheduling preferences",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="text-center text-gray-400">Loading preferences...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Settings className="w-5 h-5 mr-2 text-blue-500" />
          Automated Scheduling Preferences
        </CardTitle>
        <CardDescription className="text-gray-300">
          Configure how often the system should check for new videos and generate articles
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Enable Auto Generation */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <Label className="text-white">Enable Automatic Article Generation</Label>
            <p className="text-sm text-gray-400">
              Automatically generate articles when new videos are found
            </p>
          </div>
          <Switch
            checked={preferences.enableAutoGeneration}
            onCheckedChange={(checked) => 
              setPreferences(prev => ({ ...prev, enableAutoGeneration: checked }))
            }
          />
        </div>

        {preferences.enableAutoGeneration && (
          <>
            {/* Monitoring Interval */}
            <div className="space-y-2">
              <Label className="text-white flex items-center">
                <Clock className="w-4 h-4 mr-2" />
                Monitoring Interval
              </Label>
              <Select
                value={preferences.monitoringInterval.toString()}
                onValueChange={(value) => 
                  setPreferences(prev => ({ ...prev, monitoringInterval: parseInt(value) }))
                }
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Every hour</SelectItem>
                  <SelectItem value="2">Every 2 hours</SelectItem>
                  <SelectItem value="4">Every 4 hours</SelectItem>
                  <SelectItem value="6">Every 6 hours</SelectItem>
                  <SelectItem value="12">Every 12 hours</SelectItem>
                  <SelectItem value="24">Daily</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-sm text-gray-400">
                How often should we check your channels for new videos?
              </p>
            </div>

            {/* Max Articles Per Run */}
            <div className="space-y-2">
              <Label className="text-white">Maximum Articles Per Check</Label>
              <Select
                value={preferences.maxArticlesPerRun.toString()}
                onValueChange={(value) => 
                  setPreferences(prev => ({ ...prev, maxArticlesPerRun: parseInt(value) }))
                }
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 article</SelectItem>
                  <SelectItem value="3">3 articles</SelectItem>
                  <SelectItem value="5">5 articles</SelectItem>
                  <SelectItem value="10">10 articles</SelectItem>
                  <SelectItem value="0">No limit</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-sm text-gray-400">
                Limit how many articles are generated per monitoring cycle
              </p>
            </div>

            {/* Preferred Time Range */}
            <div className="space-y-2">
              <Label className="text-white">Preferred Processing Time</Label>
              <Select
                value={preferences.preferredTimeRange}
                onValueChange={(value) => 
                  setPreferences(prev => ({ ...prev, preferredTimeRange: value }))
                }
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any time</SelectItem>
                  <SelectItem value="morning">Morning (6 AM - 12 PM)</SelectItem>
                  <SelectItem value="afternoon">Afternoon (12 PM - 6 PM)</SelectItem>
                  <SelectItem value="evening">Evening (6 PM - 12 AM)</SelectItem>
                  <SelectItem value="night">Night (12 AM - 6 AM)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-sm text-gray-400">
                When would you prefer article generation to happen?
              </p>
            </div>

            {/* Enable Notifications */}
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label className="text-white flex items-center">
                  <Bell className="w-4 h-4 mr-2" />
                  Enable Notifications
                </Label>
                <p className="text-sm text-gray-400">
                  Get notified when new articles are generated
                </p>
              </div>
              <Switch
                checked={preferences.enableNotifications}
                onCheckedChange={(checked) => 
                  setPreferences(prev => ({ ...prev, enableNotifications: checked }))
                }
              />
            </div>
          </>
        )}

        {/* Save Button */}
        <div className="pt-4">
          <Button
            onClick={savePreferences}
            disabled={isSaving}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isSaving ? (
              <>
                <Clock className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                Save Preferences
              </>
            )}
          </Button>
        </div>

        {/* Status Info */}
        <div className="mt-4 p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
          <div className="flex items-center text-blue-400 text-sm">
            <Clock className="w-4 h-4 mr-2" />
            <span>
              {preferences.enableAutoGeneration 
                ? `Articles will be automatically generated every ${preferences.monitoringInterval} hours`
                : 'Automatic article generation is disabled'
              }
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default SchedulingPreferences;
