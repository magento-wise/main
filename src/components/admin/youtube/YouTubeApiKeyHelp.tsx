
import { ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const YouTubeApiKeyHelp = () => {
  const openGoogleConsole = () => {
    window.open('https://console.cloud.google.com/apis/dashboard', '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-3">
      <div className="text-sm text-gray-400">
        <p>Need an API key? Get one from the Google Cloud Console and make sure to enable the YouTube Data API v3 for your project.</p>
      </div>
      <Button
        onClick={openGoogleConsole}
        variant="outline"
        size="sm"
        className="border-blue-500/20 text-blue-400 hover:bg-blue-500/10"
      >
        <ExternalLink className="w-4 h-4 mr-2" />
        Open Google Cloud Console
      </Button>
    </div>
  );
};
