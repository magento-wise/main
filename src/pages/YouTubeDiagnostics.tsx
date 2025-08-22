import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Clock, 
  RefreshCw, 
  Youtube,
  Activity,
  Zap,
  Shield,
  BarChart3,
  Settings,
  Pause,
  Play,
  Ban,
  RotateCcw,
  Database
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { DeepYouTubeAPIDiagnostic } from '@/components/deep-diagnostics/DeepYouTubeAPIDiagnostic';
import { resetFailedYouTubeKeys } from '@/utils/resetFailedYouTubeKeys';
import { fixYouTubeApiTestFailures } from '@/utils/fixYouTubeApiTestFailures';
import { UnifiedYouTubeKeyDetector } from '@/services/UnifiedYouTubeKeyDetector';
import { AutomatedKeyRotationService } from '@/services/AutomatedKeyRotationService';
import { extractTranscript } from '@/api/transcript-extract';

interface APIKeyDiagnostic {
  id: string;
  api_key: string;
  key_name?: string;
  status: 'active' | 'failed' | 'quota_exceeded' | 'invalid' | 'testing';
  rotation_status?: 'in_use' | 'cooldown' | 'excluded';
  last_error?: string;
  quota_remaining?: number;
  test_result: string;
  response_time_ms?: number;
  last_tested_at?: string;
  daily_usage?: number;
  monthly_usage?: number;
  error_details?: any;
  // Enhanced quota-awareness fields
  quota_exceeded?: boolean;
  last_checked_at?: string;
  quota_status?: 'Active' | 'Quota Exceeded' | 'Invalid';
}

interface DiagnosticSummary {
  totalKeys: number;
  activeKeys: number;
  failedKeys: number;
  quotaExceededKeys: number;
  averageResponseTime: number;
  overallHealth: 'excellent' | 'good' | 'warning' | 'critical';
}

