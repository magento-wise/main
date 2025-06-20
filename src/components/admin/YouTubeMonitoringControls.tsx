
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Play, Clock, Youtube, AlertCircle } from 'lucide-react';

const YouTubeMonitoringControls = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [lastResult, setLastResult] = useState<any>(null);

  const runMonitoring = async () => {
    if (isRunning) return;
    
    setIsRunning(true);
    try {
      console.log('🎬 Starting manual YouTube monitoring...');
      
      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: { manual: true }
      });

      if (error) {
        throw error;
      }

      setLastResult(data);
      
      toast({
        title: "Monitoring Complete",
        description: `Successfully created ${data.articlesCreated || 0} new articles`,
      });

    } catch (error: any) {
      console.error('Monitoring failed:', error);
      toast({
        title: "Monitoring Failed",
        description: error.message || "Failed to run YouTube monitoring",
        variant: "destructive"
      });
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Youtube className="w-5 h-5 mr-2 text-red-500" />
          YouTube Monitoring System
        </CardTitle>
        <CardDescription className="text-gray-300">
          Monitor YouTube channels and automatically generate articles with banners
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-300 mb-2">
              This system checks all active YouTube channels for new videos and automatically:
            </p>
            <ul className="text-xs text-gray-400 space-y-1">
              <li>• Extracts video transcripts</li>
              <li>• Generates SEO-optimized articles</li>
              <li>• Creates branded banners using AI</li>
              <li>• Adds articles to review queue</li>
            </ul>
          </div>
        </div>

        <div className="flex gap-3">
          <Button
            onClick={runMonitoring}
            disabled={isRunning}
            className="flex-1 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800"
          >
            <Play className="w-4 h-4 mr-2" />
            {isRunning ? 'Running Monitoring...' : 'Run Manual Check'}
          </Button>
        </div>

        {lastResult && (
          <div className="mt-4 p-4 bg-white/5 rounded-lg border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-white font-medium">Last Run Results</h4>
              <Badge className="bg-green-500/20 text-green-400">
                {lastResult.success ? 'Success' : 'Failed'}
              </Badge>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Articles Created:</span>
                <span className="text-white">{lastResult.articlesCreated || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Channels Processed:</span>
                <span className="text-white">{lastResult.results?.length || 0}</span>
              </div>
              {lastResult.message && (
                <p className="text-xs text-gray-400 mt-2">{lastResult.message}</p>
              )}
            </div>
          </div>
        )}

        <div className="text-xs text-gray-400 mt-4 p-3 bg-blue-500/10 rounded-lg border border-blue-500/20">
          <div className="flex items-start">
            <Clock className="w-4 h-4 mr-2 text-blue-400 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-blue-400 mb-1">Automatic Monitoring</p>
              <p>The system runs automatically every 6 hours to check for new content. Use this manual trigger for immediate testing or when adding new channels.</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default YouTubeMonitoringControls;
