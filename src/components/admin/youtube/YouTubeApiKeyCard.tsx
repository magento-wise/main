
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { KeyRound } from 'lucide-react';
import { useYouTubeApiKey } from '@/hooks/admin/useYouTubeApiKey';

const YouTubeApiKeyCard = () => {
  const { apiKey, setApiKey, isApiKeyValid, saveApiKey } = useYouTubeApiKey();

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <KeyRound className="w-5 h-5 mr-2" />
          YouTube API Key
        </CardTitle>
        <CardDescription className="text-gray-300">
          Manage your YouTube API key for content monitoring
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-2">
          <Label htmlFor="api-key" className="text-white">API Key</Label>
          <Input
            id="api-key"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-..."
            type="password"
          />
        </div>
        <Button onClick={saveApiKey} disabled={!apiKey} className="w-full bg-purple-600 hover:bg-purple-700 text-white">
          {isApiKeyValid ? 'Update API Key' : 'Save API Key'}
        </Button>
      </CardContent>
    </Card>
  );
};

export default YouTubeApiKeyCard;
