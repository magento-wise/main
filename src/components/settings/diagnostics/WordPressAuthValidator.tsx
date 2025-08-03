
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Key } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { AuthValidationResult, WordPressAuthValidatorProps } from './types';
import { normalizeUrl } from './utils/validationUtils';
import { testBasicAuthPlugin } from './tests/BasicAuthTester';
import { testRestApiAccess } from './tests/RestApiTester';
import { testPluginDetection } from './tests/PluginDetectionTester';
import { ValidationResultsDisplay } from './components/ValidationResultsDisplay';

export const WordPressAuthValidator: React.FC<WordPressAuthValidatorProps> = ({
  wordpressUrl,
  username,
  password,
  onValidationComplete
}) => {
  const [validating, setValidating] = useState(false);
  const [results, setResults] = useState<AuthValidationResult[]>([]);

  const runValidation = async () => {
    if (!wordpressUrl || !username || !password) {
      toast({
        title: "Missing Information",
        description: "Please fill in all WordPress connection details first.",
        variant: "destructive"
      });
      return;
    }

    setValidating(true);
    setResults([]);

    const baseUrl = normalizeUrl(wordpressUrl);
    const validationResults: AuthValidationResult[] = [];

    console.log('Starting WordPress validation for:', baseUrl);

    try {
      // Test 1: REST API Access
      const apiResult = await testRestApiAccess(baseUrl);
      validationResults.push(apiResult);

      // Test 2: Plugin Detection
      const pluginResult = await testPluginDetection(baseUrl, username, password);
      validationResults.push(pluginResult);

      // Test 3: JSON Basic Authentication
      const basicAuthResult = await testBasicAuthPlugin(baseUrl, username, password);
      validationResults.push(basicAuthResult);

      setResults(validationResults);
      onValidationComplete?.(validationResults);

      // Show summary toast
      const successfulAuth = validationResults.find(r => r.success && r.method.includes('Authentication'));
      if (successfulAuth) {
        toast({
          title: "Authentication Successful!",
          description: `Connected using ${successfulAuth.method}`,
        });
      } else {
        toast({
          title: "Authentication Failed",
          description: "Please check the troubleshooting suggestions below.",
          variant: "destructive"
        });
      }

    } catch (error) {
      console.error('Validation error:', error);
      toast({
        title: "Validation Error",
        description: "An unexpected error occurred during validation.",
        variant: "destructive"
      });
    } finally {
      setValidating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white">WordPress Connection Validator</h3>
        <Button
          onClick={runValidation}
          disabled={validating}
          variant="outline"
          size="sm"
          className="border-blue-500/20 text-blue-400 hover:bg-blue-500/10"
        >
          {validating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Validating...
            </>
          ) : (
            <>
              <Key className="w-4 h-4 mr-2" />
              Test Connection
            </>
          )}
        </Button>
      </div>

      {results.length > 0 && (
        <ValidationResultsDisplay results={results} wordpressUrl={wordpressUrl} />
      )}
    </div>
  );
};
