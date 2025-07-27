import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { Microscope, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { validateYouTubeApiKeySafely, getChannelInfoSafely } from '@/utils/safeYouTubeEndpoints';

interface TestResult {
  name: string;
  status: 'PASS' | 'FAIL' | 'ERROR' | 'INFO';
  statusCode: number | string;
  response: any;
  details: string;
}

interface KeyResults {
  keyId: string;
  apiKey: string;
  tests: TestResult[];
}

interface ErrorAnalysis {
  rootCause: string;
  solution: string;
  severity: string;
  summary: string;
  affectedEndpoints: number;
  errorPattern: string;
}

interface OverallAnalysis {
  mostCommonIssue: string;
  recommendedAction: string;
  issueBreakdown: Record<string, number>;
  totalTests: number;
  failedTests: number;
}

export const DeepYouTubeAPIDiagnostic = () => {
  const [diagnosticResults, setDiagnosticResults] = useState<KeyResults[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  // Enhanced API key testing with detailed error analysis
  const performDeepTest = async (apiKey: string, keyId: string): Promise<KeyResults> => {
    const results: KeyResults = {
      keyId,
      apiKey: apiKey.substring(0, 10) + '...',
      tests: []
    };

    try {
      console.log(`🔬 Starting deep diagnostic for key: ${keyId}`);

      // Test 1: Safe Channel Request (using safe endpoint)
      console.log('Test 1: Safe channel request...');
      try {
        const channelResult = await getChannelInfoSafely('UCBJycsmduvYEL83R_U4JriQ', apiKey);
        
        results.tests.push({
          name: 'Safe Channel Request',
          status: channelResult.success ? 'PASS' : 'FAIL',
          statusCode: channelResult.success ? 200 : 400,
          response: channelResult,
          details: channelResult.success 
            ? `Channel data retrieved safely (costs only ${channelResult.quotaUsed} unit)` 
            : channelResult.error || 'Channel request failed'
        });
      } catch (error: any) {
        results.tests.push({
          name: 'Safe Channel Request',
          status: 'ERROR',
          statusCode: 'Network',
          response: null,
          details: `Network error: ${error.message}`
        });
      }

      // Test 2: Safe Quota Usage Check (using safe endpoint)
      console.log('Test 2: Checking quota usage with safe endpoint...');
      try {
        const safeResult = await validateYouTubeApiKeySafely(apiKey);
        
        results.tests.push({
          name: 'Safe Quota Usage Test',
          status: safeResult.isValid ? 'PASS' : 'FAIL',
          statusCode: safeResult.isValid ? 200 : 400,
          response: safeResult,
          details: safeResult.isValid 
            ? `Safe validation passed (costs only ${safeResult.quotaUsed} unit)` 
            : safeResult.error || 'Safe validation failed'
        });
      } catch (error: any) {
        results.tests.push({
          name: 'Safe Quota Usage Test',
          status: 'ERROR',
          statusCode: 'Network',
          response: null,
          details: `Network error: ${error.message}`
        });
      }

      // Test 3: Multiple endpoint test to check API enablement
      console.log('Test 3: Testing multiple endpoints...');
      const endpoints = [
        { name: 'Videos', endpoint: 'videos?part=snippet&id=dQw4w9WgXcQ' },
        { name: 'Playlists', endpoint: 'playlists?part=snippet&channelId=UCBJycsmduvYEL83R_U4JriQ&maxResults=1' },
        { name: 'Channel Stats', endpoint: 'channels?part=statistics&id=UCBJycsmduvYEL83R_U4JriQ' }
      ];

      for (const endpoint of endpoints) {
        try {
          const response = await fetch(
            `https://www.googleapis.com/youtube/v3/${endpoint.endpoint}&key=${apiKey}`
          );
          const data = await response.json();
          
          results.tests.push({
            name: `${endpoint.name} Endpoint`,
            status: response.ok ? 'PASS' : 'FAIL',
            statusCode: response.status,
            response: data,
            details: response.ok ? `${endpoint.name} endpoint working` : data.error?.message || `${endpoint.name} failed`
          });
        } catch (error: any) {
          results.tests.push({
            name: `${endpoint.name} Endpoint`,
            status: 'ERROR',
            statusCode: 'Network',
            response: null,
            details: `Network error: ${error.message}`
          });
        }

        // Small delay between tests
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      // Test 4: API Key Format Validation
      console.log('Test 4: API key format validation...');
      const keyFormatValid = /^AIza[0-9A-Za-z_-]{35}$/.test(apiKey);
      results.tests.push({
        name: 'API Key Format',
        status: keyFormatValid ? 'PASS' : 'FAIL',
        statusCode: keyFormatValid ? 200 : 400,
        response: null,
        details: keyFormatValid ? 'API key format is valid' : 'API key format is invalid (should start with AIza and be 39 chars)'
      });

      // Test 5: Error Pattern Analysis
      const failedTests = results.tests.filter(t => t.status === 'FAIL');
      if (failedTests.length > 0) {
        console.log('Test 5: Error pattern analysis...');
        
        const errorPatterns = analyzeErrorPatterns(failedTests);
        results.tests.push({
          name: 'Error Analysis',
          status: 'INFO',
          statusCode: 'Analysis',
          response: errorPatterns,
          details: errorPatterns.summary
        });
      }

    } catch (error) {
      console.error(`Deep diagnostic failed for key ${keyId}:`, error);
    }

    return results;
  };

  // Analyze error patterns to determine root cause
  const analyzeErrorPatterns = (failedTests: TestResult[]): ErrorAnalysis => {
    const errorCodes = failedTests.map(t => t.statusCode);
    const errorMessages = failedTests.map(t => t.details).join(' ').toLowerCase();

    let rootCause = 'Unknown';
    let solution = 'Check Google Cloud Console';
    let severity = 'Medium';

    if (errorCodes.every(code => code === 403)) {
      if (errorMessages.includes('quota') || errorMessages.includes('exceeded')) {
        rootCause = 'Daily quota exceeded';
        solution = 'Wait for quota reset (midnight PT) or increase quota limit in Google Cloud Console';
        severity = 'High';
      } else if (errorMessages.includes('disabled') || errorMessages.includes('not enabled')) {
        rootCause = 'YouTube Data API v3 not enabled';
        solution = 'Enable YouTube Data API v3 in Google Cloud Console > APIs & Services > Library';
        severity = 'Critical';
      } else if (errorMessages.includes('billing')) {
        rootCause = 'Billing not enabled on Google Cloud Project';
        solution = 'Enable billing on your Google Cloud Project';
        severity = 'Critical';
      } else if (errorMessages.includes('referrer') || errorMessages.includes('referer')) {
        rootCause = 'API key has referrer restrictions';
        solution = 'Remove referrer restrictions or add your domain to allowed referrers';
        severity = 'High';
      } else {
        rootCause = 'API key lacks permissions or project issues';
        solution = 'Check API key permissions and project configuration';
        severity = 'High';
      }
    } else if (errorCodes.includes(400)) {
      rootCause = 'Invalid API key format or malformed request';
      solution = 'Verify API key is correct and properly formatted';
      severity = 'Critical';
    } else if (errorCodes.includes(429)) {
      rootCause = 'Rate limiting (too many requests)';
      solution = 'Implement request throttling and retry logic';
      severity = 'Medium';
    }

    return {
      rootCause,
      solution,
      severity,
      summary: `Root Cause: ${rootCause}. Solution: ${solution}`,
      affectedEndpoints: failedTests.length,
      errorPattern: errorCodes.join(', ')
    };
  };

  // Run comprehensive diagnostic
  const runDeepDiagnostic = async () => {
    setIsRunning(true);
    setDiagnosticResults([]);

    try {
      console.log('🔬 Starting deep YouTube API diagnostic...');

      // Get all YouTube API keys
      const { data: keys, error } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('provider', 'youtube')
        .eq('status', 'active');

      if (error || !keys || keys.length === 0) {
        alert('No YouTube API keys found in database');
        return;
      }

      console.log(`Found ${keys.length} YouTube API keys to test`);
      
      const results: KeyResults[] = [];
      
      // Test each key comprehensively
      for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        console.log(`Testing key ${i + 1}/${keys.length}: ${key.id}`);
        
        const keyResults = await performDeepTest(key.api_key, key.id);
        results.push(keyResults);
        
        // Update progress
        setDiagnosticResults([...results]);
        
        // Delay between keys to avoid rate limiting
        if (i < keys.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }

      // Final analysis
      console.log('🔍 Performing final analysis...');
      const overallAnalysis = performOverallAnalysis(results);
      
      alert(`Deep Diagnostic Complete!
      
Keys Tested: ${results.length}
Working Keys: ${results.filter(r => r.tests.some(t => t.status === 'PASS')).length}
Failed Keys: ${results.filter(r => r.tests.every(t => t.status !== 'PASS')).length}

Most Common Issue: ${overallAnalysis.mostCommonIssue}
Recommended Action: ${overallAnalysis.recommendedAction}`);

    } catch (error: any) {
      console.error('Deep diagnostic failed:', error);
      alert(`Diagnostic Error: ${error.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  // Perform overall analysis of all keys
  const performOverallAnalysis = (results: KeyResults[]): OverallAnalysis => {
    const allTests = results.flatMap(r => r.tests);
    const failedTests = allTests.filter(t => t.status === 'FAIL');
    const errorAnalyses = results
      .map(r => r.tests.find(t => t.name === 'Error Analysis'))
      .filter(Boolean)
      .map(t => t!.response as ErrorAnalysis);

    const issueFrequency: Record<string, number> = {};
    errorAnalyses.forEach(analysis => {
      if (analysis && analysis.rootCause) {
        issueFrequency[analysis.rootCause] = (issueFrequency[analysis.rootCause] || 0) + 1;
      }
    });

    const mostCommonIssue = Object.keys(issueFrequency).reduce((a, b) => 
      issueFrequency[a] > issueFrequency[b] ? a : b, 'Unknown');

    const recommendedAction = errorAnalyses.find(a => a.rootCause === mostCommonIssue)?.solution || 'Check Google Cloud Console';

    return {
      mostCommonIssue,
      recommendedAction,
      issueBreakdown: issueFrequency,
      totalTests: allTests.length,
      failedTests: failedTests.length
    };
  };

  const getStatusIcon = (status: TestResult['status']) => {
    switch (status) {
      case 'PASS': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'FAIL': return <XCircle className="h-4 w-4 text-red-500" />;
      case 'ERROR': return <XCircle className="h-4 w-4 text-red-500" />;
      case 'INFO': return <AlertTriangle className="h-4 w-4 text-blue-500" />;
    }
  };

  const getStatusColor = (status: TestResult['status']) => {
    switch (status) {
      case 'PASS': return 'border-green-500 bg-green-50';
      case 'FAIL': return 'border-red-500 bg-red-50';
      case 'ERROR': return 'border-red-500 bg-red-50';
      case 'INFO': return 'border-blue-500 bg-blue-50';
    }
  };

  const getStatusBadgeColor = (status: TestResult['status']) => {
    switch (status) {
      case 'PASS': return 'bg-green-100 text-green-800';
      case 'FAIL': return 'bg-red-100 text-red-800';
      case 'ERROR': return 'bg-red-100 text-red-800';
      case 'INFO': return 'bg-blue-100 text-blue-800';
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Microscope className="h-6 w-6 text-blue-600" />
          <CardTitle className="text-2xl text-blue-600">
            Deep YouTube API Diagnostic
          </CardTitle>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        <Alert className="bg-yellow-50 border-yellow-200">
          <AlertTriangle className="h-4 w-4 text-yellow-600" />
          <AlertDescription className="text-yellow-800">
            <div className="space-y-2">
              <strong>What this diagnostic tests:</strong>
              <ul className="text-sm space-y-1 ml-4">
                <li>• Multiple API endpoints (channels, videos, search, playlists)</li>
                <li>• API key format validation</li>
                <li>• Quota usage patterns</li>
                <li>• Error pattern analysis</li>
                <li>• Root cause identification</li>
              </ul>
            </div>
          </AlertDescription>
        </Alert>
        
        <Button
          onClick={runDeepDiagnostic}
          disabled={isRunning}
          size="lg"
          className="w-full"
        >
          {isRunning ? '🔄 Running Deep Diagnostic...' : '🔬 Run Comprehensive Test'}
        </Button>
        
        {diagnosticResults.length > 0 && (
          <div className="space-y-6">
            {diagnosticResults.map((result, index) => (
              <Card key={index} className="border-2">
                <CardHeader>
                  <CardTitle className="text-lg">
                    Key: {result.keyId} ({result.apiKey})
                  </CardTitle>
                </CardHeader>
                
                <CardContent>
                  <div className="grid gap-3">
                    {result.tests.map((test, testIndex) => (
                      <div 
                        key={testIndex}
                        className={`p-3 rounded border-l-4 ${getStatusColor(test.status)}`}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            {getStatusIcon(test.status)}
                            <span className="font-medium">{test.name}</span>
                          </div>
                          <Badge className={`${getStatusBadgeColor(test.status)} text-xs font-bold`}>
                            {test.status} ({test.statusCode})
                          </Badge>
                        </div>
                        
                        <p className="text-sm mb-2">{test.details}</p>
                        
                        {test.response && test.name === 'Error Analysis' && (
                          <div className="text-xs bg-white p-2 rounded border space-y-1">
                            <div><strong>Root Cause:</strong> {test.response.rootCause}</div>
                            <div><strong>Solution:</strong> {test.response.solution}</div>
                            <div><strong>Severity:</strong> {test.response.severity}</div>
                          </div>
                        )}
                        
                        {test.response && test.response.error && (
                          <details className="text-xs">
                            <summary className="cursor-pointer text-gray-600 hover:text-gray-800">
                              View Error Details
                            </summary>
                            <pre className="mt-2 p-2 bg-gray-100 rounded overflow-auto text-xs">
                              {JSON.stringify(test.response.error, null, 2)}
                            </pre>
                          </details>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        
        <Alert className="bg-red-50 border-red-200">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <div className="space-y-2">
              <strong>🚨 Common 403 Error Causes:</strong>
              <ul className="text-sm space-y-1 ml-4">
                <li>• <strong>YouTube Data API v3 not enabled</strong> in Google Cloud Console</li>
                <li>• <strong>Billing not enabled</strong> on the Google Cloud Project</li>
                <li>• <strong>Daily quota exhausted</strong> (resets at midnight Pacific Time)</li>
                <li>• <strong>API key from wrong project</strong> or project deleted</li>
                <li>• <strong>API key regenerated</strong> but old key still stored in database</li>
              </ul>
            </div>
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
};