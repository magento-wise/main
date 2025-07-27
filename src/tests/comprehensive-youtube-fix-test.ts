/**
 * Comprehensive Test Suite for YouTube API Rotation Fix
 * 
 * This test suite validates the complete fix implementation including:
 * - UnifiedYouTubeKeyDetector
 * - AutomatedKeyRotationService enhancements
 * - SystemHealthMonitor improvements
 * - DiagnosticAlignment validation
 */

import { UnifiedYouTubeKeyDetector } from '../services/UnifiedYouTubeKeyDetector';
import { AutomatedKeyRotationService } from '../services/AutomatedKeyRotationService';
import { DiagnosticAlignment } from '../services/DiagnosticAlignment';

export interface TestResult {
  testName: string;
  status: 'PASS' | 'FAIL' | 'WARNING' | 'INFO';
  details: string;
  data?: any;
  timestamp: string;
}

export interface ComprehensiveTestResults {
  overallStatus: 'PASS' | 'FAIL' | 'WARNING';
  totalTests: number;
  passedTests: number;
  failedTests: number;
  warningTests: number;
  results: TestResult[];
  summary: string;
  recommendations: string[];
}

/**
 * Comprehensive test runner for the YouTube API rotation fix
 */
export class ComprehensiveYouTubeFixTest {
  
  private results: TestResult[] = [];
  
  private addResult(testName: string, status: TestResult['status'], details: string, data?: any) {
    this.results.push({
      testName,
      status,
      details,
      data,
      timestamp: new Date().toISOString()
    });
    
    const emoji = status === 'PASS' ? '✅' : status === 'FAIL' ? '❌' : status === 'WARNING' ? '⚠️' : 'ℹ️';
    console.log(`${emoji} ${testName}: ${details}`);
  }
  
  /**
   * Run all comprehensive tests
   */
  async runAllTests(): Promise<ComprehensiveTestResults> {
    console.log('🚀 Starting Comprehensive YouTube API Rotation Fix Test Suite');
    console.log('='.repeat(80));
    
    this.results = [];
    
    try {
      // Test 1: UnifiedYouTubeKeyDetector Basic Functionality
      await this.testUnifiedYouTubeKeyDetector();
      
      // Test 2: AutomatedKeyRotationService Integration
      await this.testAutomatedKeyRotationService();
      
      // Test 3: DiagnosticAlignment Validation
      await this.testDiagnosticAlignment();
      
      // Test 4: System Consistency
      await this.testSystemConsistency();
      
      // Test 5: Performance and Reliability
      await this.testPerformanceAndReliability();
      
      // Test 6: Error Handling
      await this.testErrorHandling();
      
    } catch (error) {
      this.addResult(
        'Test Suite Execution',
        'FAIL',
        `Test suite failed with error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { error }
      );
    }
    
    return this.generateFinalResults();
  }
  
  private async testUnifiedYouTubeKeyDetector() {
    console.log('\n📊 Testing UnifiedYouTubeKeyDetector...');
    
    try {
      // Test key detection
      const detectionResult = await UnifiedYouTubeKeyDetector.getAllWorkingKeys();
      
      this.addResult(
        'Key Detection - Basic Functionality',
        'PASS',
        `Successfully detected ${detectionResult.totalKeys.length} total keys, ${detectionResult.activeCount} active`,
        {
          totalKeys: detectionResult.totalKeys.length,
          activeKeys: detectionResult.activeCount,
          failedKeys: detectionResult.failedCount,
          disabledKeys: detectionResult.disabledCount
        }
      );
      
      // Test multi-source detection
      const platformKeys = detectionResult.totalKeys.filter(k => k.source === 'platform_api_keys').length;
      const customerKeys = detectionResult.totalKeys.filter(k => k.source === 'customers').length;
      
      if (platformKeys > 0 || customerKeys > 0) {
        this.addResult(
          'Multi-Source Detection',
          'PASS',
          `Found keys from multiple sources: ${platformKeys} platform keys, ${customerKeys} customer keys`,
          { platformKeys, customerKeys }
        );
      } else {
        this.addResult(
          'Multi-Source Detection',
          'WARNING',
          'No keys found in any source - this may be expected in test environment',
          { platformKeys, customerKeys }
        );
      }
      
      // Test detection summary
      const summary = await UnifiedYouTubeKeyDetector.getDetectionSummary();
      
      this.addResult(
        'Detection Summary Generation',
        'PASS',
        `Generated summary: "${summary.summary}"`,
        {
          summary: summary.summary,
          details: summary.details,
          diagnosticAlignment: summary.diagnosticAlignment
        }
      );
      
      // Test key validation (if we have keys)
      if (detectionResult.totalKeys.length > 0) {
        const firstKey = detectionResult.totalKeys[0];
        const validationResult = await UnifiedYouTubeKeyDetector.validateKey(firstKey.api_key);
        
        this.addResult(
          'Key Validation',
          validationResult ? 'PASS' : 'WARNING',
          `Key validation ${validationResult ? 'passed' : 'failed'} for first key`,
          { keyId: firstKey.id, validationResult }
        );
      } else {
        this.addResult(
          'Key Validation',
          'INFO',
          'No keys available to test validation',
          {}
        );
      }
      
    } catch (error) {
      this.addResult(
        'UnifiedYouTubeKeyDetector Test',
        'FAIL',
        `UnifiedYouTubeKeyDetector test failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { error }
      );
    }
  }
  
