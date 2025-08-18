/**
 * Memory Leak Detection Utilities
 * Development tools for detecting and preventing memory leaks
 */

import { MemoryLeakDetector } from './memoryManagement';

export interface MemoryLeakReport {
  timestamp: Date;
  totalManagers: number;
  totalTimers: number;
  totalSubscriptions: number;
  suspiciousManagers: Array<{
    timers: number;
    subscriptions: number;
    details: any;
  }>;
  recommendations: string[];
}

export class MemoryLeakAnalyzer {
  private static instance: MemoryLeakAnalyzer | null = null;
  private detector: MemoryLeakDetector;
  private reports: MemoryLeakReport[] = [];
  private maxReports = 50;

  private constructor() {
    this.detector = MemoryLeakDetector.getInstance();
  }

  static getInstance(): MemoryLeakAnalyzer {
    if (!MemoryLeakAnalyzer.instance) {
      MemoryLeakAnalyzer.instance = new MemoryLeakAnalyzer();
    }
    return MemoryLeakAnalyzer.instance;
  }

  /**
   * Generate a comprehensive memory leak report
   */
  generateReport(): MemoryLeakReport {
    const stats = this.detector.getGlobalStats();
    const timestamp = new Date();

    // Identify suspicious managers (high resource usage)
    const suspiciousManagers = stats.details.filter(detail => 
      detail.timers > 5 || detail.subscriptions > 3
    );

    // Generate recommendations
    const recommendations: string[] = [];
    
    if (stats.totalTimers > 20) {
      recommendations.push('High number of active timers detected. Consider consolidating or optimizing refresh intervals.');
    }
    
    if (stats.totalSubscriptions > 10) {
      recommendations.push('High number of active subscriptions detected. Ensure proper cleanup in useEffect hooks.');
    }
    
    if (suspiciousManagers.length > 0) {
      recommendations.push(`${suspiciousManagers.length} components with high resource usage detected. Review component lifecycle management.`);
    }
    
    if (stats.activeManagers > 15) {
      recommendations.push('High number of active memory managers. This might indicate components not unmounting properly.');
    }

    // Add performance recommendations
    if (stats.totalTimers > 10) {
      recommendations.push('Consider using smart refresh intervals that adjust based on system activity.');
    }

    const report: MemoryLeakReport = {
      timestamp,
      totalManagers: stats.activeManagers,
      totalTimers: stats.totalTimers,
      totalSubscriptions: stats.totalSubscriptions,
      suspiciousManagers,
      recommendations
    };

    // Store report (keep only recent reports)
    this.reports.push(report);
    if (this.reports.length > this.maxReports) {
      this.reports.shift();
    }

    return report;
  }

  /**
   * Get trend analysis from historical reports
   */
  getTrendAnalysis(): {
    trend: 'improving' | 'stable' | 'degrading';
    averageTimers: number;
    averageSubscriptions: number;
    peakUsage: {
      timers: number;
      subscriptions: number;
      timestamp: Date;
    };
  } {
    if (this.reports.length < 2) {
      return {
        trend: 'stable',
        averageTimers: 0,
        averageSubscriptions: 0,
        peakUsage: { timers: 0, subscriptions: 0, timestamp: new Date() }
      };
    }

    const recentReports = this.reports.slice(-10); // Last 10 reports
    const averageTimers = recentReports.reduce((sum, r) => sum + r.totalTimers, 0) / recentReports.length;
    const averageSubscriptions = recentReports.reduce((sum, r) => sum + r.totalSubscriptions, 0) / recentReports.length;

    // Find peak usage
    const peakReport = this.reports.reduce((peak, current) => 
      (current.totalTimers + current.totalSubscriptions) > (peak.totalTimers + peak.totalSubscriptions) 
        ? current 
        : peak
    );

    // Determine trend
    const firstHalf = recentReports.slice(0, Math.floor(recentReports.length / 2));
    const secondHalf = recentReports.slice(Math.floor(recentReports.length / 2));
    
    const firstHalfAvg = firstHalf.reduce((sum, r) => sum + r.totalTimers + r.totalSubscriptions, 0) / firstHalf.length;
    const secondHalfAvg = secondHalf.reduce((sum, r) => sum + r.totalTimers + r.totalSubscriptions, 0) / secondHalf.length;

    let trend: 'improving' | 'stable' | 'degrading' = 'stable';
    const difference = secondHalfAvg - firstHalfAvg;
    
    if (difference > 2) {
      trend = 'degrading';
    } else if (difference < -2) {
      trend = 'improving';
    }

    return {
      trend,
      averageTimers,
      averageSubscriptions,
      peakUsage: {
        timers: peakReport.totalTimers,
        subscriptions: peakReport.totalSubscriptions,
        timestamp: peakReport.timestamp
      }
    };
  }

