
interface DiagnosticIssue {
  type: string;
  severity: 'high' | 'medium' | 'low';
  description: string;
  solution?: string;
  autoFixAvailable?: boolean;
  autoFixCode?: string;
}

export const analyzeResults = (testResults: any[]): { issues: DiagnosticIssue[], recommendations: string[] } => {
  const issues: DiagnosticIssue[] = [];
  const recommendations: string[] = [];

  // Analyze connectivity
  const connectivityResult = testResults.find(r => r.method === 'Connectivity Test');
  if (connectivityResult && !connectivityResult.success) {
    issues.push({
      type: 'Connectivity Issue',
      severity: 'high',
      description: connectivityResult.error || 'Cannot reach WordPress site',
      solution: 'Verify the WordPress URL is correct and the site is accessible',
      autoFixAvailable: false
    });
  }

  // Analyze REST API
  const apiResult = testResults.find(r => r.method === 'REST API Availability');
  if (apiResult && !apiResult.success) {
    issues.push({
      type: 'REST API Disabled',
      severity: 'high',
      description: 'WordPress REST API is not accessible',
      solution: 'Enable REST API in WordPress settings',
      autoFixAvailable: true
    });
  }

  // Analyze JSON Basic Auth Plugin
  const jsonBasicAuthResult = testResults.find(r => r.method === 'JSON Basic Auth Plugin Test');
  if (jsonBasicAuthResult) {
    if (!jsonBasicAuthResult.success) {
      const severity = jsonBasicAuthResult.details?.httpStatus === 401 ? 'high' : 'medium';
      issues.push({
        type: 'JSON Basic Auth Plugin Issue',
        severity,
        description: jsonBasicAuthResult.error || 'JSON Basic Authentication plugin not working',
        solution: 'Install and activate the JSON Basic Authentication plugin',
        autoFixAvailable: true
      });
    } else {
      recommendations.push('JSON Basic Authentication plugin is working correctly');
    }
  }

  // Analyze CORS
  const corsResult = testResults.find(r => r.method === 'CORS Configuration');
  if (corsResult && !corsResult.success) {
    issues.push({
      type: 'CORS Configuration',
      severity: 'medium',
      description: 'CORS headers may be blocking API access',
      solution: 'Configure CORS headers in WordPress or hosting settings',
      autoFixAvailable: true
    });
  }

  // Analyze security plugins
  const securityResult = testResults.find(r => r.method === 'Security Plugin Test');
  if (securityResult && !securityResult.success) {
    issues.push({
      type: 'Security Plugin Blocking',
      severity: 'medium',
      description: 'Security plugin may be blocking REST API access',
      solution: 'Whitelist REST API endpoints in your security plugin settings',
      autoFixAvailable: false
    });
  }

  return { issues, recommendations };
};
