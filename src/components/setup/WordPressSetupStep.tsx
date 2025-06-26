
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';
import { SetupData } from '@/hooks/useSetupForm';

interface WordPressSetupStepProps {
  setupData: SetupData;
  onInputChange: (field: string, value: string) => void;
}

const WordPressSetupStep = ({ setupData, onInputChange }: WordPressSetupStepProps) => {
  return (
    <div className="space-y-6">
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

      {/* WordPress Connection Settings */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium text-white">WordPress Connection</h3>
        
        <div>
          <Label htmlFor="wordpressUrl" className="text-white">WordPress Site URL *</Label>
          <Input
            id="wordpressUrl"
            value={setupData.wordpressUrl}
            onChange={(e) => onInputChange('wordpressUrl', e.target.value)}
            className="bg-white/10 border-white/20 text-white placeholder-gray-400"
            placeholder="https://yourblog.com"
          />
          <p className="text-xs text-gray-400 mt-1">Where your blog content will be published</p>
        </div>
        
        <div>
          <Label htmlFor="wordpressUsername" className="text-white">WordPress Admin Username *</Label>
          <Input
            id="wordpressUsername"
            value={setupData.wordpressUsername}
            onChange={(e) => onInputChange('wordpressUsername', e.target.value)}
            className="bg-white/10 border-white/20 text-white placeholder-gray-400"
            placeholder="WordPress admin username"
          />
        </div>
        
        <div>
          <Label htmlFor="wordpressPassword" className="text-white">WordPress Admin Password *</Label>
          <Input
            id="wordpressPassword"
            type="password"
            value={setupData.wordpressPassword}
            onChange={(e) => onInputChange('wordpressPassword', e.target.value)}
            className="bg-white/10 border-white/20 text-white placeholder-gray-400"
            placeholder="WordPress admin password"
          />
        </div>
      </div>
    </div>
  );
};

export default WordPressSetupStep;
