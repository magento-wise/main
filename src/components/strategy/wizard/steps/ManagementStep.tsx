
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Settings, Clock, Bell, Users } from 'lucide-react';

interface ManagementStepProps {
  formData: any;
  updateFormData: (updates: any) => void;
}

const ManagementStep: React.FC<ManagementStepProps> = ({ formData, updateFormData }) => {
  const handleSettingChange = (key: string, value: any) => {
    updateFormData({
      management: {
        ...formData.management,
        [key]: value
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-white mb-2">Content Management</h2>
        <p className="text-gray-300">Configure your content publishing, workflow, and notification settings</p>
      </div>

      <Tabs defaultValue="publishing" className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6 bg-black/20 border border-white/10">
          <TabsTrigger value="publishing" className="data-[state=active]:bg-white/10 text-white">
            Publishing
          </TabsTrigger>
          <TabsTrigger value="workflow" className="data-[state=active]:bg-white/10 text-white">
            Workflow
          </TabsTrigger>
          <TabsTrigger value="notifications" className="data-[state=active]:bg-white/10 text-white">
            Notifications
          </TabsTrigger>
        </TabsList>

        <TabsContent value="publishing" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Publishing Settings */}
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <Clock className="w-5 h-5 mr-2" />
                  Publishing Schedule
                </CardTitle>
                <CardDescription className="text-gray-300">
                  Set up your content publishing frequency and timing
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-white">Publishing Frequency</Label>
                  <Select 
                    value={formData.management?.publishingFrequency || 'weekly'}
                    onValueChange={(value) => handleSettingChange('publishingFrequency', value)}
                  >
                    <SelectTrigger className="bg-white/10 border-white/20 text-white">
                      <SelectValue placeholder="Select frequency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="biweekly">Bi-weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-white">Publishing Mode</Label>
                  <Select 
                    value={formData.management?.publishingMode || 'manual'}
                    onValueChange={(value) => handleSettingChange('publishingMode', value)}
                  >
                    <SelectTrigger className="bg-white/10 border-white/20 text-white">
                      <SelectValue placeholder="Select mode" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="manual">Manual Review</SelectItem>
                      <SelectItem value="automatic">Automatic</SelectItem>
                      <SelectItem value="scheduled">Scheduled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between">
                  <Label className="text-white">Auto-publish approved content</Label>
                  <Switch
                    checked={formData.management?.autoPublish || false}
                    onCheckedChange={(checked) => handleSettingChange('autoPublish', checked)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Team Settings */}
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <Users className="w-5 h-5 mr-2" />
                  Team & Collaboration
                </CardTitle>
                <CardDescription className="text-gray-300">
                  Manage team access and collaboration settings
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-white">Default Author</Label>
                  <Select 
                    value={formData.management?.defaultAuthor || 'system'}
                    onValueChange={(value) => handleSettingChange('defaultAuthor', value)}
                  >
                    <SelectTrigger className="bg-white/10 border-white/20 text-white">
                      <SelectValue placeholder="Select default author" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="system">System Generated</SelectItem>
                      <SelectItem value="user">Current User</SelectItem>
                      <SelectItem value="custom">Custom Author</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between">
                  <Label className="text-white">Allow team collaboration</Label>
                  <Switch
                    checked={formData.management?.teamCollaboration || false}
                    onCheckedChange={(checked) => handleSettingChange('teamCollaboration', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label className="text-white">Share analytics with team</Label>
                  <Switch
                    checked={formData.management?.shareAnalytics || false}
                    onCheckedChange={(checked) => handleSettingChange('shareAnalytics', checked)}
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="workflow" className="space-y-6">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Settings className="w-5 h-5 mr-2" />
                Workflow Settings
              </CardTitle>
              <CardDescription className="text-gray-300">
                Configure your content approval and review process
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-white">Require content approval</Label>
                <Switch
                  checked={formData.management?.requireApproval || true}
                  onCheckedChange={(checked) => handleSettingChange('requireApproval', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label className="text-white">SEO optimization</Label>
                <Switch
                  checked={formData.management?.seoOptimization || true}
                  onCheckedChange={(checked) => handleSettingChange('seoOptimization', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label className="text-white">Generate featured images</Label>
                <Switch
                  checked={formData.management?.generateImages || false}
                  onCheckedChange={(checked) => handleSettingChange('generateImages', checked)}
                />
              </div>

              <div className="space-y-2">
                <Label className="text-white">Content Quality Check</Label>
                <Select 
                  value={formData.management?.qualityCheck || 'standard'}
                  onValueChange={(value) => handleSettingChange('qualityCheck', value)}
                >
                  <SelectTrigger className="bg-white/10 border-white/20 text-white">
                    <SelectValue placeholder="Select quality level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="basic">Basic</SelectItem>
                    <SelectItem value="standard">Standard</SelectItem>
                    <SelectItem value="comprehensive">Comprehensive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Bell className="w-5 h-5 mr-2" />
                Notifications
              </CardTitle>
              <CardDescription className="text-gray-300">
                Choose when and how you want to be notified
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-white">Email notifications</Label>
                <Switch
                  checked={formData.management?.emailNotifications || true}
                  onCheckedChange={(checked) => handleSettingChange('emailNotifications', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label className="text-white">Content ready notifications</Label>
                <Switch
                  checked={formData.management?.contentReadyNotifications || true}
                  onCheckedChange={(checked) => handleSettingChange('contentReadyNotifications', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label className="text-white">Publishing success notifications</Label>
                <Switch
                  checked={formData.management?.publishingNotifications || false}
                  onCheckedChange={(checked) => handleSettingChange('publishingNotifications', checked)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Card className="bg-gradient-to-r from-blue-900/20 to-purple-900/20 border-blue-500/20">
        <CardContent className="p-6">
          <div className="text-center">
            <h3 className="text-xl font-semibold text-white mb-2">✅ Management Settings Complete</h3>
            <p className="text-gray-300 mb-4">
              Your content management preferences have been configured. Visit Banner Settings to configure visual design preferences.
            </p>
            <Button 
              className="bg-blue-600 hover:bg-blue-700 text-white"
              onClick={() => console.log('Save management settings', formData.management)}
            >
              Save Management Settings
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ManagementStep;
