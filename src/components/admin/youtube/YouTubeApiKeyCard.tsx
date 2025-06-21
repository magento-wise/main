
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { KeyRound } from 'lucide-react';
import { useYouTubeApiKey } from '@/hooks/admin/useYouTubeApiKey';
import YouTubeApiKeyStatus from './YouTubeApiKeyStatus';

const YouTubeApiKeyCard = () => {
  const { apiKey, setApiKey, isApiKeyValid, saveApiKey } = useYouTubeApiKey();

  return (
    <div className="space-y-6">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <KeyRound className="w-5 h-5 mr-2" />
            Add YouTube API Key
          </CardTitle>
          <CardDescription className="text-gray-300">
            Add a new YouTube API key for content monitoring
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="api-key" className="text-white">API Key</Label>
            <Input
              id="api-key"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIza..."
              type="password"
            />
          </div>
          <Button onClick={saveApiKey} disabled={!apiKey} className="w-full bg-purple-600 hover:bg-purple-700 text-white">
            Add API Key
          </Button>
        </CardContent>
      </Card>

      <YouTubeApiKeyStatus />
    </div>
  );
};

export default YouTubeApiKeyCard;
