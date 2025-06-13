
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, AlertTriangle, Loader2, TestTube, Wrench, FileText } from 'lucide-react';
import { WordPressAuthValidator } from './WordPressAuthValidator';
import { WordPressDiagnosticEngine } from './WordPressDiagnosticEngine';
import { toast } from '@/hooks/use-toast';

interface EnhancedWordPressDiagnosticsProps {
  wordpressUrl: string;
  username: string;
  password: string;
  onTestComplete?: (success: boolean, details?: any) => void;
}

export const EnhancedWordPressDiagnostics: React.FC<EnhancedWordPressDiagnosticsProps> = ({
  wordpressUrl,
  username,
  password,
  onTestComplete
}) => {
  const [activeTab, setActiveTab] = useState('validator');
  const [diagnosticEngine] = useState(() => new WordPressDiagnosticEngine());
  const [fullDiagnosticRunning, setFullDiagnosticRunning] = useState(false);
  const [diagnosticResults, setDiagnosticResults] = useState<any>(null);

  const runFullDiagnostic = async () => {
    if (!wordpressUrl || !username || !password) {
      toast({
        title: "Missing Information",
        description: "Please fill in all WordPress connection details first.",
        variant: "destructive"
      });
      return;
    }

    setFullDiagnosticRunning(true);
    
    try {
      const results = await diagnosticEngine.runComprehensiveDiagnostic({
        wordpressUrl,
        username,
        password
      });
      
      setDiagnosticResults(results);
      onTestComplete?.(results.overallSuccess, results);
      
      if (results.overallSuccess) {
        toast({
          title: "Diagnostic Complete",
          description: "WordPress connection is working properly!",
        });
      } else {
        toast({
          title: "Issues Detected",
          description: `Found ${results.issues.length} issue(s) that need attention.`,
          variant: "destructive"
        });
      }
      
    } catch (error) {
      console.error('Full diagnostic failed:', error);
      toast({
        title: "Diagnostic Failed",
        description: "An error occurred while running diagnostics.",
        variant: "destructive"
      });
    } finally {
      setFullDiagnosticRunning(false);
    }
  };

  const generateSetupInstructions = () => {
    const instructions = diagnosticEngine.generateSetupInstructions();
    
    // Create a downloadable text file with instructions
    const blob = new Blob([instructions], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wordpress-setup-instructions.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({
      title: "Instructions Downloaded",
      description: "WordPress setup instructions have been saved to your downloads.",
    });
  };

  return (
    <div className="space-y-4">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 bg-white/5">
          <TabsTrigger value="validator" className="text-white data-[state=active]:bg-blue-500/20">
            <TestTube className="w-4 h-4 mr-2" />
            Quick Validator
          </TabsTrigger>
          <TabsTrigger value="diagnostic" className="text-white data-[state=active]:bg-blue-500/20">
            <Wrench className="w-4 h-4 mr-2" />
            Full Diagnostic
          </TabsTrigger>
          <TabsTrigger value="instructions" className="text-white data-[state=active]:bg-blue-500/20">
            <FileText className="w-4 h-4 mr-2" />
            Setup Guide
          </TabsTrigger>
        </TabsList>

        <TabsContent value="validator" className="space-y-4">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Authentication Validator</CardTitle>
            </CardHeader>
            <CardContent>
              <WordPressAuthValidator
                wordpressUrl={wordpressUrl}
                username={username}
                password={password}
                onValidationComplete={(results) => {
                  const success = results.some(r => r.success && r.method.includes('Authentication'));
                  onTestComplete?.(success, results);
                }}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="diagnostic" className="space-y-4">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center justify-between">
                <span>Comprehensive Diagnostic</span>
                <Button
                  onClick={runFullDiagnostic}
                  disabled={fullDiagnosticRunning}
                  variant="outline"
                  size="sm"
                  className="border-purple-500/20 text-purple-400 hover:bg-purple-500/10"
                >
                  {fullDiagnosticRunning ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Running...
                    </>
                  ) : (
                    <>
                      <Wrench className="w-4 h-4 mr-2" />
                      Run Full Diagnostic
                    </>
                  )}
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {diagnosticResults ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                    <span className="text-white font-medium">Overall Status</span>
                    <Badge className={diagnosticResults.overallSuccess ? 
                      'bg-green-500/20 text-green-400 border-green-500/20' : 
                      'bg-red-500/20 text-red-400 border-red-500/20'
                    }>
                      {diagnosticResults.overallSuccess ? (
                        <>
                          <CheckCircle className="w-4 h-4 mr-1" />
                          All Systems Operational
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 mr-1" />
                          Issues Detected
                        </>
                      )}
                    </Badge>
                  </div>

                  {diagnosticResults.issues && diagnosticResults.issues.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-white font-medium">Issues Found:</h4>
                      {diagnosticResults.issues.map((issue: any, index: number) => (
                        <Alert key={index} className="bg-red-500/10 border-red-500/20">
                          <AlertTriangle className="h-4 w-4 text-red-400" />
                          <AlertDescription className="text-red-300">
                            <div className="font-semibold">{issue.type}</div>
                            <div className="text-sm mt-1">{issue.description}</div>
                            {issue.solution && (
                              <div className="text-sm mt-2 text-red-200">
                                <strong>Solution:</strong> {issue.solution}
                              </div>
                            )}
                          </AlertDescription>
                        </Alert>
                      ))}
                    </div>
                  )}

                  {diagnosticResults.recommendations && diagnosticResults.recommendations.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-white font-medium">Recommendations:</h4>
                      {diagnosticResults.recommendations.map((rec: string, index: number) => (
                        <Alert key={index} className="bg-blue-500/10 border-blue-500/20">
                          <AlertDescription className="text-blue-300 text-sm">
                            {rec}
                          </AlertDescription>
                        </Alert>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <Alert className="bg-blue-500/10 border-blue-500/20">
                  <AlertTriangle className="h-4 w-4 text-blue-400" />
                  <AlertDescription className="text-blue-300">
                    Click "Run Full Diagnostic" to perform a comprehensive analysis of your WordPress connection.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="instructions" className="space-y-4">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center justify-between">
                <span>WordPress Setup Instructions</span>
                <Button
                  onClick={generateSetupInstructions}
                  variant="outline"
                  size="sm"
                  className="border-green-500/20 text-green-400 hover:bg-green-500/10"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Download Instructions
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 text-gray-300">
                <Alert className="bg-blue-500/10 border-blue-500/20">
                  <AlertTriangle className="h-4 w-4 text-blue-400" />
                  <AlertDescription className="text-blue-300">
                    <div className="font-semibold mb-2">Quick Setup Steps:</div>
                    <ol className="text-sm space-y-1 list-decimal list-inside">
                      <li>Install the "JSON Basic Authentication" plugin</li>
                      <li>Activate the plugin in your WordPress admin</li>
                      <li>Verify your WordPress credentials</li>
                      <li>Test the connection using our validator</li>
                    </ol>
                  </AlertDescription>
                </Alert>

                <div>
                  <h4 className="text-white font-medium mb-2">Plugin Installation:</h4>
                  <div className="bg-black/20 p-3 rounded text-sm font-mono">
                    1. Download: https://github.com/WP-API/Basic-Auth<br/>
                    2. Upload to: /wp-content/plugins/<br/>
                    3. Activate in WordPress admin
                  </div>
                </div>

                <div>
                  <h4 className="text-white font-medium mb-2">Alternative Methods:</h4>
                  <ul className="text-sm space-y-1 list-disc list-inside">
                    <li>Use Application Passwords (WordPress 5.6+)</li>
                    <li>Configure JWT authentication</li>
                    <li>Use OAuth2 authentication</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
