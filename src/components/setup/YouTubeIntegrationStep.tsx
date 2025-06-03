
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Youtube } from 'lucide-react';
import { SetupData } from '@/hooks/useSetupForm';

interface YouTubeIntegrationStepProps {
  setupData: SetupData;
  onInputChange: (field: string, value: string) => void;
}

const YouTubeIntegrationStep = ({ setupData, onInputChange }: YouTubeIntegrationStepProps) => {
  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="youtubeApiKey" className="text-white">YouTube Data API Key *</Label>
        <Input
          id="youtubeApiKey"
          type="password"
          value={setupData.youtubeApiKey}
          onChange={(e) => onInputChange('youtubeApiKey', e.target.value)}
          className="bg-white/10 border-white/20 text-white placeholder-gray-400"
          placeholder="Enter your YouTube Data API key"
        />
        <p className="text-xs text-gray-400 mt-1">
          Required to fetch channel names, subscriber counts, and video data
        </p>
      </div>

      <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
        <h4 className="text-blue-400 font-medium mb-2 flex items-center">
          <Youtube className="w-4 h-4 mr-2" />
          How to get your YouTube API Key
        </h4>
        <ol className="text-gray-300 text-sm space-y-1 list-decimal list-inside">
          <li>Go to the Google Cloud Console</li>
          <li>Create a new project or select an existing one</li>
          <li>Enable the YouTube Data API v3</li>
          <li>Create credentials (API Key)</li>
          <li>Copy and paste the API key above</li>
        </ol>
        <a 
          href="https://console.cloud.google.com/apis/dashboard" 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-blue-400 hover:text-blue-300 text-sm underline mt-2 inline-block"
        >
          Open Google Cloud Console →
        </a>
      </div>

      <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4 mt-6">
        <h4 className="text-green-400 font-medium mb-2">🎉 You're almost done!</h4>
        <p className="text-gray-300 text-sm">
          After completing setup, you'll have access to your dashboard where you can add YouTube channels, 
          monitor your content pipeline, and customize your preferences.
        </p>
      </div>
    </div>
  );
};

export default YouTubeIntegrationStep;
