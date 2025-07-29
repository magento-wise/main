import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, AlertTriangle, CheckCircle, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export const ManualStuckArticleFix = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const triggerAutoFix = async () => {
    setIsRunning(true);
    setError(null);
    setResult(null);

    try {
      console.log('🚨 Triggering emergency fix for stuck articles...');
      
      const response = await fetch('/functions/v1/emergency-fix-stuck-articles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({
          trigger: 'emergency',
          timestamp: new Date().toISOString()
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setResult(data);
      console.log('✅ Emergency fix completed:', data);
    } catch (err) {
      console.error('❌ Emergency fix failed:', err);
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setIsRunning(false);
    }
  };

  const triggerBackupFix = async () => {
    setIsRunning(true);
    setError(null);
    setResult(null);

    try {
      console.log('🔄 Triggering backup refresh for stuck articles...');
      
      const response = await fetch('/functions/v1/refresh-stuck-articles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({
          trigger: 'manual_backup',
          timestamp: new Date().toISOString()
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setResult(data);
      console.log('✅ Backup fix completed:', data);
    } catch (err) {
      console.error('❌ Backup fix failed:', err);
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-red-500" />
          Emergency Stuck Article Fix
        </CardTitle>
        <CardDescription>
          EMERGENCY: Fix all articles stuck for over 24 hours. This will aggressively restart all processes and move articles to appropriate stages.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button 
            onClick={triggerAutoFix} 
            disabled={isRunning}
            className="flex items-center gap-2"
          >
            {isRunning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Emergency Fix All Stuck Articles
          </Button>
          
          <Button 
            onClick={triggerBackupFix} 
            disabled={isRunning}
            variant="outline"
            className="flex items-center gap-2"
          >
            {isRunning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
            Backup Fix Method
          </Button>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {result && (
          <div className="space-y-3">
            <Alert>
              <CheckCircle className="h-4 w-4 text-green-500" />
              <AlertDescription>
                <strong>Auto-fix completed successfully!</strong>
              </AlertDescription>
            </Alert>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <strong>Total Fixed:</strong> {result.totalFixed || 0}
              </div>
              <div>
                <strong>Message:</strong> {result.message}
              </div>
            </div>

            {result.summary && (
              <div className="space-y-2">
                <h4 className="font-medium">Fix Summary:</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>Queue Restarts: {result.summary.queueRestarts || 0}</div>
                  <div>Banner Restarts: {result.summary.bannerRestarts || 0}</div>
                  <div>Moved to Publishing: {result.summary.movedToPublishing || 0}</div>
                  <div>Banner Triggers: {result.summary.bannerTriggers || 0}</div>
                  <div>Publishing Retries: {result.summary.publishingRetries || 0}</div>
                </div>
              </div>
            )}

            {result.fixes && result.fixes.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-medium">Fixed Articles:</h4>
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {result.fixes.map((fix: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded text-sm">
                      <span className="truncate flex-1">{fix.title}</span>
                      <Badge variant="outline" className="ml-2">
                        {fix.action}
                      </Badge>
                    </div>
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