
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, AlertTriangle, Clock, Video, FileText, Eye } from 'lucide-react';

interface LastRunResultsProps {
  lastResult: any;
}

const LastRunResults = ({ lastResult }: LastRunResultsProps) => {
  if (!lastResult) return null;

  const getStatusIcon = (success: boolean) => {
    return success ? (
      <CheckCircle className="w-4 h-4 text-green-500" />
    ) : (
      <XCircle className="w-4 h-4 text-red-500" />
    );
  };

  const getStatusColor = (success: boolean) => {
    return success ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400';
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          {getStatusIcon(lastResult.success)}
          <span className="ml-2">Last Run Results</span>
          <Badge className={`ml-2 ${getStatusColor(lastResult.success)}`}>
            {lastResult.success ? 'Success' : 'Failed'}
          </Badge>
        </CardTitle>
        <CardDescription className="text-gray-300">
          {lastResult.timestamp 
            ? (() => {
                try {
                  const date = new Date(lastResult.timestamp);
                  return isNaN(date.getTime()) 
                    ? 'Invalid timestamp' 
                    : date.toLocaleString();
                } catch {
                  return 'Invalid timestamp';
                }
              })()
            : 'No timestamp available'
          }
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
              <div className="flex items-center">
                <Video className="w-4 h-4 text-blue-400 mr-2" />
                <div>
                  <div className="text-blue-400 text-lg font-bold">
                    {lastResult.processed || 0}
                  </div>
                  <div className="text-blue-300 text-xs">Videos Processed</div>
                </div>
              </div>
            </div>
            
            <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3">
              <div className="flex items-center">
                <FileText className="w-4 h-4 text-green-400 mr-2" />
                <div>
                  <div className="text-green-400 text-lg font-bold">
                    {lastResult.articlesCreated || 0}
                  </div>
                  <div className="text-green-300 text-xs">Articles Created</div>
                </div>
              </div>
            </div>
            
            <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg p-3">
              <div className="flex items-center">
                <Eye className="w-4 h-4 text-purple-400 mr-2" />
                <div>
                  <div className="text-purple-400 text-lg font-bold">
                    {lastResult.results?.length || 0}
                  </div>
                  <div className="text-purple-300 text-xs">Channels Checked</div>
                </div>
              </div>
            </div>
            
            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-3">
              <div className="flex items-center">
                <Clock className="w-4 h-4 text-yellow-400 mr-2" />
                <div>
                  <div className="text-yellow-400 text-lg font-bold">
                    {lastResult.duration || 'N/A'}
                  </div>
                  <div className="text-yellow-300 text-xs">Duration</div>
                </div>
              </div>
            </div>
          </div>

          {/* Detailed Results */}
          {lastResult.results && lastResult.results.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-white font-medium">Channel Results:</h4>
              {lastResult.results.map((result: any, index: number) => (
                <div
                  key={index}
                  className="bg-white/5 rounded-lg border border-white/10 p-3"
                >
                  <div className="flex items-center justify-between mb-2">
                    <h5 className="text-white font-medium">{result.channel}</h5>
                    {result.error ? (
                      <Badge className="bg-red-500/20 text-red-400">Error</Badge>
                    ) : (
                      <Badge className="bg-green-500/20 text-green-400">Success</Badge>
                    )}
                  </div>
                  
                  {result.error ? (
                    <p className="text-red-400 text-sm">{result.error}</p>
                  ) : (
                    <div className="space-y-1 text-sm">
                      <p className="text-gray-300">
                        Videos Found: <span className="text-white">{result.videosFound || 0}</span>
                      </p>
                      <p className="text-gray-300">
                        Articles Created: <span className="text-white">{result.articlesCreated || 0}</span>
                      </p>
                      {result.skippedReasons && result.skippedReasons.length > 0 && (
                        <div className="mt-2">
                          <p className="text-gray-400 text-xs">Reasons videos were skipped:</p>
                          <ul className="text-gray-400 text-xs ml-4 list-disc">
                            {result.skippedReasons.map((reason: string, i: number) => (
                              <li key={i}>{reason}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* API Key Status */}
          {lastResult.apiKeyStatus && (
            <div className="bg-white/5 rounded-lg border border-white/10 p-3">
              <h4 className="text-white font-medium mb-2">API Key Status:</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-400">Total Keys:</span>
                  <span className="text-white ml-2">{lastResult.apiKeyStatus.totalKeys}</span>
                </div>
                <div>
                  <span className="text-gray-400">Current Key:</span>
                  <span className="text-white ml-2">{lastResult.apiKeyStatus.currentKey || 'None'}</span>
                </div>
                <div>
                  <span className="text-gray-400">Failed Keys:</span>
                  <span className="text-white ml-2">{lastResult.apiKeyStatus.failedKeys?.length || 0}</span>
                </div>
              </div>
            </div>
          )}

          {/* Error Details */}
          {!lastResult.success && lastResult.error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
              <h4 className="text-red-400 font-medium mb-2 flex items-center">
                <AlertTriangle className="w-4 h-4 mr-2" />
                Error Details:
              </h4>
              <p className="text-red-300 text-sm font-mono bg-red-900/20 p-2 rounded">
                {lastResult.error}
              </p>
            </div>
          )}

          {/* Diagnostic Information */}
          {lastResult.articlesCreated === 0 && lastResult.success && (
            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-3">
              <h4 className="text-yellow-400 font-medium mb-2 flex items-center">
                <AlertTriangle className="w-4 h-4 mr-2" />
                No Articles Created - Possible Reasons:
              </h4>
              <ul className="text-yellow-300 text-sm space-y-1 ml-4 list-disc">
                <li>No new videos found since last check</li>
                <li>Videos don't meet minimum view threshold</li>
                <li>Transcript extraction failed</li>
                <li>Videos already processed</li>
                <li>Channel monitoring disabled</li>
                <li>Invalid channel IDs</li>
              </ul>
              <p className="text-yellow-200 text-xs mt-2">
                Check the Channel Health Check section for more details.
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default LastRunResults;
