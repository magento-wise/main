
import { AuthValidationResult } from '../types';

interface Issue {
  type: string;
  severity: 'low' | 'medium' | 'high';
  description: string;
  solution: string;
  autoFixAvailable: boolean;
}

interface AnalysisResult {
  issues: Issue[];
  recommendations: string[];
}

export function analyzeResults(testResults: AuthValidationResult[]): AnalysisResult {
  const issues: Issue[] = [];
  const recommendations: string[] = [];

  testResults.forEach(result => {
    if (!result.success) {
      if (result.method.includes('Connectivity')) {
        issues.push({
          type: 'Connectivity Issue',
          severity: 'high',
          description: result.error || 'Cannot connect to WordPress site',
          solution: 'Check if WordPress site is accessible and CORS is enabled',
          autoFixAvailable: false
        });
      } else if (result.method.includes('Authentication')) {
        issues.push({
          type: 'Authentication Issue',
          severity: 'high',
          description: result.error || 'Authentication failed',
          solution: 'Verify credentials and ensure JSON Basic Auth plugin is installed',
          autoFixAvailable: false
        });
      } else if (result.method.includes('REST API')) {
        issues.push({
          type: 'API Issue',
          severity: 'medium',
          description: result.error || 'REST API not available',
          solution: 'Enable WordPress REST API',
          autoFixAvailable: false
        });
      }
    } else {
      recommendations.push(`✓ ${result.method} working correctly`);
    }
  });

  if (issues.length === 0) {
    recommendations.push('All tests passed successfully!');
  }

  return { issues, recommendations };
}
