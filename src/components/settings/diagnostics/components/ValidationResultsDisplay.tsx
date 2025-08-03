
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, AlertTriangle, Clock, Globe, Key, Shield } from 'lucide-react';
import { AuthValidationResult } from '../types';

interface ValidationResultsDisplayProps {
  results: AuthValidationResult[];
  wordpressUrl: string;
}

export const ValidationResultsDisplay: React.FC<ValidationResultsDisplayProps> = ({
  results,
  wordpressUrl
}) => {
  const getStatusIcon = (success: boolean) => {
    return success ? 
      <CheckCircle className="w-4 h-4 text-green-500" /> : 
      <XCircle className="w-4 h-4 text-red-500" />;
  };

  const getStatusColor = (success: boolean) => {
    return success ? 
      'bg-green-500/10 text-green-400 border-green-500/20' : 
      'bg-red-500/10 text-red-400 border-red-500/20';
  };

  const getMethodIcon = (method: string) => {
    if (method.includes('REST API')) return <Globe className="w-4 h-4" />;
    if (method.includes('Authentication')) return <Key className="w-4 h-4" />;
    if (method.includes('Plugin')) return <Shield className="w-4 h-4" />;
    return <Clock className="w-4 h-4" />;
  };

  const successfulAuth = results.find(r => r.success && r.method.includes('Authentication'));
  const hasErrors = results.some(r => !r.success);

  return (
    <div className="space-y-4">
      {/* Summary Alert */}
      {successfulAuth ? (
        <Alert className="bg-green-500/10 border-green-500/20">
          <CheckCircle className="h-4 w-4 text-green-400" />
          <AlertDescription className="text-green-300">
            <div className="font-semibold">Connection Successful!</div>
            <div className="text-sm mt-1">
              Connected using {successfulAuth.method}. 
              {successfulAuth.details?.userInfo && 
                ` Logged in as: ${successfulAuth.details.userInfo.name}`
              }
            </div>
          </AlertDescription>
        </Alert>
      ) : hasErrors && (
        <Alert className="bg-red-500/10 border-red-500/20">
          <XCircle className="h-4 w-4 text-red-400" />
          <AlertDescription className="text-red-300">
            <div className="font-semibold">Connection Failed</div>
            <div className="text-sm mt-1">
              Please check the troubleshooting suggestions below.
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Detailed Results */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Validation Results</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {results.map((result, index) => (
              <div key={index} className="flex items-start space-x-3 p-3 bg-white/5 rounded-lg">
                <div className="flex-shrink-0 mt-0.5">
                  {getMethodIcon(result.method)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-medium text-white">{result.method}</h4>
                    <Badge className={`text-xs flex items-center ${getStatusColor(result.success)}`}>
                      {getStatusIcon(result.success)}
                      <span className="ml-1">{result.success ? 'SUCCESS' : 'FAILED'}</span>
                    </Badge>
                  </div>
                  
                  {result.success ? (
                    <div className="space-y-1">
                      {result.details?.message && (
                        <p className="text-sm text-green-300">{result.details.message}</p>
                      )}
                      {result.details?.latency && (
                        <p className="text-xs text-gray-400">Response time: {result.details.latency}ms</p>
                      )}
                      {result.details?.wpVersion && (
                        <p className="text-xs text-gray-400">WordPress: {result.details.wpVersion}</p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-sm text-red-300">{result.error}</p>
                      {result.solution && (
                        <div className="p-2 bg-orange-500/10 border border-orange-500/20 rounded">
                          <p className="text-xs text-orange-300">
                            <strong>Solution:</strong> {result.solution}
                          </p>
                        </div>
                      )}
                      {result.details?.latency && (
                        <p className="text-xs text-gray-400">Response time: {result.details.latency}ms</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Troubleshooting Guide */}
      {hasErrors && (
        <Card className="bg-orange-500/10 border-orange-500/20">
          <CardHeader>
            <CardTitle className="text-orange-400 flex items-center">
              <AlertTriangle className="w-4 h-4 mr-2" />
              Troubleshooting Guide
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm text-orange-300">
              <div>
                <strong>CORS Issues:</strong>
                <ul className="list-disc list-inside ml-4 space-y-1 text-orange-200">
                  <li>Install a WordPress CORS plugin (e.g., "CORS Enable")</li>
                  <li>Contact your hosting provider to enable CORS headers</li>
                  <li>Try using HTTPS instead of HTTP in your WordPress URL</li>
                </ul>
              </div>
              
              <div>
                <strong>Authentication Issues:</strong>
                <ul className="list-disc list-inside ml-4 space-y-1 text-orange-200">
                  <li>Install the "JSON Basic Authentication" plugin</li>
                  <li>Verify your WordPress username and password</li>
                  <li>Ensure your user account has admin or editor permissions</li>
                  <li>Check if security plugins are blocking REST API access</li>
                </ul>
              </div>
              
              <div>
                <strong>Connection Issues:</strong>
                <ul className="list-disc list-inside ml-4 space-y-1 text-orange-200">
                  <li>Verify your WordPress URL is correct and accessible</li>
                  <li>Check if your WordPress site is behind a firewall</li>
                  <li>Ensure WordPress REST API is enabled</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
