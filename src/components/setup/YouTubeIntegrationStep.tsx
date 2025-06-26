
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Info } from 'lucide-react';
import { SetupData } from '@/hooks/useSetupForm';

interface YouTubeIntegrationStepProps {
  setupData: SetupData;
  onInputChange: (field: string, value: string) => void;
}

const YouTubeIntegrationStep = ({ setupData, onInputChange }: YouTubeIntegrationStepProps) => {
  return (
    <div className="space-y-6">
      <Alert className="bg-blue-500/10 border-blue-500/20">
        <Info className="h-4 w-4 text-blue-400" />
        <AlertDescription className="text-blue-300">
          <div className="font-semibold">🔑 YouTube API Integration</div>
          <div className="text-sm mt-1">
            This allows us to fetch real YouTube channel data like subscriber counts, video titles, and channel names 
            to create more accurate and engaging content for your blog.
          </div>
        </AlertDescription>
      </Alert>

      <div className="space-y-4">
        <h3 className="text-lg font-medium text-white">YouTube API Configuration</h3>
        
        <div>
          <Label htmlFor="youtubeApiKey" className="text-white">YouTube API Key (Optional)</Label>
          <Input
            id="youtubeApiKey"
            value={setupData.youtubeApiKey}
            onChange={(e) => onInputChange('youtubeApiKey', e.target.value)}
            className="bg-white/10 border-white/20 text-white placeholder-gray-400"
            placeholder="Enter your YouTube Data API v3 key"
          />
          <p className="text-xs text-gray-400 mt-1">
            You can add this later in settings if you don't have it ready now
          </p>
        </div>

        <div className="bg-white/5 p-4 rounded-lg">
          <h4 className="text-white font-medium mb-2">How to get your YouTube API Key:</h4>
          <ol className="text-sm text-gray-300 space-y-1">
            <li>1. Go to Google Cloud Console</li>
            <li>2. Create a new project or select existing one</li>
            <li>3. Enable YouTube Data API v3</li>
            <li>4. Create credentials (API Key)</li>
            <li>5. Copy the API key and paste it above</li>
          </ol>
        </div>
      </div>
    </div>
  );
};

export default YouTubeIntegrationStep;