  /**
   * Get recent reports
   */
  getRecentReports(count: number = 10): MemoryLeakReport[] {
    return this.reports.slice(-count);
  }

  /**
   * Clear all stored reports
   */
  clearReports(): void {
    this.reports = [];
  }

  /**
   * Log a formatted report to console (development only)
   */
  logReport(report?: MemoryLeakReport): void {
    if (process.env.NODE_ENV !== 'development') return;

    const currentReport = report || this.generateReport();
    
    console.group('🔍 Memory Leak Analysis Report');
    console.log('📊 Resource Usage:', {
      managers: currentReport.totalManagers,
      timers: currentReport.totalTimers,
      subscriptions: currentReport.totalSubscriptions
    });

    if (currentReport.suspiciousManagers.length > 0) {
      console.warn('⚠️ Suspicious Components:', currentReport.suspiciousManagers);
    }

    if (currentReport.recommendations.length > 0) {
      console.log('💡 Recommendations:');
      currentReport.recommendations.forEach(rec => console.log(`  • ${rec}`));
    }

    const trend = this.getTrendAnalysis();
    console.log('📈 Trend Analysis:', {
      trend: trend.trend,
      averageTimers: Math.round(trend.averageTimers * 100) / 100,
      averageSubscriptions: Math.round(trend.averageSubscriptions * 100) / 100
    });

    console.groupEnd();
  }

  /**
   * Start periodic monitoring (development only)
   */
  startMonitoring(intervalMs: number = 60000): () => void {
    if (process.env.NODE_ENV !== 'development') {
      return () => {};
    }

    console.log('🔍 Starting memory leak monitoring...');
    
    const intervalId = setInterval(() => {
      const report = this.generateReport();
      
      // Only log if there are potential issues
      if (report.recommendations.length > 0 || report.suspiciousManagers.length > 0) {
        this.logReport(report);
      }
    }, intervalMs);

    return () => {
      clearInterval(intervalId);
      console.log('🔍 Stopped memory leak monitoring');
    };
  }
}

/**
 * Development utility for manual memory leak checking
 */
export const checkMemoryLeaks = (): MemoryLeakReport => {
  const analyzer = MemoryLeakAnalyzer.getInstance();
  const report = analyzer.generateReport();
  analyzer.logReport(report);
  return report;
};

/**
 * Development utility for starting automatic monitoring
 */
export const startMemoryMonitoring = (intervalMs: number = 60000): (() => void) => {
  const analyzer = MemoryLeakAnalyzer.getInstance();
  return analyzer.startMonitoring(intervalMs);
};

/**
 * Hook for accessing memory leak detection in components
 */
import { useState, useEffect } from 'react';

export const useMemoryLeakMonitoring = (enabled: boolean = process.env.NODE_ENV === 'development') => {
  const [currentReport, setCurrentReport] = useState<MemoryLeakReport | null>(null);
  const [isMonitoring, setIsMonitoring] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    const analyzer = MemoryLeakAnalyzer.getInstance();
    
    // Generate initial report
    setCurrentReport(analyzer.generateReport());

    // Start monitoring
    setIsMonitoring(true);
    const stopMonitoring = analyzer.startMonitoring(30000); // Check every 30 seconds

    // Update report periodically
    const updateInterval = setInterval(() => {
      setCurrentReport(analyzer.generateReport());
    }, 30000);

    return () => {
      stopMonitoring();
      clearInterval(updateInterval);
      setIsMonitoring(false);
    };
  }, [enabled]);

  const generateReport = () => {
    const analyzer = MemoryLeakAnalyzer.getInstance();
    const report = analyzer.generateReport();
    setCurrentReport(report);
    return report;
  };

  const getTrendAnalysis = () => {
    const analyzer = MemoryLeakAnalyzer.getInstance();
    return analyzer.getTrendAnalysis();
  };

  return {
    currentReport,
    isMonitoring,
    generateReport,
    getTrendAnalysis,
    checkMemoryLeaks: () => checkMemoryLeaks()
  };
};

// Global memory monitoring for development
if (process.env.NODE_ENV === 'development') {
  // Auto-start monitoring when module loads
  let globalMonitoringStop: (() => void) | null = null;
  
  // Start monitoring after a delay to allow app initialization
  setTimeout(() => {
    globalMonitoringStop = startMemoryMonitoring(120000); // Check every 2 minutes
  }, 10000);

  // Expose utilities globally for debugging
  (window as any).memoryLeakUtils = {
    check: checkMemoryLeaks,
    startMonitoring,
    stopGlobalMonitoring: () => {
      if (globalMonitoringStop) {
        globalMonitoringStop();
        globalMonitoringStop = null;
      }
    }
  };
}