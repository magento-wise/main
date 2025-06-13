
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Settings2, Image, Calendar, User, Tag } from 'lucide-react';

interface AdvancedPublishingOptionsProps {
  settings: {
    defaultAuthor: string;
    defaultStatus: string;
    featuredImageEnabled: boolean;
    seoFieldsEnabled: boolean;
    customFields: string;
    publishingFrequency: string;
    timeZone: string;
    bulkScheduleEnabled: boolean;
  };
  onSettingChange: (field: string, value: any) => void;
}

const AdvancedPublishingOptions: React.FC<AdvancedPublishingOptionsProps> = ({
  settings,
  onSettingChange
}) => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Settings2 className="w-5 h-5 mr-2" />
          Advanced Publishing Options
        </CardTitle>
        <CardDescription className="text-gray-300">
          Configure detailed publishing preferences and content customization
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Content Customization */}
        <div className="space-y-4">
          <h4 className="text-white font-medium flex items-center">
            <Tag className="w-4 h-4 mr-2" />
            Content Customization
          </h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="defaultAuthor" className="text-white">Default Author</Label>
              <Select
                value={settings.defaultAuthor}
                onValueChange={(value) => onSettingChange('defaultAuthor', value)}
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue placeholder="Select author" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700">
                  <SelectItem value="admin">Administrator</SelectItem>
                  <SelectItem value="editor">Editor</SelectItem>
                  <SelectItem value="author">Author</SelectItem>
                  <SelectItem value="contributor">Contributor</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="defaultStatus" className="text-white">Default Post Status</Label>
              <Select
                value={settings.defaultStatus}
                onValueChange={(value) => onSettingChange('defaultStatus', value)}
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700">
                  <SelectItem value="publish">Published</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="pending">Pending Review</SelectItem>
                  <SelectItem value="private">Private</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Image className="w-4 h-4 text-gray-400" />
                <Label className="text-white">Auto-generate Featured Images</Label>
              </div>
              <Switch
                checked={settings.featuredImageEnabled}
                onCheckedChange={(checked) => onSettingChange('featuredImageEnabled', checked)}
              />
            </div>
            <p className="text-xs text-gray-400 ml-6">
              Automatically create and assign featured images to published articles
            </p>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Tag className="w-4 h-4 text-gray-400" />
                <Label className="text-white">Enable SEO Meta Fields</Label>
              </div>
              <Switch
                checked={settings.seoFieldsEnabled}
                onCheckedChange={(checked) => onSettingChange('seoFieldsEnabled', checked)}
              />
            </div>
            <p className="text-xs text-gray-400 ml-6">
              Automatically populate meta descriptions, keywords, and other SEO fields
            </p>
          </div>

          <div>
            <Label htmlFor="customFields" className="text-white">Custom Fields Mapping</Label>
            <Textarea
              id="customFields"
              value={settings.customFields}
              onChange={(e) => onSettingChange('customFields', e.target.value)}
              placeholder="field1:value1&#10;field2:value2&#10;field3:value3"
              className="bg-white/10 border-white/20 text-white placeholder-gray-400 min-h-[80px]"
            />
            <p className="text-xs text-gray-400 mt-1">
              Define custom field mappings (one per line, format: field_name:default_value)
            </p>
          </div>
        </div>

        {/* Scheduling Enhancements */}
        <div className="space-y-4 pt-4 border-t border-white/10">
          <h4 className="text-white font-medium flex items-center">
            <Calendar className="w-4 h-4 mr-2" />
            Scheduling & Automation
          </h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="publishingFrequency" className="text-white">Publishing Frequency Limit</Label>
              <Select
                value={settings.publishingFrequency}
                onValueChange={(value) => onSettingChange('publishingFrequency', value)}
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue placeholder="Select frequency" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700">
                  <SelectItem value="unlimited">Unlimited</SelectItem>
                  <SelectItem value="1_per_hour">1 per hour</SelectItem>
                  <SelectItem value="3_per_hour">3 per hour</SelectItem>
                  <SelectItem value="1_per_day">1 per day</SelectItem>
                  <SelectItem value="3_per_day">3 per day</SelectItem>
                  <SelectItem value="1_per_week">1 per week</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="timeZone" className="text-white">Time Zone</Label>
              <Select
                value={settings.timeZone}
                onValueChange={(value) => onSettingChange('timeZone', value)}
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue placeholder="Select timezone" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700">
                  <SelectItem value="UTC">UTC</SelectItem>
                  <SelectItem value="America/New_York">Eastern Time (US)</SelectItem>
                  <SelectItem value="America/Chicago">Central Time (US)</SelectItem>
                  <SelectItem value="America/Denver">Mountain Time (US)</SelectItem>
                  <SelectItem value="America/Los_Angeles">Pacific Time (US)</SelectItem>
                  <SelectItem value="Europe/London">London</SelectItem>
                  <SelectItem value="Europe/Paris">Paris</SelectItem>
                  <SelectItem value="Asia/Tokyo">Tokyo</SelectItem>
                  <SelectItem value="Asia/Shanghai">Shanghai</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-white">Enable Bulk Scheduling</Label>
              <p className="text-xs text-gray-400 mt-1">
                Allow scheduling multiple articles at once with smart distribution
              </p>
            </div>
            <Switch
              checked={settings.bulkScheduleEnabled}
              onCheckedChange={(checked) => onSettingChange('bulkScheduleEnabled', checked)}
            />
          </div>
        </div>

        {/* Queue Management */}
        <div className="space-y-4 pt-4 border-t border-white/10">
          <h4 className="text-white font-medium flex items-center">
            <User className="w-4 h-4 mr-2" />
            Queue Management
          </h4>
          
          <div className="bg-white/5 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-white">Articles in Queue</span>
              <span className="text-sm font-bold text-blue-400">0</span>
            </div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-white">Scheduled for Today</span>
              <span className="text-sm font-bold text-green-400">0</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-white">Failed Publications</span>
              <span className="text-sm font-bold text-red-400">0</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AdvancedPublishingOptions;
