import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  RefreshCw, 
  Bug,
  Database,
  Settings,
  Activity
} from 'lucide-react';

interface TestResult {
  name: string;
  status: 'loading' | 'success' | 'warning' | 'error';
  message: string;
  data?: any;
  timestamp?: string;
}

export default function YouTubeRotationFixTest() {
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const addResult = (name: string, status: TestResult['status'], message: string, data?: any) => {
    const result: TestResult = {
      name,
      status,
      message,
      data,
      timestamp: new Date().toLocaleTimeString()
    };
    
    setTestResults(prev => {
      const filtered = prev.filter(r => r.name !== name);
      return [...filtered, result];
    });
  };

  const runComprehensiveTest = async () => {
    setIsRunning(true);
    setTestResults([]);
    
    try {
      // Test 1: Check if UnifiedYouTubeKeyDetector exists and works
      addResult('UnifiedYouTubeKeyDetector', 'loading', 'Testing key detection...');
      
      try {
        const { UnifiedYouTubeKeyDetector } = await import('../services/UnifiedYouTubeKeyDetector');
        const detectionResult = await UnifiedYouTubeKeyDetector.getAllWorkingKeys();
        
        addResult(
          'UnifiedYouTubeKeyDetector', 
          'success', 
          `Found ${detectionResult.totalKeys.length} total keys, ${detectionResult.activeCount} active keys`,
          {
            totalKeys: detectionResult.totalKeys.length,
            activeKeys: detectionResult.activeCount,
            failedKeys: detectionResult.failedCount,
            disabledKeys: detectionResult.disabledCount,
            sources: {
              platform_api_keys: detectionResult.totalKeys.filter(k => k.source === 'platform_api_keys').length,
              customers: detectionResult.totalKeys.filter(k => k.source === 'customers').length
            }
          }
        );
      } catch (error) {
        addResult(
          'UnifiedYouTubeKeyDetector', 
          'error', 
          `Failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          { error }
        );
      }

      // Test 2: Check AutomatedKeyRotationService
      addResult('AutomatedKeyRotationService', 'loading', 'Testing rotation service...');
      
      try {
        const { AutomatedKeyRotationService } = await import('../services/AutomatedKeyRotationService');
        const rotationStatus = await AutomatedKeyRotationService.getRotationStatus();
        
        const hasEnhancedFields = !!(rotationStatus.sources && rotationStatus.detectionSummary);
        
        addResult(
          'AutomatedKeyRotationService', 
          hasEnhancedFields ? 'success' : 'warning', 
          `Active keys: ${rotationStatus.activeKeys}, Enhanced fields: ${hasEnhancedFields ? 'Present' : 'Missing'}`,
          {
            activeKeys: rotationStatus.activeKeys,
            disabledKeys: rotationStatus.disabledKeys,
            sources: rotationStatus.sources,
            detectionSummary: rotationStatus.detectionSummary,
            diagnosticAlignment: rotationStatus.diagnosticAlignment,
            hasEnhancedFields
          }
        );
      } catch (error) {
        addResult(
          'AutomatedKeyRotationService', 
          'error', 
          `Failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          { error }
        );
      }

      // Test 3: Check DiagnosticAlignment
      addResult('DiagnosticAlignment', 'loading', 'Testing diagnostic alignment...');
      
      try {
        const { DiagnosticAlignment } = await import('../services/DiagnosticAlignment');
        const alignmentSummary = await DiagnosticAlignment.getAlignmentSummary();
        
        addResult(
          'DiagnosticAlignment', 
          alignmentSummary.isAligned ? 'success' : 'warning', 
          `Systems ${alignmentSummary.isAligned ? 'aligned' : 'not aligned'} (${alignmentSummary.consistencyPercentage.toFixed(1)}% consistent)`,
          alignmentSummary
        );
      } catch (error) {
        addResult(
          'DiagnosticAlignment', 
          'warning', 
          `Diagnostic alignment test failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          { error }
        );
      }

      // Test 4: Check System Consistency
      addResult('System Consistency', 'loading', 'Checking system consistency...');
      
      try {
        const { UnifiedYouTubeKeyDetector } = await import('../services/UnifiedYouTubeKeyDetector');
        const { AutomatedKeyRotationService } = await import('../services/AutomatedKeyRotationService');
        
        const detectionResult = await UnifiedYouTubeKeyDetector.getAllWorkingKeys();
        const rotationStatus = await AutomatedKeyRotationService.getRotationStatus();
        
        const activeKeysMatch = detectionResult.activeCount === rotationStatus.activeKeys;
        const totalKeysInSources = (rotationStatus.sources?.platform_api_keys || 0) + 
                                 (rotationStatus.sources?.customers || 0);
        
        addResult(
          'System Consistency', 
          activeKeysMatch ? 'success' : 'warning', 
          `Active keys match: ${activeKeysMatch}, Detector: ${detectionResult.activeCount}, Rotation: ${rotationStatus.activeKeys}`,
          {
            detectorActiveKeys: detectionResult.activeCount,
            rotationActiveKeys: rotationStatus.activeKeys,
            totalKeysInSources,
            activeKeysMatch
          }
        );
      } catch (error) {
        addResult(
          'System Consistency', 
          'error', 
          `Consistency check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          { error }
        );
      }

      // Test 5: Check if the fix is working (no false alerts expected)
      addResult('False Alert Check', 'loading', 'Checking for false alert conditions...');
      
      try {
        const { AutomatedKeyRotationService } = await import('../services/AutomatedKeyRotationService');
        const rotationStatus = await AutomatedKeyRotationService.getRotationStatus();
        
        const totalKeysInSources = (rotationStatus.sources?.platform_api_keys || 0) + 
                                 (rotationStatus.sources?.customers || 0);
        
        let alertStatus: 'success' | 'warning' | 'error' = 'success';
        let alertMessage = '';
        
        if (totalKeysInSources === 0) {
          alertStatus = 'warning';
          alertMessage = 'No keys found in any source - legitimate critical alert expected';
        } else if (rotationStatus.activeKeys === 0) {
          alertStatus = 'warning';
          alertMessage = `Keys exist (${totalKeysInSources}) but none active - should generate WARNING not CRITICAL`;
        } else {
          alertStatus = 'success';
          alertMessage = `Keys properly detected (${rotationStatus.activeKeys} active) - no false alerts expected`;
        }
        
        addResult(
          'False Alert Check', 
          alertStatus, 
          alertMessage,
          {
            totalKeysInSources,
            activeKeys: rotationStatus.activeKeys,
            expectedAlertType: totalKeysInSources === 0 ? 'CRITICAL' : 
                              rotationStatus.activeKeys === 0 ? 'WARNING' : 'NONE'
          }
        );
      } catch (error) {
        addResult(
          'False Alert Check', 
          'error', 
          `False alert check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          { error }
        );
      }

    } catch (error) {
      addResult(
        'Test Suite', 
        'error', 
        `Test suite failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { error }
      );
    } finally {
      setIsRunning(false);
    }
  };

  const getStatusIcon = (status: TestResult['status']) => {
    switch (status) {
      case 'loading': return <RefreshCw className="h-4 w-4 animate-spin text-blue-500" />;
      case 'success': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'warning': return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'error': return <XCircle className="h-4 w-4 text-red-500" />;
    }
  };

  const getStatusColor = (status: TestResult['status']) => {
    switch (status) {
      case 'loading': return 'border-blue-200 bg-blue-50';
      case 'success': return 'border-green-200 bg-green-50';
      case 'warning': return 'border-yellow-200 bg-yellow-50';
      case 'error': return 'border-red-200 bg-red-50';
    }
  };

  const getStatusBadge = (status: TestResult['status']) => {
    switch (status) {
      case 'loading': return <Badge className="bg-blue-100 text-blue-800">RUNNING</Badge>;
      case 'success': return <Badge className="bg-green-100 text-green-800">PASS</Badge>;
      case 'warning': return <Badge className="bg-yellow-100 text-yellow-800">WARNING</Badge>;
      case 'error': return <Badge className="bg-red-100 text-red-800">FAIL</Badge>;
    }
  };

  const successCount = testResults.filter(r => r.status === 'success').length;
  const warningCount = testResults.filter(r => r.status === 'warning').length;
  const errorCount = testResults.filter(r => r.status === 'error').length;

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Bug className="h-8 w-8 text-blue-600" />
        <div>
          <h1 className="text-3xl font-bold">YouTube API Rotation Fix - Test Page</h1>
          <p className="text-muted-foreground">
            Test the YouTube API rotation fix to verify it's working correctly
          </p>
        </div>
      </div>

      <Alert className="bg-blue-50 border-blue-200">
        <Activity className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-800">
          <div className="space-y-2">
            <strong>What this page tests:</strong>
            <ul className="text-sm space-y-1 ml-4">
              <li>• UnifiedYouTubeKeyDetector - Multi-source key detection</li>
              <li>• AutomatedKeyRotationService - Enhanced rotation logic</li>
              <li>• DiagnosticAlignment - Consistency with diagnostic tools</li>
              <li>• System Consistency - Alignment between components</li>
              <li>• False Alert Prevention - Proper alert generation</li>
            </ul>
          </div>
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Test Results
            </CardTitle>
            <div className="flex gap-2">
              {testResults.length > 0 && (
                <div className="flex gap-2 text-sm">
                  <span className="text-green-600">✅ {successCount}</span>
                  <span className="text-yellow-600">⚠️ {warningCount}</span>
                  <span className="text-red-600">❌ {errorCount}</span>
                </div>
              )}
              <Button 
                onClick={runComprehensiveTest} 
                disabled={isRunning}
                className="flex items-center gap-2"
              >
                <RefreshCw className={`h-4 w-4 ${isRunning ? 'animate-spin' : ''}`} />
                {isRunning ? 'Running Tests...' : 'Run Tests'}
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {testResults.length === 0 && !isRunning && (
            <div className="text-center py-8 text-muted-foreground">
              <Database className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Click "Run Tests" to check the YouTube API rotation fix</p>
            </div>
          )}
          
          {testResults.map((result, index) => (
            <Card key={index} className={`border-2 ${getStatusColor(result.status)}`}>
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(result.status)}
                    <span className="font-medium">{result.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {result.timestamp && (
                      <span className="text-xs text-muted-foreground">{result.timestamp}</span>
                    )}
                    {getStatusBadge(result.status)}
                  </div>
                </div>
                
                <p className="text-sm mb-2">{result.message}</p>
                
                {result.data && (
                  <details className="text-xs">
                    <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                      View Details
                    </summary>
                    <pre className="mt-2 p-2 bg-muted rounded overflow-auto text-xs">
                      {JSON.stringify(result.data, null, 2)}
                    </pre>
                  </details>
                )}
              </CardContent>
            </Card>
          ))}
        </CardContent>
      </Card>

      <Alert className="bg-yellow-50 border-yellow-200">
        <AlertTriangle className="h-4 w-4 text-yellow-600" />
        <AlertDescription className="text-yellow-800">
          <div className="space-y-2">
            <strong>🎯 Expected Results After Fix:</strong>
            <ul className="text-sm space-y-1 ml-4">
              <li>• <strong>UnifiedYouTubeKeyDetector:</strong> Should find keys from multiple sources</li>
              <li>• <strong>AutomatedKeyRotationService:</strong> Should show activeKeys {`>`} 0 if keys exist</li>
              <li>• <strong>System Consistency:</strong> Both systems should report same active key count</li>
              <li>• <strong>False Alert Prevention:</strong> No critical alerts if keys exist but not detected</li>
            </ul>
          </div>
        </AlertDescription>
      </Alert>

      <Alert className="bg-red-50 border-red-200">
        <XCircle className="h-4 w-4 text-red-600" />
        <AlertDescription className="text-red-800">
          <div className="space-y-2">
            <strong>🚨 If you're still getting false alerts:</strong>
            <ul className="text-sm space-y-1 ml-4">
              <li>• The old system might still be running (restart required)</li>
              <li>• Check browser console for errors</li>
              <li>• Verify the enhanced SystemHealthMonitor is active</li>
              <li>• Run this test to see if the fix components are working</li>
            </ul>
          </div>
        </AlertDescription>
      </Alert>
    </div>
  );
}