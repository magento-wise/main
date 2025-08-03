
import { AuthValidationResult } from '../types';
import { normalizeUrl } from '../utils/validationUtils';
import { testConnectivity, testSSLConfiguration, testCorsConfiguration } from '../tests/ConnectivityTester';
import { testRestApiAccess } from '../tests/RestApiTester';
import { testJSONBasicAuthPlugin } from '../tests/JSONBasicAuthTester';
import { testAlternativeAuthMethods } from '../tests/AlternativeAuthTester';
import { testSecurityPluginInterference } from '../tests/SecurityTester';
import { analyzeResults } from '../utils/issueAnalyzer';

interface DiagnosticConfig {
  wordpressUrl: string;
  username: string;
  password: string;
}

interface DiagnosticResult {
  overallSuccess: boolean;
  issues: any[];
  recommendations: string[];
  testResults: AuthValidationResult[];
  timestamp: number;
}

export class DiagnosticOrchestrator {
  async runComprehensiveDiagnostic(config: DiagnosticConfig): Promise<DiagnosticResult> {
    const testResults: AuthValidationResult[] = [];
    const baseUrl = normalizeUrl(config.wordpressUrl);

    console.log('Starting comprehensive diagnostic for:', baseUrl);

    try {
      // Test 1: Basic connectivity
      const connectivityResult = await testConnectivity(baseUrl);
      testResults.push(connectivityResult);

      // Test 2: REST API availability
      const apiResult = await testRestApiAccess(baseUrl);
      testResults.push(apiResult);

      // Test 3: JSON Basic Auth Plugin specifically
      const jsonBasicAuthResult = await testJSONBasicAuthPlugin(baseUrl, config.username, config.password);
      testResults.push(jsonBasicAuthResult);

      // Test 4: Alternative authentication methods (only if JSON Basic Auth failed)
      if (!jsonBasicAuthResult.success) {
        const altAuthResults = await testAlternativeAuthMethods(baseUrl, config.username, config.password);
        testResults.push(...altAuthResults);
      }

      // Test 5: SSL/HTTPS configuration
      const sslResult = await testSSLConfiguration(baseUrl);
      testResults.push(sslResult);

      // Test 6: CORS configuration
      const corsResult = await testCorsConfiguration(baseUrl);
      testResults.push(corsResult);

      // Test 7: Security plugin interference
      const securityResult = await testSecurityPluginInterference(baseUrl);
      testResults.push(securityResult);

      // Analyze results and generate issues/recommendations
      const { issues, recommendations } = analyzeResults(testResults);

      // Add additional recommendations
      if (jsonBasicAuthResult.success) {
        recommendations.push('Successfully authenticated using JSON Basic Auth plugin');
      }
      
      if (issues.length === 0) {
        recommendations.push('Your WordPress connection is properly configured!');
      }

      const overallSuccess = issues.filter(i => i.severity === 'high').length === 0;

      console.log('Diagnostic complete. Overall success:', overallSuccess);

      return {
        overallSuccess,
        issues,
        recommendations,
        testResults,
        timestamp: Date.now()
      };

    } catch (error) {
      console.error('Comprehensive diagnostic failed:', error);
      return {
        overallSuccess: false,
        issues: [{
          type: 'Diagnostic Error',
          severity: 'high',
          description: `Diagnostic process failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          solution: 'Check your network connection and WordPress site accessibility',
          autoFixAvailable: false
        }],
        recommendations: ['Please verify your WordPress site is accessible and try again'],
        testResults,
        timestamp: Date.now()
      };
    }
  }
}