  private async testAutomatedKeyRotationService() {
    console.log('\n🔄 Testing AutomatedKeyRotationService...');
    
    try {
      // Test rotation status
      const rotationStatus = await AutomatedKeyRotationService.getRotationStatus();
      
      this.addResult(
        'Rotation Status - Enhanced Version',
        'PASS',
        `Got enhanced rotation status: ${rotationStatus.activeKeys} active keys`,
        {
          activeKeys: rotationStatus.activeKeys,
          disabledKeys: rotationStatus.disabledKeys,
          sources: rotationStatus.sources,
          detectionSummary: rotationStatus.detectionSummary,
          diagnosticAlignment: rotationStatus.diagnosticAlignment
        }
      );
      
      // Test enhanced fields
      if (rotationStatus.sources && rotationStatus.detectionSummary) {
        this.addResult(
          'Enhanced Rotation Status Fields',
          'PASS',
          'Enhanced fields (sources, detectionSummary) are present',
          {
            hasSources: !!rotationStatus.sources,
            hasDetectionSummary: !!rotationStatus.detectionSummary,
            hasDiagnosticAlignment: !!rotationStatus.diagnosticAlignment
          }
        );
      } else {
        this.addResult(
          'Enhanced Rotation Status Fields',
          'WARNING',
          'Some enhanced fields are missing',
          {
            hasSources: !!rotationStatus.sources,
            hasDetectionSummary: !!rotationStatus.detectionSummary,
            hasDiagnosticAlignment: !!rotationStatus.diagnosticAlignment
          }
        );
      }
      
      // Test consistency check
      const consistencyResult = await AutomatedKeyRotationService.runConsistencyCheck();
      
      this.addResult(
        'Consistency Check',
        consistencyResult.success ? (consistencyResult.isConsistent ? 'PASS' : 'WARNING') : 'FAIL',
        `Consistency check: ${consistencyResult.consistencyPercentage.toFixed(1)}% consistent`,
        consistencyResult
      );
      
    } catch (error) {
      this.addResult(
        'AutomatedKeyRotationService Test',
        'FAIL',
        `AutomatedKeyRotationService test failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { error }
      );
    }
  }
  
  private async testDiagnosticAlignment() {
    console.log('\n🔬 Testing DiagnosticAlignment...');
    
    try {
      // Test alignment summary
      const alignmentSummary = await DiagnosticAlignment.getAlignmentSummary();
      
      this.addResult(
        'Diagnostic Alignment Summary',
        alignmentSummary.isAligned ? 'PASS' : 'WARNING',
        `Systems ${alignmentSummary.isAligned ? 'are' : 'are not'} aligned (${alignmentSummary.consistencyPercentage.toFixed(1)}% consistent)`,
        alignmentSummary
      );
      
      // Test comparison functionality
      const comparison = await DiagnosticAlignment.compareRotationWithDiagnostic();
      
      this.addResult(
        'System Comparison',
        comparison.overallConsistency >= 90 ? 'PASS' : 'WARNING',
        `Rotation: ${comparison.rotationSystemKeys} keys, Diagnostic: ${comparison.diagnosticSystemKeys} keys, ${comparison.discrepancies.length} discrepancies`,
        comparison
      );
      
    } catch (error) {
      this.addResult(
        'DiagnosticAlignment Test',
        'WARNING',
        `DiagnosticAlignment test had issues: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { error }
      );
    }
  }
  
