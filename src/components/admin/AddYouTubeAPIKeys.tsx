import React, { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, Plus, Youtube, CheckCircle, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export const AddYouTubeAPIKeys: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [apiKeys, setApiKeys] = useState([
    'AIzaSyAveV_rGNa6u1bNQzfuRmVHb8WWZg5rU2c',
    'AIzaSyAOz5FbeRkqoiHYGyF5FOPy41yXLDoKTyc',
    'AIzaSyB8JqXqXqXqXqXqXqXqXqXqXqXqXqXqXqX'
  ]);
  const [loading, setLoading] = useState(false);

  const addAPIKeys = async () => {
    if (!user) {
      toast({
        title: "Error",
        description: "You must be logged in to add API keys",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      let addedCount = 0;
      let skippedCount = 0;

      for (const apiKey of apiKeys) {
        if (!apiKey.trim() || !apiKey.startsWith('AIzaSy')) {
          continue;
        }

        try {
          // Check if key already exists
          const { data: existingKey } = await supabase
            .from('external_api_keys')
            .select('id')
            .eq('provider', 'youtube')
            .eq('api_key', apiKey.trim())
            .single();

          if (existingKey) {
            skippedCount++;
            continue;
          }

          // Add the key
          const { error } = await supabase
            .from('external_api_keys')
            .insert({
              provider: 'youtube',
              api_key: apiKey.trim(),
              status: 'active',
              daily_limit: 10000,
              daily_usage: 0,
              error_count: 0,
              metadata: {
                source_module: 'admin_add',
                notes: 'YouTube API key added via admin panel'
              }
            });

          if (error) {
            console.error(`Error adding key ${apiKey.substring(0, 8)}...:`, error);
            continue;
          }

          addedCount++;
        } catch (error) {
          console.error(`Error processing key ${apiKey.substring(0, 8)}...:`, error);
        }
      }

      toast({
        title: "API Keys Added",
        description: `Successfully added ${addedCount} YouTube API keys. ${skippedCount} keys were already present.`
      });

      // Clear the form
      setApiKeys(['', '', '']);
    } catch (error) {
      console.error('Error adding API keys:', error);
      toast({
        title: "Error",
        description: "Failed to add YouTube API keys",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const updateApiKey = (index: number, value: string) => {
    const newKeys = [...apiKeys];
    newKeys[index] = value;
    setApiKeys(newKeys);
  };

  const addNewKeyField = () => {
    setApiKeys([...apiKeys, '']);
  };

  const removeKeyField = (index: number) => {
    if (apiKeys.length > 1) {
      const newKeys = apiKeys.filter((_, i) => i !== index);
      setApiKeys(newKeys);
    }
  };

  const validKeys = apiKeys.filter(key => key.trim() && key.startsWith('AIzaSy')).length;

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-br from-red-900/20 to-red-800/20 border-red-500/30">
        <CardHeader>
          <CardTitle className="text-red-400 flex items-center">
            <Youtube className="w-5 h-5 mr-2" />
            Add YouTube API Keys
          </CardTitle>
          <CardDescription className="text-red-300">
            Add YouTube API keys to resolve the "No YouTube API Keys Found" error
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {apiKeys.map((key, index) => (
              <div key={index} className="flex items-center space-x-2">
                <div className="flex-1">
                  <Label htmlFor={`api-key-${index}`} className="text-white">
                    YouTube API Key {index + 1}
                  </Label>
                  <Input
                    id={`api-key-${index}`}
                    type="password"
                    placeholder="AIzaSy..."
                    value={key}
                    onChange={(e) => updateApiKey(index, e.target.value)}
                    className="mt-1 bg-gray-800 border-gray-600 text-white"
                  />
                </div>
                {apiKeys.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => removeKeyField(index)}
                    className="mt-6 border-red-600 text-red-400 hover:bg-red-900/20"
                  >
                    Remove
                  </Button>
                )}
              </div>
            ))}
            
            <Button
              type="button"
              variant="outline"
              onClick={addNewKeyField}
              className="border-gray-600 text-gray-300 hover:bg-gray-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Another Key
            </Button>

            <Button 
              onClick={addAPIKeys} 
              disabled={loading || validKeys === 0}
              className="bg-red-600 hover:bg-red-700"
            >
              {loading ? 'Adding...' : `Add ${validKeys} YouTube API Key(s)`}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Alert className="bg-blue-900/20 border-blue-500/30">
        <Shield className="h-4 w-4 text-blue-400" />
        <AlertDescription className="text-blue-300">
          YouTube API keys are required for channel analysis, video processing, and content generation. 
          Make sure to use valid API keys with sufficient quota. You can get YouTube API keys from the 
          <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer" className="text-blue-400 underline ml-1">
            Google Cloud Console
          </a>.
        </AlertDescription>
      </Alert>

      {validKeys > 0 && (
        <Alert className="bg-green-900/20 border-green-500/30">
          <CheckCircle className="h-4 w-4 text-green-400" />
          <AlertDescription className="text-green-300">
            {validKeys} valid YouTube API key(s) ready to add. Keys must start with "AIzaSy" to be valid.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}; 