
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { User, Bell, Shield, Palette, Clock, Code } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import ChangePassword from '@/components/settings/ChangePassword';
import { TimezoneSettings } from '@/components/settings/TimezoneSettings';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import UsageLimitsManager from '@/components/customer/UsageLimitsManager';
import DevElementToggle from '@/components/dev-tools/DevElementToggle';

const Settings = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [timezone, setTimezone] = useState('UTC');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Load user's timezone setting
  useEffect(() => {
    const loadUserSettings = async () => {
      if (!user?.id) return;

      try {
        // Get customer record for the user
        const { data: customer, error: customerError } = await supabase
          .from('customers')
          .select('id')  // Remove timezone column reference
          .eq('user_id', user.id)
          .single();

        if (customerError) {
          console.error('Error loading customer settings:', customerError);
        } else {
          // Set default timezone since column doesn't exist
          setTimezone('America/New_York');
        }
      } catch (error) {
        console.error('Error loading settings:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadUserSettings();
  }, [user?.id]);

  // Save timezone setting
  const handleTimezoneChange = async (newTimezone: string): Promise<boolean> => {
    if (!user?.id) return false;

    setIsSaving(true);
    try {
      // Note: Timezone saving disabled since column doesn't exist
      // const { error } = await supabase
      //   .from('customers')
      //   .update({ timezone: newTimezone })
      //   .eq('user_id', user.id);

      const error = null; // Temporarily disabled
      if (error) {
        console.error('Error saving timezone:', error);
        toast({
          title: "Error",
          description: "Failed to save timezone setting. Please try again.",
          variant: "destructive",
        });
        return false;
      } else {
        setTimezone(newTimezone);
        return true;
      }
    } catch (error) {
      console.error('Error saving timezone:', error);
      toast({
        title: "Error",
        description: "Failed to save timezone setting. Please try again.",
        variant: "destructive",
      });
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-white">Loading settings...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white mb-2">Settings</h1>
          <p className="text-gray-300">Manage your account preferences and settings</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <User className="w-5 h-5 mr-2" />
                Profile Settings
              </CardTitle>
              <CardDescription className="text-gray-300">
                Manage your personal information and account details
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-gray-400">
                Profile management interface coming soon
              </div>
            </CardContent>
          </Card>

          <ChangePassword />

          <TimezoneSettings 
            timezone={timezone}
            onTimezoneChange={handleTimezoneChange}
            isSaving={isSaving}
          />

          {/* Usage Limits Manager */}
          <UsageLimitsManager />

          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Bell className="w-5 h-5 mr-2" />
                Notifications
              </CardTitle>
              <CardDescription className="text-gray-300">
                Configure how you receive notifications
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-gray-400">
                Notification preferences coming soon
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Shield className="w-5 h-5 mr-2" />
                Privacy & Security
              </CardTitle>
              <CardDescription className="text-gray-300">
                Manage your privacy settings and security preferences
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-gray-400">
                Security settings coming soon
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Palette className="w-5 h-5 mr-2" />
                Appearance
              </CardTitle>
              <CardDescription className="text-gray-300">
                Customize the look and feel of your dashboard
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-gray-400">
                Theme and appearance options coming soon
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Code className="w-5 h-5 mr-2" />
                Development Stage
              </CardTitle>
              <CardDescription className="text-gray-300">
                Show element labels for development and debugging. Hold Alt for temporary view.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DevElementToggle />
            </CardContent>
          </Card>
        </div>

        {/* Current Time Display */}
        <Card className="mt-6 bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Clock className="w-5 h-5 mr-2" />
              Current Time
            </CardTitle>
            <CardDescription className="text-gray-300">
              Your selected timezone and current local time
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-white text-lg font-mono">
              {new Date().toLocaleString('en-US', {
                timeZone: timezone,
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                timeZoneName: 'short'
              })}
            </div>
            <div className="text-gray-400 text-sm mt-2">
              Timezone: {timezone}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Settings;
