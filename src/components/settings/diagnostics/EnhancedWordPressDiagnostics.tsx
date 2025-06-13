
import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Loader2, 
  Wrench, 
  Copy, 
  ExternalLink,
  RefreshCw,
  Settings,
  Shield,
  Globe,
  Key,
  Database,
  Upload,
  FileText
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { WordPressDiagnosticEngine, DiagnosticResult, DiagnosticTest, AutoFixSuggestion } from './WordPressDiagnosticEngine';

interface EnhancedWordPressDiagnosticsProps {
  wordpressUrl: string;
  username: string;
  password: string;
  onTestComplete?: (success: boolean, result?: DiagnosticResult) => void;
}

export const EnhancedWordPressDiagnostics: React.FC<EnhancedWordPressDiagnosticsProps> = ({
  wordpressUrl,
  username,
  password,
  onTestComplete
}) => {
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<DiagnosticResult | null>(null);
  const [progress, setProgress] = useState(0);
  const [currentTest, setCurrentTest] = useState<string>('');

  const runDiagnostics = useCallback(async () => {
    if (!wordpressUrl || !username || !password) {
      toast({
        title: "Missing Information",
        description: "Please fill in all WordPress connection details first.",
        variant: "destructive"
      });
      return;
    }

    setIsRunning(true);
    setProgress(0);
    setCurrentTest('Initializing diagnostic engine...');

    try {
      const engine = new WordPressDiagnosticEngine(wordpressUrl, username, password);
      
      // Simulate progress updates
      const totalTests = 8;
      let completedTests = 0;

      const updateProgress = (testName: string) => {
        completedTests++;
        setProgress((completedTests / totalTests) * 100);
        setCurrentTest(testName);
      };

      // Mock progress updates during actual testing
      const progressTimer = setInterval(() => {
        updateProgress('Running comprehensive tests...');
      }, 500);

      const diagnosticResult = await engine.runComprehensiveDiagnostic();
      
      clearInterval(progressTimer);
      setProgress(100);
      setCurrentTest('Diagnostic complete');
      setResult(diagnosticResult);
      
      const isSuccess = diagnosticResult.overall === 'success';
      
      toast({
        title: isSuccess ? "Diagnostics Complete!" : "Issues Detected",
        description: isSuccess 
          ? "All WordPress connection tests passed successfully."
          : "Some issues were found. Check the diagnostic results for details.",
        variant: isSuccess ? "default" : "destructive"
      });

      onTestComplete?.(isSuccess, diagnosticResult);

    } catch (error) {
      console.error('Diagnostic error:', error);
      toast({
        title: "Diagnostic Failed",
        description: "An error occurred while running diagnostics.",
        variant: "destructive"
      });
      onTestComplete?.(false);
    } finally {
      setIsRunning(false);
      setCurrentTest('');
    }
  }, [wordpressUrl, username, password, onTestComplete]);

  const getStatusIcon = (test: DiagnosticTest) => {
    switch (test.status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'running':
        return <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />;
      case 'pending':
      default:
        return <div className="w-4 h-4 bg-gray-400 rounded-full opacity-30" />;
    }
  };

  const getStatusColor = (status: DiagnosticTest['status']) => {
    switch (status) {
      case 'success': return 'bg-green-500/10 text-green-400 border-green-500/20';
      case 'error': return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'warning': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
      case 'running': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'pending':
      default: return 'bg-gray-500/10 text-gray-400 border-gray-500/20';
    }
  };

  const getSeverityColor = (severity: 'low' | 'medium' | 'high') => {
    switch (severity) {
      case 'high': return 'text-red-400';
      case 'medium': return 'text-yellow-400';
      case 'low': return 'text-blue-400';
    }
  };

  const getTestIcon = (testId: string) => {
    switch (testId) {
      case 'basic_connectivity': return <Globe className="w-4 h-4" />;
      case 'ssl_certificate': return <Shield className="w-4 h-4" />;
      case 'rest_api_discovery': return <Database className="w-4 h-4" />;
      case 'auth_method_detection': return <Key className="w-4 h-4" />;
      case 'basic_auth_plugin': return <Settings className="w-4 h-4" />;
      case 'user_authentication': return <Key className="w-4 h-4" />;
      case 'publishing_permissions': return <FileText className="w-4 h-4" />;
      case 'media_upload_test': return <Upload className="w-4 h-4" />;
      default: return <Settings className="w-4 h-4" />;
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: "Code copied to clipboard.",
    });
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <div className="flex items-center">
            <Wrench className="w-5 h-5 mr-2" />
            Enhanced WordPress Diagnostics
          </div>
          <Button
            onClick={runDiagnostics}
            disabled={isRunning}
            variant="outline"
            size="sm"
            className="border-blue-500/20 text-blue-400 hover:bg-blue-500/10"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Running...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 mr-2" />
                Run Full Diagnostic
              </>
            )}
          </Button>
        </CardTitle>
        <CardDescription className="text-gray-300">
          Comprehensive WordPress connection testing with automatic issue detection and resolution suggestions
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        {isRunning && (
          <div className="mb-6 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-300">{currentTest}</span>
              <span className="text-blue-400">{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}

        {result && (
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-4 bg-white/5">
              <TabsTrigger value="overview" className="text-white data-[state=active]:bg-blue-600">
                Overview
              </TabsTrigger>
              <TabsTrigger value="tests" className="text-white data-[state=active]:bg-blue-600">
                Tests
              </TabsTrigger>
              <TabsTrigger value="fixes" className="text-white data-[state=active]:bg-blue-600">
                Auto-Fix
              </TabsTrigger>
              <TabsTrigger value="performance" className="text-white data-[state=active]:bg-blue-600">
                Performance
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              <Alert className={`${
                result.overall === 'success' ? 'bg-green-500/10 border-green-500/20' :
                result.overall === 'warning' ? 'bg-yellow-500/10 border-yellow-500/20' :
                'bg-red-500/10 border-red-500/20'
              }`}>
                {result.overall === 'success' ? 
                  <CheckCircle className="h-4 w-4 text-green-400" /> :
                  result.overall === 'warning' ?
                  <AlertTriangle className="h-4 w-4 text-yellow-400" /> :
                  <XCircle className="h-4 w-4 text-red-400" />
                }
                <AlertDescription className={`${
                  result.overall === 'success' ? 'text-green-300' :
                  result.overall === 'warning' ? 'text-yellow-300' :
                  'text-red-300'
                }`}>
                  <div className="font-semibold mb-2">
                    {result.overall === 'success' ? 'All Tests Passed!' :
                     result.overall === 'warning' ? 'Minor Issues Detected' :
                     'Critical Issues Found'}
                  </div>
                  <div className="text-sm">
                    Authentication: <strong>{result.authStrategy.primary.toUpperCase()}</strong>
                    {result.authStrategy.fallback.length > 0 && (
                      <span> (Fallback: {result.authStrategy.fallback.join(', ').toUpperCase()})</span>
                    )}
                  </div>
                </AlertDescription>
              </Alert>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {result.tests.map((test) => (
                  <div key={test.id} className="bg-white/5 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      {getTestIcon(test.id)}
                      {getStatusIcon(test)}
                    </div>
                    <div className="text-sm font-medium text-white mb-1">
                      {test.name}
                    </div>
                    <Badge className={`text-xs ${getStatusColor(test.status)}`}>
                      {test.status.toUpperCase()}
                    </Badge>
                  </div>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="tests" className="space-y-4">
              <ScrollArea className="h-96">
                {result.tests.map((test) => (
                  <div key={test.id} className="bg-white/5 rounded-lg p-4 mb-3">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center">
                        {getTestIcon(test.id)}
                        <div className="ml-2">
                          <h4 className="text-sm font-medium text-white">{test.name}</h4>
                          <p className="text-xs text-gray-400">{test.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge className={`text-xs ${getStatusColor(test.status)}`}>
                          {test.status.toUpperCase()}
                        </Badge>
                        <span className={`text-xs ${getSeverityColor(test.severity)}`}>
                          {test.severity.toUpperCase()}
                        </span>
                      </div>
                    </div>
                    
                    {test.error && (
                      <div className="mt-2 p-2 bg-red-500/10 border border-red-500/20 rounded text-xs text-red-300">
                        {test.error}
                      </div>
                    )}
                    
                    {test.result && (
                      <div className="mt-2 p-2 bg-blue-500/10 border border-blue-500/20 rounded text-xs text-blue-300">
                        <pre className="whitespace-pre-wrap">
                          {JSON.stringify(test.result, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                ))}
              </ScrollArea>
            </TabsContent>

            <TabsContent value="fixes" className="space-y-4">
              {result.autoFixSuggestions.length === 0 ? (
                <Alert className="bg-green-500/10 border-green-500/20">
                  <CheckCircle className="h-4 w-4 text-green-400" />
                  <AlertDescription className="text-green-300">
                    No issues found that require fixing. Your WordPress connection is working properly!
                  </AlertDescription>
                </Alert>
              ) : (
                <ScrollArea className="h-96">
                  {result.autoFixSuggestions.map((fix) => (
                    <Card key={fix.id} className="bg-white/5 border-white/10 mb-4">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-white text-sm flex items-center justify-between">
                          {fix.title}
                          <Badge className={`text-xs ${getSeverityColor(fix.severity)} border-current`}>
                            {fix.severity.toUpperCase()}
                          </Badge>
                        </CardTitle>
                        <CardDescription className="text-gray-300 text-xs">
                          {fix.description}
                        </CardDescription>
                      </CardHeader>
                      
                      <CardContent className="pt-0">
                        {fix.code && (
                          <div className="mb-3">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs text-gray-400 font-medium">Code Solution:</span>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => copyToClipboard(fix.code!)}
                                className="h-6 px-2 text-xs text-blue-400 hover:bg-blue-500/10"
                              >
                                <Copy className="w-3 h-3 mr-1" />
                                Copy
                              </Button>
                            </div>
                            <pre className="bg-black/30 p-3 rounded text-xs text-green-300 overflow-x-auto">
                              {fix.code}
                            </pre>
                          </div>
                        )}
                        
                        <div>
                          <span className="text-xs text-gray-400 font-medium mb-2 block">Steps to Fix:</span>
                          <ol className="text-xs text-gray-300 space-y-1">
                            {fix.instructions.map((instruction, index) => (
                              <li key={index} className="flex items-start">
                                <span className="text-blue-400 mr-2 font-medium">{index + 1}.</span>
                                {instruction}
                              </li>
                            ))}
                          </ol>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </ScrollArea>
              )}
            </TabsContent>

            <TabsContent value="performance" className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white/5 rounded-lg p-3">
                  <div className="text-xs text-gray-400 mb-1">Response Time</div>
                  <div className="text-lg font-bold text-white">
                    {result.performanceMetrics.responseTime}ms
                  </div>
                  <div className="text-xs text-gray-400">
                    {result.performanceMetrics.responseTime < 500 ? 'Excellent' :
                     result.performanceMetrics.responseTime < 1000 ? 'Good' :
                     result.performanceMetrics.responseTime < 2000 ? 'Fair' : 'Poor'}
                  </div>
                </div>

                <div className="bg-white/5 rounded-lg p-3">
                  <div className="text-xs text-gray-400 mb-1">SSL Status</div>
                  <div className="flex items-center">
                    {result.performanceMetrics.sslValid ? 
                      <CheckCircle className="w-4 h-4 text-green-400 mr-1" /> :
                      <XCircle className="w-4 h-4 text-red-400 mr-1" />
                    }
                    <span className={`text-sm ${result.performanceMetrics.sslValid ? 'text-green-400' : 'text-red-400'}`}>
                      {result.performanceMetrics.sslValid ? 'Valid' : 'Invalid'}
                    </span>
                  </div>
                </div>

                <div className="bg-white/5 rounded-lg p-3">
                  <div className="text-xs text-gray-400 mb-1">HTTPS Redirect</div>
                  <div className="flex items-center">
                    {result.performanceMetrics.httpToHttpsRedirect ? 
                      <CheckCircle className="w-4 h-4 text-green-400 mr-1" /> :
                      <XCircle className="w-4 h-4 text-yellow-400 mr-1" />
                    }
                    <span className={`text-sm ${result.performanceMetrics.httpToHttpsRedirect ? 'text-green-400' : 'text-yellow-400'}`}>
                      {result.performanceMetrics.httpToHttpsRedirect ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>

                <div className="bg-white/5 rounded-lg p-3">
                  <div className="text-xs text-gray-400 mb-1">Compression</div>
                  <div className="flex items-center">
                    {result.performanceMetrics.compressionEnabled ? 
                      <CheckCircle className="w-4 h-4 text-green-400 mr-1" /> :
                      <AlertTriangle className="w-4 h-4 text-yellow-400 mr-1" />
                    }
                    <span className={`text-sm ${result.performanceMetrics.compressionEnabled ? 'text-green-400' : 'text-yellow-400'}`}>
                      {result.performanceMetrics.compressionEnabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-white/5 rounded-lg p-4">
                <h4 className="text-sm font-medium text-white mb-3">Quick Actions</h4>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-blue-500/20 text-blue-400 hover:bg-blue-500/10"
                    onClick={() => window.open(`${wordpressUrl}/wp-admin`, '_blank')}
                  >
                    <ExternalLink className="w-3 h-3 mr-1" />
                    WordPress Admin
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-green-500/20 text-green-400 hover:bg-green-500/10"
                    onClick={() => window.open(`${wordpressUrl}/wp-json/wp/v2/`, '_blank')}
                  >
                    <Database className="w-3 h-3 mr-1" />
                    REST API
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-purple-500/20 text-purple-400 hover:bg-purple-500/10"
                    onClick={runDiagnostics}
                    disabled={isRunning}
                  >
                    <RefreshCw className="w-3 h-3 mr-1" />
                    Rerun Tests
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        )}

        {!result && !isRunning && (
          <Alert className="bg-blue-500/10 border-blue-500/20">
            <AlertTriangle className="h-4 w-4 text-blue-400" />
            <AlertDescription className="text-blue-300">
              Click "Run Full Diagnostic" to test your WordPress connection and automatically detect any issues with comprehensive solutions.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
};
