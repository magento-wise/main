
import React from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCw, ExternalLink } from 'lucide-react';

interface EdgeFunctionErrorHandlerProps {
  error: string;
  onRetry?: () => void;
  showTroubleshooting?: boolean;
}

const EdgeFunctionErrorHandler: React.FC<EdgeFunctionErrorHandlerProps> = ({
  error,
  onRetry,
  showTroubleshooting = true
}) => {
  const getErrorInfo = (errorMessage: string) => {
    if (errorMessage.includes('Failed to send a request to the Edge Function')) {
      return {
        title: 'Edge Function Request Failed',
        description: 'The server function could not be reached. This might be a temporary network issue.',
        suggestions: [
          'Check your internet connection',
          'Try refreshing the page',
          'The service might be temporarily unavailable'
        ]
      };
    }
    
    if (errorMessage.includes('CORS')) {
      return {
        title: 'CORS Error',
        description: 'Cross-origin request blocked by browser security.',
        suggestions: [
          'Check if the target website allows external requests',
          'Verify the URL is correct and accessible',
          'Try testing the API endpoint directly in a browser'
        ]
      };
    }
    
    if (errorMessage.includes('timeout')) {
      return {
        title: 'Request Timeout',
        description: 'The request took too long to complete.',
        suggestions: [
          'The target server might be slow to respond',
          'Check if the URL is correct',
          'Try again in a few moments'
        ]
      };
    }
    
    return {
      title: 'Unexpected Error',
      description: 'An unexpected error occurred.',
      suggestions: [
        'Try refreshing the page',
        'Check the browser console for more details',
        'Contact support if the issue persists'
      ]
    };
  };

  const errorInfo = getErrorInfo(error);

  return (
    <Alert className="bg-red-500/10 border-red-500/20">
      <AlertTriangle className="h-4 w-4 text-red-400" />
      <AlertDescription>
        <div className="space-y-3">
          <div>
            <h4 className="font-semibold text-red-300">{errorInfo.title}</h4>
            <p className="text-red-200 text-sm mt-1">{errorInfo.description}</p>
          </div>
          
          <div className="text-red-200 text-sm">
            <p className="font-medium mb-1">Suggestions:</p>
            <ul className="list-disc list-inside space-y-1">
              {errorInfo.suggestions.map((suggestion, index) => (
                <li key={index}>{suggestion}</li>
              ))}
            </ul>
          </div>

          <div className="text-xs text-red-300 font-mono bg-red-500/10 p-2 rounded">
            Error: {error}
          </div>

          <div className="flex gap-2">
            {onRetry && (
              <Button 
                onClick={onRetry} 
                size="sm" 
                variant="outline"
                className="border-red-500/20 text-red-300 hover:bg-red-500/10"
              >
                <RefreshCw className="w-3 h-3 mr-1" />
                Retry
              </Button>
            )}
            
            {showTroubleshooting && (
              <Button 
                size="sm" 
                variant="outline"
                className="border-red-500/20 text-red-300 hover:bg-red-500/10"
                onClick={() => window.open('https://docs.lovable.dev/tips-tricks/troubleshooting', '_blank')}
              >
                <ExternalLink className="w-3 h-3 mr-1" />
                Troubleshooting Guide
              </Button>
            )}
          </div>
        </div>
      </AlertDescription>
    </Alert>
  );
};

export default EdgeFunctionErrorHandler;
