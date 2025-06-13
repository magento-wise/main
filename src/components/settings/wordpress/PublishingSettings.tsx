
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';

interface PublishingSettingsProps {
  wordpress_default_category: string;
  publishing_mode: string;
  automation_status: string;
  onInputChange: (field: string, value: string) => void;
}

export const PublishingSettings: React.FC<PublishingSettingsProps> = ({
  wordpress_default_category,
  publishing_mode,
  automation_status,
  onInputChange
}) => {
  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="wordpress_default_category" className="text-white">Default Category</Label>
        <Input
          id="wordpress_default_category"
          type="text"
          placeholder="blog"
          value={wordpress_default_category}
          onChange={(e) => onInputChange('wordpress_default_category', e.target.value)}
          className="bg-white/5 border-white/10 text-white placeholder:text-gray-400"
        />
        <p className="text-xs text-gray-400 mt-1">
          Category name for published articles (will be created if it doesn't exist)
        </p>
      </div>

      <div className="space-y-3">
        <div>
          <Label htmlFor="publishing_mode" className="text-white">Publishing Mode</Label>
          <Select 
            value={publishing_mode} 
            onValueChange={(value) => onInputChange('publishing_mode', value)}
          >
            <SelectTrigger className="bg-white/5 border-white/10 text-white">
              <SelectValue placeholder="Select publishing mode" />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-white/10">
              <SelectItem value="automatic" className="text-white focus:bg-white/10">
                Automatic - Publish articles immediately
              </SelectItem>
              <SelectItem value="manual" className="text-white focus:bg-white/10">
                Manual - Review before publishing
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
          <div>
            <Label htmlFor="automation_status" className="text-white">Enable Automation</Label>
            <p className="text-xs text-gray-400">
              Automatically process and publish content from YouTube channels
            </p>
          </div>
          <Switch
            id="automation_status"
            checked={automation_status === 'active'}
            onCheckedChange={(checked) => 
              onInputChange('automation_status', checked ? 'active' : 'inactive')
            }
          />
        </div>
      </div>
    </div>
  );
};