export default function YouTubeDiagnostics() {
  const [diagnostics, setDiagnostics] = useState<APIKeyDiagnostic[]>([]);
  const [summary, setSummary] = useState<DiagnosticSummary | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTestingKey, setCurrentTestingKey] = useState<string>('');
  const [rotationFilter, setRotationFilter] = useState<'all' | 'in_use' | 'cooldown' | 'excluded'>('all');
  
  // Transcript extraction state
  const [transcriptUrl, setTranscriptUrl] = useState('');
  const [transcript, setTranscript] = useState<string>('');
  const [isExtractingTranscript, setIsExtractingTranscript] = useState(false);
  const [transcriptError, setTranscriptError] = useState<string>('');
  const [copied, setCopied] = useState(false);

  // Transcript extraction functions
  const extractVideoId = (url: string): string | null => {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
      /youtube\.com\/watch\?.*v=([^&\n?#]+)/,
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    return null;
  };

  const handleExtractTranscript = async () => {
    if (!transcriptUrl.trim()) {
      setTranscriptError('Please enter a YouTube URL');
      return;
    }

    const videoId = extractVideoId(transcriptUrl);
    if (!videoId) {
      setTranscriptError('Invalid YouTube URL. Please enter a valid YouTube video URL.');
      return;
    }

    setIsExtractingTranscript(true);
    setTranscriptError('');
    setTranscript('');

    try {
      const data = await extractTranscript({
        video_id: videoId,
        user_id: '', // Will be handled by the service
      });

      if (data.success && data.transcript) {
        setTranscript(data.transcript);
        toast.success('Transcript extracted successfully!');
      } else {
        setTranscriptError(data.error || 'Failed to extract transcript');
      }
    } catch (err) {
      console.error('❌ Error extracting transcript:', err);
      setTranscriptError('Failed to connect to transcript service. Please try again.');
    } finally {
      setIsExtractingTranscript(false);
    }
  };

  const copyToClipboard = async () => {
    if (transcript) {
      try {
        await navigator.clipboard.writeText(transcript);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        toast.success('Transcript copied to clipboard!');
      } catch (err) {
        console.error('Failed to copy transcript:', err);
        toast.error('Failed to copy transcript');
      }
    }
  };

  const clearTranscriptForm = () => {
    setTranscriptUrl('');
    setTranscript('');
    setTranscriptError('');
    setCopied(false);
  };

  useEffect(() => {
    loadStoredDiagnostics();
    
    // Subscribe to real-time updates for YouTube API keys
    const channel = supabase
      .channel('youtube-api-keys-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'platform_api_keys',
          filter: 'provider=eq.youtube'
        },
        (payload) => {
          console.log('YouTube API key updated:', payload);
          // Reload diagnostics when data changes
          loadStoredDiagnostics();
        }
      )
      .subscribe();
    
    // Set up auto-refresh every 60 seconds
    const autoRefreshInterval = setInterval(() => {
      loadStoredDiagnostics();
    }, 60000);

    // Set up auto-retest of failed keys every 30 minutes to detect false negatives
    const retestFailedInterval = setInterval(() => {
      retestFailedKeys();
    }, 30 * 60 * 1000); // 30 minutes

    return () => {
      clearInterval(autoRefreshInterval);
      clearInterval(retestFailedInterval);
      supabase.removeChannel(channel);
    };
  }, []);

  const loadStoredDiagnostics = async () => {
    try {
      const { data: apiKeys, error } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('provider', 'youtube')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const diagnosticData: APIKeyDiagnostic[] = apiKeys.map(key => {
        // Enhanced quota status determination
        let quotaStatus: 'Active' | 'Quota Exceeded' | 'Invalid' = 'Active';
        let status: APIKeyDiagnostic['status'] = 'active';
        
        if (key.quota_exceeded) {
          quotaStatus = 'Quota Exceeded';
          status = 'quota_exceeded';
        } else if (key.status === 'failed' || key.status === 'disabled') {
          quotaStatus = 'Invalid';
          status = 'failed';
        } else if (key.status === 'active') {
          quotaStatus = 'Active';
          status = 'active';
        }

        return {
          id: key.id,
          api_key: key.api_key,
          key_name: `YouTube Key ${key.id.slice(0, 8)}`,
          status,
          rotation_status: (key.rotation_status as 'in_use' | 'cooldown' | 'excluded') || 'in_use',
          last_error: key.last_error || (key.last_error_at ? 'Previous error recorded' : undefined),
          test_result: key.status === 'active' ? 'Previously validated' : (key.last_error || 'Unknown error'),
          daily_usage: key.daily_quota_used || 0,
          monthly_usage: 0, // Monthly usage not available in schema
          last_tested_at: key.last_checked_at || key.updated_at,
          // Enhanced fields
          quota_exceeded: key.quota_exceeded,
          last_checked_at: key.last_checked_at,
          quota_status: quotaStatus
        };
      });

      setDiagnostics(sortDiagnosticsByStatus(diagnosticData));
      calculateSummary(diagnosticData);
    } catch (error) {
      console.error('Error loading API keys:', error);
      toast.error('Failed to load API keys from database');
    }
  };

  const sortDiagnosticsByStatus = (diagnosticData: APIKeyDiagnostic[]) => {
    return [...diagnosticData].sort((a, b) => {
      // Priority order: active -> failed -> quota_exceeded -> invalid -> testing
      const statusPriority: Record<APIKeyDiagnostic['status'], number> = {
        'active': 1,
        'failed': 2,
        'quota_exceeded': 3,
        'invalid': 4,
        'testing': 5
      };
      
      const priorityA = statusPriority[a.status] || 999;
      const priorityB = statusPriority[b.status] || 999;
      
      if (priorityA !== priorityB) {
        return priorityA - priorityB;
      }
      
      // Secondary sort by last tested date (most recent first)
      const dateA = a.last_tested_at ? new Date(a.last_tested_at).getTime() : 0;
      const dateB = b.last_tested_at ? new Date(b.last_tested_at).getTime() : 0;
      return dateB - dateA;
    });
  };

  const testSingleAPIKey = async (keyData: APIKeyDiagnostic): Promise<APIKeyDiagnostic> => {
    // Use the enhanced testing function
    return await testSingleAPIKeyWithQuota(keyData);
  };

  const testSingleAPIKeyWithQuota = async (keyData: APIKeyDiagnostic): Promise<APIKeyDiagnostic> => {
    // Use the recommended YouTube API endpoint for accurate key testing
    const testUrl = `https://www.googleapis.com/youtube/v3/videos?chart=mostPopular&maxResults=1&regionCode=US&key=${keyData.api_key}`;
    
    const startTime = Date.now();
    const timestamp = new Date().toISOString();
    
    try {
      const response = await fetch(testUrl);
      const responseTime = Date.now() - startTime;
      
      if (response.ok) {
        const data = await response.json();
        
        // Validate response structure
        const isValid = data.items && Array.isArray(data.items);
        
        // Update database with success
        await supabase
          .from('platform_api_keys')
          .update({
            status: 'active',
            last_error_at: null,
            last_error: null,
            error_count: 0,
            quota_exceeded: false,
            last_checked_at: timestamp,
            updated_at: timestamp
          })
          .eq('id', keyData.id);

        return {
          ...keyData,
          status: 'active',
          test_result: `Success - API key is valid and working (${data.items?.length || 0} items)`,
          response_time_ms: responseTime,
          last_error: undefined,
          last_tested_at: timestamp,
          quota_exceeded: false,
          last_checked_at: timestamp,
          quota_status: 'Active'
        };
      } else {
        const errorData = await response.json().catch(() => null);
        let status: APIKeyDiagnostic['status'] = 'failed';
        let quotaStatus: 'Active' | 'Quota Exceeded' | 'Invalid' = 'Invalid';
        let errorMessage = `HTTP ${response.status}`;
        let quotaExceeded = false;
        
        // Enhanced error classification following improved rules
        if (response.status === 403) {
          if (errorData?.error?.message?.includes('quota') || 
              errorData?.error?.errors?.[0]?.reason === 'quotaExceeded') {
            status = 'quota_exceeded';
            quotaStatus = 'Quota Exceeded';
            errorMessage = 'Daily quota exceeded';
            quotaExceeded = true;
          } else if (errorData?.error?.message?.includes('revoked') || 
                     errorData?.error?.message?.includes('invalid')) {
            status = 'invalid';
            quotaStatus = 'Invalid';
            errorMessage = 'API key invalid or revoked';
          } else {
            // For other 403 errors, don't mark as failed - might be temporary
            status = 'active';
            quotaStatus = 'Active';
            errorMessage = 'API access issue (key likely valid, temporary restriction)';
          }
        } else if (response.status === 400) {
          const errorMsg = errorData?.error?.message || '';
          // CRITICAL: Don't mark as failed for "No filter selected" errors - these indicate valid keys
          if (errorMsg.includes('No filter selected') || 
              errorMsg.includes('filter') || 
              errorMsg.includes('parameter')) {
            status = 'active'; // Key is valid, just a parameter/filter issue
            quotaStatus = 'Active';
            errorMessage = 'Parameter issue (key is valid)';
          } else {
            status = 'invalid';
            quotaStatus = 'Invalid';
            errorMessage = 'Invalid API key format';
          }
        } else {
          // For other HTTP errors, don't immediately mark as failed
          status = 'active';
          quotaStatus = 'Active';
          errorMessage = `HTTP ${response.status} (key likely valid, temporary issue)`;
        }
        
        // Update database with conservative failure handling
        await supabase
          .from('platform_api_keys')
          .update({
            // Only mark as failed for truly invalid keys, keep active for temporary issues
            status: status === 'invalid' ? 'failed' : 'active',
            last_error_at: status === 'invalid' ? timestamp : null,
            last_error: status === 'invalid' ? errorMessage : null,
            error_count: status === 'invalid' ? ((keyData as any).error_count || 0) + 1 : 0,
            quota_exceeded: quotaExceeded,
            last_checked_at: timestamp,
            updated_at: timestamp
          })
          .eq('id', keyData.id);

        return {
          ...keyData,
          status,
          test_result: `${errorMessage}`,
          response_time_ms: responseTime,
          last_error: errorMessage,
          error_details: errorData,
          last_tested_at: timestamp,
          quota_exceeded: quotaExceeded,
          last_checked_at: timestamp,
          quota_status: quotaStatus
        };
      }
    } catch (error) {
      const responseTime = Date.now() - startTime;
      const errorMessage = `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`;
      
      // Update database with network error
      await supabase
        .from('platform_api_keys')
        .update({
          status: 'failed',
          last_error_at: timestamp,
          last_error: errorMessage,
          error_count: ((keyData as any).error_count || 0) + 1,
          quota_exceeded: false,
          last_checked_at: timestamp,
          updated_at: timestamp
        })
        .eq('id', keyData.id);

      return {
        ...keyData,
        status: 'failed',
        test_result: `${errorMessage}`,
        response_time_ms: responseTime,
        last_error: errorMessage,
        error_details: error,
        last_tested_at: timestamp,
        quota_exceeded: false,
        last_checked_at: timestamp,
        quota_status: 'Invalid'
      };
    }
  };

  const runFullDiagnostic = async () => {
    if (diagnostics.length === 0) {
      toast.error('No API keys found to test');
      return;
    }

    setIsRunning(true);
    setProgress(0);
    
    const updatedDiagnostics: APIKeyDiagnostic[] = [];
    
    for (let i = 0; i < diagnostics.length; i++) {
      const keyData = diagnostics[i];
      setCurrentTestingKey(keyData.key_name || `Key ${i + 1}`);
      
      // Set testing status
      const testingKey = { ...keyData, status: 'testing' as const };
      setDiagnostics(prev => prev.map(d => d.id === keyData.id ? testingKey : d));
      
      const result = await testSingleAPIKey(keyData);
      updatedDiagnostics.push(result);
      
      setProgress(((i + 1) / diagnostics.length) * 100);
      
      // Small delay to prevent rate limiting
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    setDiagnostics(sortDiagnosticsByStatus(updatedDiagnostics));
    calculateSummary(updatedDiagnostics);
    setIsRunning(false);
    setCurrentTestingKey('');
    
    toast.success('Diagnostic completed successfully');
  };

  const retestFailedKeys = async () => {
    const failedKeys = diagnostics.filter(d => d.status === 'failed' || d.status === 'invalid');
    if (failedKeys.length === 0) return;

    console.log(`🔄 Auto-retesting ${failedKeys.length} failed/invalid keys to detect false negatives...`);
    
    for (const keyData of failedKeys) {
      try {
        const result = await testSingleAPIKey(keyData);
        if (result.status === 'active') {
          console.log(`✅ Key ${keyData.id} is now working - was a false negative!`);
          // Update the diagnostics state
          setDiagnostics(prev => prev.map(d => d.id === keyData.id ? result : d));
          
          // Show a toast notification for recovered keys
          toast.success(`YouTube API key recovered: ${keyData.key_name || keyData.id.slice(0, 8)}`);
        }
      } catch (error) {
        console.error(`Failed to retest key ${keyData.id}:`, error);
      }
      
      // Delay between retests to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    // Recalculate summary after retesting
    calculateSummary(diagnostics);
  };

  const calculateSummary = (diagnosticData: APIKeyDiagnostic[]) => {
    const totalKeys = diagnosticData.length;
    const activeKeys = diagnosticData.filter(d => d.status === 'active').length;
    const failedKeys = diagnosticData.filter(d => d.status === 'failed').length;
    const quotaExceededKeys = diagnosticData.filter(d => d.status === 'quota_exceeded').length;
    
    const responseTimes = diagnosticData
      .filter(d => d.response_time_ms)
      .map(d => d.response_time_ms!);
    const averageResponseTime = responseTimes.length > 0 
      ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
      : 0;

    let overallHealth: DiagnosticSummary['overallHealth'] = 'excellent';
    if (activeKeys === 0) overallHealth = 'critical';
    else if (activeKeys / totalKeys < 0.5) overallHealth = 'warning';
    else if (activeKeys / totalKeys < 0.8) overallHealth = 'good';

    setSummary({
      totalKeys,
      activeKeys,
      failedKeys,
      quotaExceededKeys,
      averageResponseTime,
      overallHealth
    });
  };

  const getStatusIcon = (status: APIKeyDiagnostic['status']) => {
    switch (status) {
      case 'active': return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'failed': return <XCircle className="h-5 w-5 text-red-500" />;
      case 'quota_exceeded': return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      case 'invalid': return <XCircle className="h-5 w-5 text-red-500" />;
      case 'testing': return <RefreshCw className="h-5 w-5 text-blue-500 animate-spin" />;
      default: return <Clock className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: APIKeyDiagnostic['status']) => {
    const variants: Record<APIKeyDiagnostic['status'], { variant: any; label: string }> = {
      active: { variant: 'default', label: 'Active' },
      failed: { variant: 'destructive', label: 'Failed' },
      quota_exceeded: { variant: 'secondary', label: 'Quota Exceeded' },
      invalid: { variant: 'destructive', label: 'Invalid' },
      testing: { variant: 'outline', label: 'Testing...' }
    };
    
    const config = variants[status];
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const getRotationStatusIcon = (rotationStatus: APIKeyDiagnostic['rotation_status']) => {
    switch (rotationStatus) {
      case 'in_use': return <Play className="h-4 w-4 text-green-500" />;
      case 'cooldown': return <Pause className="h-4 w-4 text-yellow-500" />;
      case 'excluded': return <Ban className="h-4 w-4 text-red-500" />;
      default: return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getRotationStatusBadge = (rotationStatus: APIKeyDiagnostic['rotation_status']) => {
    const variants: Record<NonNullable<APIKeyDiagnostic['rotation_status']>, { variant: any; label: string; tooltip: string }> = {
      in_use: { variant: 'default', label: 'In Use', tooltip: 'Key currently used in rotation pool' },
      cooldown: { variant: 'secondary', label: 'Cooling', tooltip: 'Key temporarily paused to avoid quota limits' },
      excluded: { variant: 'destructive', label: 'Excluded', tooltip: 'Key removed from rotation due to errors' }
    };
    
    const config = variants[rotationStatus || 'in_use'];
    return (
      <Badge variant={config.variant} title={config.tooltip}>
        {config.label}
      </Badge>
    );
  };

  const getHealthColor = (health: DiagnosticSummary['overallHealth']) => {
    switch (health) {
      case 'excellent': return 'text-green-600 bg-green-50';
      case 'good': return 'text-blue-600 bg-blue-50';
      case 'warning': return 'text-yellow-600 bg-yellow-50';
      case 'critical': return 'text-red-600 bg-red-50';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-gray-800">
      <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Youtube className="h-8 w-8 text-red-500" />
          <div>
            <h1 className="text-3xl font-bold">YouTube API Diagnostics</h1>
            <p className="text-muted-foreground">
              Monitor and troubleshoot YouTube Data API v3 key health
            </p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <Button 
            onClick={runFullDiagnostic} 
            disabled={isRunning || diagnostics.length === 0}
            size="lg"
            className="gap-2"
          >
            {isRunning ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Testing Keys...
              </>
            ) : (
              <>
                <Activity className="h-4 w-4" />
                Run Full Diagnostic
              </>
            )}
          </Button>

          <Button
            onClick={async () => {
              try {
                console.log('🔄 Resetting failed YouTube keys...');
                const result = await resetFailedYouTubeKeys();
                console.log('✅ Reset result:', result);
                
                if (result.success) {
                  toast.success(`Reset ${result.keysReset} failed keys to active status`);
                  // Reload diagnostics to show updated status
                  await loadStoredDiagnostics();
                } else {
                  toast.error(`Failed to reset keys: ${result.error}`);
                }
              } catch (error) {
                console.error('❌ Error resetting keys:', error);
                toast.error('Failed to reset YouTube keys');
              }
            }}
            disabled={isRunning}
            size="lg"
            variant="outline"
            className="gap-2"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Failed Keys
          </Button>

           <Button
             onClick={async () => {
               try {
                 console.log('🔧 Fixing YouTube API test failures...');
                 const result = await fixYouTubeApiTestFailures();
                 console.log('✅ Fix result:', result);
                 
                 if (result.success) {
                   toast.success(`Fixed API test failures: ${result.summary?.recovered} keys recovered, ${result.summary?.stillFailed} still failed`);
                   // Reload diagnostics to show updated status
                   await loadStoredDiagnostics();
                 } else {
                   toast.error(`Failed to fix API test failures: ${result.error}`);
                 }
               } catch (error) {
                 console.error('❌ Error fixing API test failures:', error);
                 toast.error('Failed to fix YouTube API test failures');
               }
             }}
             disabled={isRunning}
             size="lg"
             variant="secondary"
             className="gap-2"
           >
             <Shield className="h-4 w-4" />
             Fix Test Failures
            </Button>

            <Button
              onClick={async () => {
                console.log('🔄 Re-testing failed YouTube API keys...');
                try {
                  const response = await supabase.functions.invoke('youtube-api-key-retest');
                  if (response.error) {
                    throw response.error;
                  }
                  const result = response.data;
                  if (result.success) {
                    toast.success(`Re-testing complete! ${result.summary.recovered} keys recovered, ${result.summary.stillFailed} still failed`);
                    loadStoredDiagnostics(); // Reload to show updated data
                  } else {
                    toast.error(result.error || 'Failed to re-test keys');
                  }
                } catch (error) {
                  console.error('❌ Re-testing failed:', error);
                  toast.error('Failed to re-test failed keys');
                }
              }}
              disabled={isRunning}
              size="lg"
              variant="secondary"
              className="gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Re-test Failed Keys
            </Button>

           <Button
             onClick={async () => {
               if (diagnostics.length === 0) {
                 toast.error('No API keys found to refresh');
                 return;
               }
               
               try {
                 console.log('🔄 Running batch key health refresh...');
                 setIsRunning(true);
                 setProgress(0);
                 
                 // Run enhanced quota testing for all keys with 1.5s delay between requests
                 const refreshedKeys: APIKeyDiagnostic[] = [];
                 
                 for (let i = 0; i < diagnostics.length; i++) {
                   const keyData = diagnostics[i];
                   setCurrentTestingKey(keyData.key_name || `Key ${i + 1}`);
                   
                   // Set testing status for visual feedback
                   const testingKey = { ...keyData, status: 'testing' as const };
                   setDiagnostics(prev => prev.map(d => d.id === keyData.id ? testingKey : d));
                   
                   // Test with enhanced quota awareness
                   const result = await testSingleAPIKeyWithQuota(keyData);
                   refreshedKeys.push(result);
                   
                   setProgress(((i + 1) / diagnostics.length) * 100);
                   
                   // Delay to avoid quota burst (batch testing best practice)
                   if (i < diagnostics.length - 1) {
                     await new Promise(resolve => setTimeout(resolve, 1500));
                   }
                 }
                 
                 setDiagnostics(sortDiagnosticsByStatus(refreshedKeys));
                 calculateSummary(refreshedKeys);
                 setCurrentTestingKey('');
                 
                 toast.success(`Refreshed health status for ${refreshedKeys.length} YouTube API keys`);
               } catch (error: any) {
                 console.error('❌ Error refreshing key health:', error);
                 toast.error(`Failed to refresh key health: ${error.message}`);
               } finally {
                 setIsRunning(false);
               }
             }}
             disabled={isRunning || diagnostics.length === 0}
             size="lg"
             variant="outline"
             className="gap-2"
           >
             <RefreshCw className="h-4 w-4" />
             Refresh Key Health
           </Button>
        </div>
      </div>

      {/* Progress Bar */}
      {isRunning && (
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Testing API Keys...</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="w-full" />
              {currentTestingKey && (
                <p className="text-sm text-muted-foreground">
                  Currently testing: {currentTestingKey}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-blue-500" />
                <div>
                  <div className="text-2xl font-bold">{summary.totalKeys}</div>
                  <p className="text-sm text-muted-foreground">Total Keys</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <div>
                  <div className="text-2xl font-bold text-green-600">{summary.activeKeys}</div>
                  <p className="text-sm text-muted-foreground">Active Keys</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-yellow-500" />
                <div>
                  <div className="text-2xl font-bold">{summary.averageResponseTime}ms</div>
                  <p className="text-sm text-muted-foreground">Avg Response</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                <div>
                  <div className={`text-2xl font-bold ${getHealthColor(summary.overallHealth).split(' ')[0]}`}>
                    {summary.overallHealth.toUpperCase()}
                  </div>
                  <p className="text-sm text-muted-foreground">System Health</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* System Health Alert */}
      {summary && summary.overallHealth === 'critical' && (
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <strong>Critical:</strong> No active YouTube API keys available. 
            This will block content generation. Please add valid API keys immediately.
          </AlertDescription>
        </Alert>
      )}

      {/* API Keys Table */}
      <div className="space-y-4">
        {/* Table Source Information */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Database className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-800">Data Source</span>
            </div>
            <div className="text-sm text-blue-700">
              <p><strong>Table:</strong> <code className="bg-blue-100 px-1 rounded">platform_api_keys</code></p>
              <p><strong>Schema:</strong> <code className="bg-blue-100 px-1 rounded">public</code></p>
              <p><strong>Filter:</strong> <code className="bg-blue-100 px-1 rounded">provider = 'youtube'</code></p>
              <p><strong>Order:</strong> <code className="bg-blue-100 px-1 rounded">created_at DESC</code></p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Database className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-800">Data Source</span>
            </div>
            <div className="text-sm text-blue-700">
              <p><strong>Table:</strong> <code className="bg-blue-100 px-1 rounded">platform_api_keys</code></p>
              <p><strong>Schema:</strong> <code className="bg-blue-100 px-1 rounded">public</code></p>
              <p><strong>Filter:</strong> <code className="bg-blue-100 px-1 rounded">provider = 'youtube'</code></p>
              <p><strong>Order:</strong> <code className="bg-blue-100 px-1 rounded">created_at DESC</code></p>
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          <h2 className="text-xl font-semibold">API Key Details</h2>
        </div>
        
        {diagnostics.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-muted-foreground">
                No YouTube API keys found in the database.
              </p>
              <Button className="mt-4" variant="outline">
                Add API Key
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                   <thead>
                     <tr className="border-b bg-muted/50">
                       <th className="text-left p-3 text-sm font-medium">Status</th>
                       <th className="text-left p-3 text-sm font-medium">Quota Status</th>
                       <th className="text-left p-3 text-sm font-medium">Rotation</th>
                       <th className="text-left p-3 text-sm font-medium">API Key</th>
                       <th className="text-left p-3 text-sm font-medium">Test Result</th>
                       <th className="text-left p-3 text-sm font-medium">Response Time</th>
                       <th className="text-left p-3 text-sm font-medium">Daily Usage</th>
                       <th className="text-left p-3 text-sm font-medium">Last Tested</th>
                       <th className="text-left p-3 text-sm font-medium">Error</th>
                     </tr>
                   </thead>
                  <tbody>
                     {diagnostics.map((diagnostic, index) => (
                       <tr key={diagnostic.id} className="border-b hover:bg-muted/30 transition-colors">
                         <td className="p-3">
                           <div className="flex items-center gap-2">
                             {getStatusIcon(diagnostic.status)}
                             {getStatusBadge(diagnostic.status)}
                           </div>
                         </td>
                         <td className="p-3">
                           <div className="flex items-center gap-2">
                             {diagnostic.quota_status === 'Active' && <CheckCircle className="h-4 w-4 text-green-500" />}
                             {diagnostic.quota_status === 'Quota Exceeded' && <AlertTriangle className="h-4 w-4 text-yellow-500" />}
                             {diagnostic.quota_status === 'Invalid' && <XCircle className="h-4 w-4 text-red-500" />}
                             <Badge 
                               variant={
                                 diagnostic.quota_status === 'Active' ? 'default' : 
                                 diagnostic.quota_status === 'Quota Exceeded' ? 'secondary' : 
                                 'destructive'
                               }
                               className="text-xs"
                             >
                               {diagnostic.quota_status || 'Unknown'}
                             </Badge>
                           </div>
                         </td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              {getRotationStatusIcon(diagnostic.rotation_status)}
                              {getRotationStatusBadge(diagnostic.rotation_status)}
                            </div>
                          </td>
                          <td className="p-3">
                            <div>
                              <div className="font-medium text-sm">
                                {diagnostic.key_name || `Key ${index + 1}`}
                              </div>
                              <div className="text-xs text-muted-foreground font-mono">
                                {diagnostic.api_key.substring(0, 12)}...{diagnostic.api_key.slice(-4)}
                              </div>
                            </div>
                          </td>
                         <td className="p-3">
                           <div className="text-sm max-w-xs">
                             {diagnostic.test_result}
                           </div>
                         </td>
                         <td className="p-3">
                           <div className="text-sm">
                             {diagnostic.response_time_ms ? `${diagnostic.response_time_ms}ms` : '-'}
                           </div>
                         </td>
                         <td className="p-3">
                           <div className="text-sm">
                             {diagnostic.daily_usage || 0}
                           </div>
                         </td>
                         <td className="p-3">
                           <div className="text-xs text-muted-foreground">
                             {diagnostic.last_tested_at 
                               ? new Date(diagnostic.last_tested_at).toLocaleDateString() + ' ' + 
                                 new Date(diagnostic.last_tested_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
                               : 'Never'
                             }
                           </div>
                         </td>
                         <td className="p-3">
                           <div className="text-xs text-red-600 max-w-xs truncate" title={diagnostic.last_error}>
                             {diagnostic.last_error || '-'}
                           </div>
                         </td>
                       </tr>
                     ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Deep Diagnostic Tool */}
      <DeepYouTubeAPIDiagnostic />

      {/* YouTube Rotation Fix Test */}
      <Card className="border-blue-200 bg-blue-50">
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-100 rounded-lg">
              <span className="text-blue-600 font-bold text-sm">FIX</span>
            </div>
            <div>
              <CardTitle className="text-blue-800">YouTube API Rotation Fix Test</CardTitle>
              <CardDescription className="text-blue-600">
                Test the fix for false "No active YouTube keys available" alerts
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-white p-4 rounded-lg border border-blue-200">
            <h4 className="font-medium text-blue-800 mb-2">🔧 Quick Fix Test</h4>
            <p className="text-sm text-blue-700 mb-3">
              Run this test to check if the YouTube API rotation fix is working correctly.
            </p>
            
            <Button 
              onClick={async () => {
                try {
                  console.log('🧪 Testing YouTube Rotation Fix...');
                  
                  // Test UnifiedYouTubeKeyDetector
                  const detectionResult = await UnifiedYouTubeKeyDetector.getAllWorkingKeys();
                  
                  console.log('📊 UnifiedYouTubeKeyDetector Results:', {
                    totalKeys: detectionResult.totalKeys.length,
                    activeKeys: detectionResult.activeCount,
                    sources: {
                      youtube_api_keys: detectionResult.totalKeys.filter(k => k.source === 'youtube_api_keys').length,
                      customers: detectionResult.totalKeys.filter(k => k.source === 'customers').length
                    }
                  });
                  
                  // Test AutomatedKeyRotationService
                  const rotationStatus = await AutomatedKeyRotationService.getRotationStatus();
                  
                  console.log('🔄 AutomatedKeyRotationService Results:', {
                    activeKeys: rotationStatus.activeKeys,
                    sources: rotationStatus.sources,
                    detectionSummary: rotationStatus.detectionSummary,
                    hasEnhancedFields: !!(rotationStatus.sources && rotationStatus.detectionSummary)
                  });
                  
                  // Analysis
                  const totalKeysInSources = (rotationStatus.sources?.platform_api_keys || 0) + 
                                           (rotationStatus.sources?.customers || 0);
                  
                  let status = '';
                  if (totalKeysInSources === 0) {
                    status = '🔴 No keys found - legitimate critical alert expected';
                  } else if (rotationStatus.activeKeys === 0) {
                    status = '⚠️ Keys exist but not active - should generate WARNING not CRITICAL (this is the bug we fixed)';
                  } else {
                    status = '✅ Keys properly detected - no false alerts expected';
                  }
                  
                  console.log('🎯 Fix Status Analysis:', status);
                  
                  alert(`YouTube Rotation Fix Test Results:

📊 Detection Results:
- Total Keys Found: ${detectionResult.totalKeys.length}
- Active Keys (UnifiedDetector): ${detectionResult.activeCount}
- Active Keys (RotationService): ${rotationStatus.activeKeys}

📍 Key Sources:
- Platform API Keys: ${rotationStatus.sources?.platform_api_keys || 0}
- Customer Keys: ${rotationStatus.sources?.customers || 0}

🎯 Status: ${status}

${rotationStatus.sources && rotationStatus.detectionSummary ? 
  '✅ Enhanced fields present - fix is active!' : 
  '❌ Enhanced fields missing - fix may not be active'}

Check browser console for detailed logs.`);
                  
                } catch (error) {
                  console.error('❌ Fix test failed:', error);
                  alert(`Fix test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
                }
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              🧪 Run Fix Test
            </Button>
            
            <div className="mt-3 text-xs text-blue-600">
              <strong>Expected after fix:</strong> Enhanced fields present, consistent key counts, proper alert types
            </div>
          </div>
          
          <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200">
            <h5 className="font-medium text-yellow-800 text-sm mb-1">🚨 If still getting false alerts:</h5>
            <ul className="text-xs text-yellow-700 space-y-1">
              <li>• The old system might still be running (restart required)</li>
              <li>• Check browser console for errors after running this test</li>
              <li>• Verify enhanced fields are present in the test results</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Transcript Extraction Section - Blue Frame */}
      <Card className="border-blue-500 bg-blue-50/10">
        <CardHeader className="bg-blue-500/10 border-b border-blue-200">
          <CardTitle className="flex items-center gap-2 text-blue-700">
            <FileText className="h-5 w-5" />
            YouTube Transcript Extraction
          </CardTitle>
          <CardDescription className="text-blue-600">
            Extract real transcripts from YouTube videos using our advanced transcript service
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* URL Input */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-blue-700">YouTube Video URL</label>
            <div className="flex gap-2">
              <input
                type="url"
                placeholder="https://www.youtube.com/watch?v=..."
                value={transcriptUrl}
                onChange={(e) => setTranscriptUrl(e.target.value)}
                className="flex-1 px-3 py-2 border border-blue-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={isExtractingTranscript}
              />
              <Button 
                onClick={handleExtractTranscript} 
                disabled={isExtractingTranscript || !transcriptUrl.trim()}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isExtractingTranscript ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Extracting...
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4 mr-2" />
                    Extract
                  </>
                )}
              </Button>
              <Button 
                variant="outline" 
                onClick={clearTranscriptForm}
                disabled={isExtractingTranscript}
                className="border-blue-300 text-blue-700 hover:bg-blue-50"
              >
                Clear
              </Button>
            </div>

            {transcriptError && (
              <Alert variant="destructive" className="border-red-300 bg-red-50">
                <AlertDescription className="text-red-700">{transcriptError}</AlertDescription>
              </Alert>
            )}
          </div>

          {/* Transcript Display */}
          {transcript && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-medium text-blue-700">Extracted Transcript</h4>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={copyToClipboard}
                  className="border-blue-300 text-blue-700 hover:bg-blue-50"
                >
                  {copied ? (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 mr-2" />
                      Copy
                    </>
                  )}
                </Button>
              </div>
              <textarea
                value={transcript}
                readOnly
                className="w-full min-h-[300px] p-3 border border-blue-300 rounded-md bg-white font-mono text-sm resize-none focus:outline-none"
                placeholder="Transcript will appear here..."
              />
              <div className="text-sm text-blue-600">
                <p>Character count: {transcript.length}</p>
                <p>Word count: {transcript.split(/\s+/).length}</p>
              </div>
            </div>
          )}

          {/* Empty State */}
          {!transcript && !isExtractingTranscript && !transcriptError && (
            <div className="text-center py-8 text-blue-600">
              <FileText className="w-12 h-12 mx-auto mb-4 text-blue-400" />
              <p className="text-lg font-medium mb-2">Ready to Extract Transcripts</p>
              <p>Enter a YouTube URL above to get started with real transcript extraction.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Troubleshooting Guide */}
      <Card>
        <CardHeader>
          <CardTitle>Troubleshooting Guide</CardTitle>
          <CardDescription>
            Common solutions for YouTube API key issues
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div>
              <h4 className="font-medium text-red-600">🔴 Invalid API Key</h4>
              <p className="text-sm text-muted-foreground">
                • Verify the API key is correct and copied fully<br/>
                • Ensure YouTube Data API v3 is enabled in Google Cloud Console<br/>
                • Check that the API key has proper restrictions (if any)
              </p>
            </div>
            
            <Separator />
            
            <div>
              <h4 className="font-medium text-yellow-600">🟡 Quota Exceeded</h4>
              <p className="text-sm text-muted-foreground">
                • Wait until quota resets (usually daily at midnight Pacific Time)<br/>
                • Add additional API keys to distribute load<br/>
                • Consider increasing quota limits in Google Cloud Console
              </p>
            </div>
            
            <Separator />
            
            <div>
              <h4 className="font-medium text-green-600">🟢 Best Practices</h4>
              <p className="text-sm text-muted-foreground">
                • Rotate multiple API keys to avoid quota issues<br/>
                • Monitor usage patterns and adjust accordingly<br/>
                • Keep backup keys ready for high-traffic periods
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
    </div>
  );
}