/**
 * Prompt System Monitor
 * Tracks and alerts when hardcoded prompts are detected
 */

import { detectHardcodedPrompt } from './enforcer';

export class PromptSystemMonitor {
  private static violations: Array<{
    timestamp: string;
    location: string;
    prompt: string;
    confidence: number;
    patterns: string[];
  }> = [];

  /**
   * Monitor prompt usage and alert on violations
   */
  static monitorPromptUsage(
    prompt: string,
    location: string,
    context?: any
  ): {
    isViolation: boolean;
    alertLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    message: string;
  } {
    const detection = detectHardcodedPrompt(prompt);
    
    if (detection.isHardcoded) {
      const violation = {
        timestamp: new Date().toISOString(),
        location,
        prompt: prompt.substring(0, 200) + '...', // Truncate for logging
        confidence: detection.confidence,
        patterns: detection.detectedPatterns
      };

      this.violations.push(violation);
      
      // Determine alert level
      let alertLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
      if (detection.confidence >= 90) alertLevel = 'CRITICAL';
      else if (detection.confidence >= 70) alertLevel = 'HIGH';
      else if (detection.confidence >= 50) alertLevel = 'MEDIUM';
      else alertLevel = 'LOW';

      const message = `🚨 HARDCODED PROMPT DETECTED at ${location} (${detection.confidence}% confidence)`;
      
      console.error(message, violation);
      
      // In production, send alert to monitoring service
      this.sendAlert(alertLevel, violation);
      
      return {
        isViolation: true,
        alertLevel,
        message
      };
    }

    return {
      isViolation: false,
      alertLevel: 'LOW',
      message: '✅ Hierarchical prompt system in use'
    };
  }

  /**
   * Get violation statistics
   */
  static getViolationStats(): {
    totalViolations: number;
    recentViolations: number;
    topLocations: Array<{ location: string; count: number }>;
    averageConfidence: number;
  } {
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    
    const recentViolations = this.violations.filter(
      v => new Date(v.timestamp) > oneHourAgo
    );

    // Count violations by location
    const locationCounts = this.violations.reduce((acc, v) => {
      acc[v.location] = (acc[v.location] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const topLocations = Object.entries(locationCounts)
      .map(([location, count]) => ({ location, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const averageConfidence = this.violations.length > 0
      ? this.violations.reduce((sum, v) => sum + v.confidence, 0) / this.violations.length
      : 0;

    return {
      totalViolations: this.violations.length,
      recentViolations: recentViolations.length,
      topLocations,
      averageConfidence
    };
  }

  /**
   * Clear violation history
   */
  static clearViolations(): void {
    this.violations = [];
    console.log('🧹 Prompt violation history cleared');
  }

  /**
   * Send alert to monitoring service
   */
  private static sendAlert(
    level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL',
    violation: any
  ): void {
    // In production, integrate with your monitoring service
    // For now, just log to console with different levels
    
    const alertMessage = {
      level,
      service: 'PromptSystemMonitor',
      message: 'Hardcoded prompt detected',
      violation,
      timestamp: new Date().toISOString()
    };

    switch (level) {
      case 'CRITICAL':
        console.error('🚨 CRITICAL ALERT:', alertMessage);
        break;
      case 'HIGH':
        console.warn('⚠️ HIGH ALERT:', alertMessage);
        break;
      case 'MEDIUM':
        console.warn('⚠️ MEDIUM ALERT:', alertMessage);
        break;
      case 'LOW':
        console.info('ℹ️ LOW ALERT:', alertMessage);
        break;
    }
  }

  /**
   * Create monitoring dashboard data
   */
  static getDashboardData(): {
    status: 'HEALTHY' | 'WARNING' | 'CRITICAL';
    stats: ReturnType<typeof PromptSystemMonitor.getViolationStats>;
    recentAlerts: Array<{
      timestamp: string;
      level: string;
      location: string;
      confidence: number;
    }>;
  } {
    const stats = this.getViolationStats();
    
    let status: 'HEALTHY' | 'WARNING' | 'CRITICAL';
    if (stats.recentViolations === 0) status = 'HEALTHY';
    else if (stats.recentViolations < 5) status = 'WARNING';
    else status = 'CRITICAL';

    const recentAlerts = this.violations
      .slice(-10)
      .map(v => ({
        timestamp: v.timestamp,
        level: v.confidence >= 70 ? 'HIGH' : v.confidence >= 50 ? 'MEDIUM' : 'LOW',
        location: v.location,
        confidence: v.confidence
      }));

    return {
      status,
      stats,
      recentAlerts
    };
  }
}

/**
 * Convenience function to monitor prompt usage
 */
export function monitorPromptUsage(prompt: string, location: string, context?: any) {
  return PromptSystemMonitor.monitorPromptUsage(prompt, location, context);
}

/**
 * Convenience function to get monitoring stats
 */
export function getPromptMonitoringStats() {
  return PromptSystemMonitor.getViolationStats();
}