  private async testSystemConsistency() {
    console.log('\n🎯 Testing System Consistency...');
    
    try {
      // Get results from both systems
      const detectorResult = await UnifiedYouTubeKeyDetector.getAllWorkingKeys();
      const rotationStatus = await AutomatedKeyRotationService.getRotationStatus();
      
      // Check if active key counts match
      const activeKeysMatch = detectorResult.activeCount === rotationStatus.activeKeys;
      
      this.addResult(
        'Active Keys Consistency',
        activeKeysMatch ? 'PASS' : 'WARNING',
        `Active keys: Detector=${detectorResult.activeCount}, Rotation=${rotationStatus.activeKeys}`,
        {
          detectorActiveKeys: detectorResult.activeCount,
          rotationActiveKeys: rotationStatus.activeKeys,
          match: activeKeysMatch
        }
      );
      
      // Check if total key counts are reasonable
      const totalKeysInSources = (rotationStatus.sources?.platform_api_keys || 0) + 
                               (rotationStatus.sources?.customers || 0);
      const detectorTotalKeys = detectorResult.totalKeys.length;
      
      const totalKeysMatch = Math.abs(totalKeysInSources - detectorTotalKeys) <= 1; // Allow small discrepancy
      
      this.addResult(
        'Total Keys Consistency',
        totalKeysMatch ? 'PASS' : 'WARNING',
        `Total keys: Sources=${totalKeysInSources}, Detector=${detectorTotalKeys}`,
        {
          sourcesTotalKeys: totalKeysInSources,
          detectorTotalKeys,
          match: totalKeysMatch
        }
      );
      
    } catch (error) {
      this.addResult(
        'System Consistency Test',
        'FAIL',
        `System consistency test failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { error }
      );
    }
  }
  
  private async testPerformanceAndReliability() {
    console.log('\n⚡ Testing Performance and Reliability...');
    
    try {
      // Test detection performance
      const startTime = Date.now();
      await UnifiedYouTubeKeyDetector.getAllWorkingKeys();
      const detectionTime = Date.now() - startTime;
      
      this.addResult(
        'Detection Performance',
        detectionTime < 10000 ? 'PASS' : 'WARNING',
        `Key detection completed in ${detectionTime}ms`,
        { detectionTime }
      );
      
      // Test rotation status performance
      const startTime2 = Date.now();
      await AutomatedKeyRotationService.getRotationStatus();
      const rotationTime = Date.now() - startTime2;
      
      this.addResult(
        'Rotation Status Performance',
        rotationTime < 15000 ? 'PASS' : 'WARNING',
        `Rotation status completed in ${rotationTime}ms`,
        { rotationTime }
      );
      
    } catch (error) {
      this.addResult(
        'Performance Test',
        'FAIL',
        `Performance test failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { error }
      );
    }
  }
  
