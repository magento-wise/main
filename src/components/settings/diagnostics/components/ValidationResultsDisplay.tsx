
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, XCircle, AlertTriangle, Info } from 'lucide-react';
import { AuthValidationResult } from '../types';
import { normalizeUrl } from '../utils/validationUtils';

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

  const hasCorsIssues = results.some(r => 
    !r.success && r.details?.corsBlocked
  );

  return (
    <div className="space-y-3">
      {results.map((result, index) => (
        <div key={index} className="flex items-start space-x-3 p-3 bg-white/5 rounded-lg">
          <div className="flex-shrink-0 mt-0.5">
            {getStatusIcon(result.success)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium text-white">{result.method}</h4>
              <div className="flex items-center space-x-2">
                {result.httpStatus && (
                  <Badge variant="outline" className="text-xs text-gray-400">
                    HTTP {result.httpStatus}
                  </Badge>
                )}
                <Badge className={`text-xs ${getStatusColor(result.success)}`}>
                  {result.success ? 'SUCCESS' : 'FAILED'}
                </Badge>
              </div>
            </div>
            {result.error && (
              <p className="text-sm text-red-300 mt-1">{result.error}</p>
            )}
            {result.success && result.details && (
              <div className="text-xs text-gray-400 mt-1">
                {result.details.userName && <div>User: {result.details.userName}</div>}
                {result.details.userRoles && <div>Roles: {result.details.userRoles.join(', ')}</div>}
                {result.details.siteName && <div>Site: {result.details.siteName}</div>}
                {result.details.apiNamespaces && <div>API: {result.details.apiNamespaces.join(', ')}</div>}
              </div>
            )}
            {!result.success && result.details?.recommendation && (
              <div className="text-xs text-blue-300 mt-2 bg-blue-500/10 p-2 rounded">
                <div className="font-semibold">Recommendation:</div>
                <div>{result.details.recommendation}</div>
              </div>
            )}
            {!result.success && result.details?.possibleCauses && (
              <div className="text-xs text-orange-300 mt-2">
                <div className="font-semibold">Possible causes:</div>
                <ul className="list-disc list-inside ml-2">
                  {result.details.possibleCauses.map((cause: string, i: number) => (
                    <li key={i}>{cause}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      ))}

      {hasCorsIssues && (
        <Alert className="bg-blue-500/10 border-blue-500/20">
          <Info className="h-4 w-4 text-blue-400" />
          <AlertDescription className="text-blue-300">
            <div className="font-semibold mb-2">CORS Issue Detected</div>
            <div className="text-sm space-y-2">
              <p>
                The "Failed to fetch" error indicates CORS (Cross-Origin Resource Sharing) is blocking the request.
                This is normal browser security behavior.
              </p>
              <div>
                <strong>Quick Test:</strong> Open this URL directly in your browser:
                <div className="ml-4 text-xs bg-black/20 p-2 rounded mt-1 font-mono break-all">
                  {normalizeUrl(wordpressUrl)}/wp-json/wp/v2/users/me
                </div>
                <div className="text-xs mt-1">
                  If you see JSON data (not an error page), your WordPress API is working correctly.
                </div>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {results.some(r => !r.success && !r.details?.corsBlocked) && (
        <Alert className="bg-orange-500/10 border-orange-500/20">
          <AlertTriangle className="h-4 w-4 text-orange-400" />
          <AlertDescription className="text-orange-300">
            <div className="font-semibold mb-2">Step-by-Step Fix Guide:</div>
            <div className="text-sm space-y-2">
              <div>
                <strong>1. Install the JSON Basic Authentication plugin:</strong>
                <div className="ml-4 text-xs bg-black/20 p-2 rounded mt-1 font-mono">
                  Download: https://github.com/WP-API/Basic-Auth<br/>
                  Upload to: /wp-content/plugins/<br/>
                  Activate in WordPress admin → Plugins
                </div>
              </div>
              <div>
                <strong>2. Verify REST API is enabled:</strong>
                <div className="ml-4 text-xs">
                  Visit: {normalizeUrl(wordpressUrl)}/wp-json/wp/v2/<br/>
                  You should see JSON data, not an error page
                </div>
              </div>
              <div>
                <strong>3. Check credentials:</strong>
                <div className="ml-4 text-xs">
                  Use your WordPress admin username and password<br/>
                  Ensure the user has administrator privileges
                </div>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};
