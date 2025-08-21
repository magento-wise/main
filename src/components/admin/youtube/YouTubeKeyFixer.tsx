import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Wrench, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface FixSummary {
  totalKeys: number;
  fixesApplied: number;
  newKeysActivated: number;
  activeKeys: number;
  fixes: Array<{
    id: string;
    reason: string;
    newStatus: string;
  }>;
  newKeys: string[];
}

export const YouTubeKeyFixer = () => {
  const [isFixing, setIsFixing] = useState(false);
  const [lastResult, setLastResult] = useState<FixSummary | null>(null);
  const [lastRun, setLastRun] = useState<Date | null>(null);

  const runFix = async () => {
    setIsFixing(true);
    
    try {
      console.log('🔧 Triggering YouTube API key fix...');
      
      const response = await fetch('/api/fix-youtube-api-keys', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.success) {
        setLastResult(result.summary);
        setLastRun(new Date());
        
        toast({
          title: "✅ YouTube API Keys Fixed",
          description: result.message,
        });
        
        console.log('📊 Fix results:', result.summary);
      } else {
        throw new Error(result.error || 'Unknown error');
      }
    } catch (error: any) {
      console.error('❌ YouTube API key fix failed:', error);
      
      toast({
        title: "❌ Fix Failed",
        description: error.message || 'Failed to fix YouTube API keys',
        variant: "destructive"
      });
    } finally {
      setIsFixing(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wrench className="h-5 w-5" />
          YouTube API Key Fixer
        </CardTitle>
        <CardDescription>
          Automatically fix YouTube API key issues, reactivate working keys, and manage quota exceeded status
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">
              This tool will test all YouTube API keys and fix common issues:
            </p>
            <ul className="text-sm text-muted-foreground mt-2 space-y-1">
              <li>• Reset error counts for working keys</li>
              <li>• Properly mark quota exceeded keys</li>
              <li>• Reactivate disabled keys that are working</li>
              <li>• Update rotation status for better key management</li>
            </ul>
          </div>
          
          <Button 
            onClick={runFix} 
            disabled={isFixing}
            className="flex items-center gap-2"
          >
            {isFixing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            {isFixing ? 'Fixing...' : 'Run Fix'}
          </Button>
        </div>

        {lastResult && (
          <div className="border rounded-lg p-4 bg-muted/50">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="font-medium">Last Fix Results</span>
              {lastRun && (
                <span className="text-xs text-muted-foreground">
                  {lastRun instanceof Date && !isNaN(lastRun.getTime())
                    ? lastRun.toLocaleString()
                    : 'Unknown'
                  }
                </span>
              )}
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div className="text-center">
                <div className="text-2xl font-bold">{lastResult.totalKeys}</div>
                <div className="text-xs text-muted-foreground">Total Keys</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{lastResult.activeKeys}</div>
                <div className="text-xs text-muted-foreground">Active Keys</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{lastResult.fixesApplied}</div>
                <div className="text-xs text-muted-foreground">Fixes Applied</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{lastResult.newKeysActivated}</div>
                <div className="text-xs text-muted-foreground">New Keys Activated</div>
              </div>
            </div>

            {lastResult.fixes.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium">Applied Fixes:</h4>
                <div className="space-y-1">
                  {lastResult.fixes.map((fix, index) => (
                    <div key={index} className="flex items-center gap-2 text-xs">
                      <Badge variant="outline" className="text-xs">
                        {fix.id}
                      </Badge>
                      <span className="text-muted-foreground">{fix.reason}</span>
                      <Badge variant={fix.newStatus === 'active' ? 'default' : 'secondary'}>
                        {fix.newStatus}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {lastResult.newKeys.length > 0 && (
              <div className="space-y-2 mt-3">
                <h4 className="text-sm font-medium">New Keys Activated:</h4>
                <div className="flex flex-wrap gap-1">
                  {lastResult.newKeys.map((keyId, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {keyId}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}; 