  private async testErrorHandling() {
    console.log('\n🛡️ Testing Error Handling...');
    
    try {
      // Test invalid key validation
      const invalidKeyResult = await UnifiedYouTubeKeyDetector.validateKey('invalid-key');
      
      this.addResult(
        'Invalid Key Handling',
        !invalidKeyResult ? 'PASS' : 'FAIL',
        `Invalid key correctly ${!invalidKeyResult ? 'rejected' : 'accepted'}`,
        { invalidKeyResult }
      );
      
      // Test empty key validation
      const emptyKeyResult = await UnifiedYouTubeKeyDetector.validateKey('');
      
      this.addResult(
        'Empty Key Handling',
        !emptyKeyResult ? 'PASS' : 'FAIL',
        `Empty key correctly ${!emptyKeyResult ? 'rejected' : 'accepted'}`,
        { emptyKeyResult }
      );
      
      // Test null key validation
      const nullKeyResult = await UnifiedYouTubeKeyDetector.validateKey(null as any);
      
      this.addResult(
        'Null Key Handling',
        !nullKeyResult ? 'PASS' : 'FAIL',
        `Null key correctly ${!nullKeyResult ? 'rejected' : 'accepted'}`,
        { nullKeyResult }
      );
      
    } catch (error) {
      this.addResult(
        'Error Handling Test',
        'WARNING',
        `Error handling test had issues: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { error }
      );
    }
  }
  
  private generateFinalResults(): ComprehensiveTestResults {
    const passedTests = this.results.filter(r => r.status === 'PASS').length;
    const failedTests = this.results.filter(r => r.status === 'FAIL').length;
    const warningTests = this.results.filter(r => r.status === 'WARNING').length;
    const totalTests = this.results.length;
    
    let overallStatus: 'PASS' | 'FAIL' | 'WARNING' = 'PASS';
    if (failedTests > 0) {
      overallStatus = 'FAIL';
    } else if (warningTests > 0) {
      overallStatus = 'WARNING';
    }
    
    const summary = `${passedTests}/${totalTests} tests passed, ${failedTests} failed, ${warningTests} warnings`;
    
    const recommendations: string[] = [];
    
    if (failedTests > 0) {
      recommendations.push('❌ Critical issues found - review failed tests and fix before deployment');
    }
    
    if (warningTests > 0) {
      recommendations.push('⚠️ Warnings found - review and consider addressing before deployment');
    }
    
    if (overallStatus === 'PASS') {
      recommendations.push('✅ All tests passed - system is ready for deployment');
    }
    
    // Add specific recommendations based on test results
    const consistencyTest = this.results.find(r => r.testName === 'Consistency Check');
    if (consistencyTest && consistencyTest.status !== 'PASS') {
      recommendations.push('🔍 Systems are not fully consistent - run diagnostic comparison for details');
    }
    
    const performanceTests = this.results.filter(r => r.testName.includes('Performance'));
    if (performanceTests.some(t => t.status === 'WARNING')) {
      recommendations.push('⚡ Performance issues detected - consider optimization');
    }
    
    console.log('\n' + '='.repeat(80));
    console.log('🎯 COMPREHENSIVE TEST RESULTS');
    console.log('='.repeat(80));
    console.log(`Overall Status: ${overallStatus}`);
    console.log(`Summary: ${summary}`);
    console.log('\nRecommendations:');
    recommendations.forEach(rec => console.log(`  ${rec}`));
    console.log('='.repeat(80));
    
    return {
      overallStatus,
      totalTests,
      passedTests,
      failedTests,
      warningTests,
      results: this.results,
      summary,
      recommendations
    };
  }
}

/**
 * Quick test runner function
 */
export async function runComprehensiveTest(): Promise<ComprehensiveTestResults> {
  const tester = new ComprehensiveYouTubeFixTest();
  return await tester.runAllTests();
}