
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';
import { SetupData } from '@/hooks/useSetupForm';

interface WordPressSetupStepProps {
  setupData: SetupData;
  onInputChange: (field: string, value: string) => void;
}

const WordPressSetupStep = ({ setupData, onInputChange }: WordPressSetupStepProps) => {
  return (
    <div className="space-y-4">
      {/* One-time setup warning */}
      <Alert className="bg-yellow-500/10 border-yellow-500/20">
        <AlertTriangle className="h-4 w-4 text-yellow-400" />
        <AlertDescription className="text-yellow-300">
          <div className="font-semibold">🔒 One-Time WordPress Setup</div>
          <div className="text-sm mt-1">
            <strong>Important:</strong> Once you connect your WordPress site, this connection cannot be changed or modified. 
            Choose carefully as this is a permanent decision for your account.
          </div>
        </AlertDescription>
      </Alert>

      <div>
        <Label htmlFor="wpSiteUrl" className="text-white">WordPress Site URL *</Label>
        <Input
          id="wpSiteUrl"
          value={setupData.wpSiteUrl}
          onChange={(e) => onInputChange('wpSiteUrl', e.target.value)}
          className="bg-white/10 border-white/20 text-white placeholder-gray-400"
          placeholder="https://yourblog.com"
        />
        <p className="text-xs text-gray-400 mt-1">Where your blog content will be published</p>
      </div>
      <div>
        <Label htmlFor="wpUsername" className="text-white">WordPress Admin Username *</Label>
        <Input
          id="wpUsername"
          value={setupData.wpUsername}
          onChange={(e) => onInputChange('wpUsername', e.target.value)}
          className="bg-white/10 border-white/20 text-white placeholder-gray-400"
          placeholder="WordPress admin username"
        />
      </div>
      <div>
        <Label htmlFor="wpPassword" className="text-white">WordPress Admin Password *</Label>
        <Input
          id="wpPassword"
          type="password"
          value={setupData.wpPassword}
          onChange={(e) => onInputChange('wpPassword', e.target.value)}
          className="bg-white/10 border-white/20 text-white placeholder-gray-400"
          placeholder="WordPress admin password"
        />
      </div>
      <div>
        <Label htmlFor="blogCategory" className="text-white">Preferred Blog Category</Label>
        <Select onValueChange={(value) => onInputChange('blogCategory', value)}>
          <SelectTrigger className="bg-white/10 border-white/20 text-white">
            <SelectValue placeholder="Select category (optional)" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="general">General</SelectItem>
            <SelectItem value="news">News</SelectItem>
            <SelectItem value="insights">Insights</SelectItem>
            <SelectItem value="tutorials">Tutorials</SelectItem>
            <SelectItem value="analysis">Analysis</SelectItem>
          </SelectContent>
        </Select>
      </div>
      
      <div>
        <Label className="text-white">Publishing Mode</Label>
        <div className="flex space-x-6 mt-2">
          <div className="flex items-center space-x-2">
            <input
              type="radio"
              id="automatic"
              name="publishingMode"
              value="automatic"
              checked={setupData.publishingMode === 'automatic'}
              onChange={(e) => onInputChange('publishingMode', e.target.value)}
              className="text-blue-500"
            />
            <Label htmlFor="automatic" className="text-white">Automatic Publishing</Label>
          </div>
          <div className="flex items-center space-x-2">
            <input
              type="radio"
              id="manual"
              name="publishingMode"
              value="manual"
              checked={setupData.publishingMode === 'manual'}
              onChange={(e) => onInputChange('publishingMode', e.target.value)}
              className="text-blue-500"
            />
            <Label htmlFor="manual" className="text-white">Manual Review</Label>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WordPressSetupStep;
