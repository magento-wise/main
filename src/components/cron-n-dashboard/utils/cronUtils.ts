/**
 * Utility functions for cron expression handling and job management
 */

import { CronJob, CronRun, CronValidationResult } from '../types/cronTypes';
import { toDateOrNull } from '@/utils/dateHelpers';

/**
 * Validates a cron expression
 */
export function validateCronExpression(expression: string): CronValidationResult {
  try {
    const parts = expression.trim().split(/\s+/);
    
    if (parts.length !== 5) {
      return {
        isValid: false,
        error: 'Cron expression must have exactly 5 fields: minute hour day month weekday'
      };
    }

    const [minute, hour, day, month, weekday] = parts;
    
    // Validate each field
    const validations = [
      { field: 'minute', value: minute, min: 0, max: 59 },
      { field: 'hour', value: hour, min: 0, max: 23 },
      { field: 'day', value: day, min: 1, max: 31 },
      { field: 'month', value: month, min: 1, max: 12 },
      { field: 'weekday', value: weekday, min: 0, max: 7 } // 0 and 7 both represent Sunday
    ];

    for (const validation of validations) {
      const fieldValidation = validateCronField(validation.value, validation.min, validation.max);
      if (!fieldValidation.isValid) {
        return {
          isValid: false,
          error: `Invalid ${validation.field}: ${fieldValidation.error}`
        };
      }
    }

    return {
      isValid: true,
      description: generateCronDescription(expression)
    };
  } catch (error) {
    return {
      isValid: false,
      error: error instanceof Error ? error.message : 'Invalid cron expression'
    };
  }
}

/**
 * Validates a single cron field
 */
function validateCronField(field: string, min: number, max: number): { isValid: boolean; error?: string } {
  // Handle wildcard
  if (field === '*' || field === '?') {
    return { isValid: true };
  }

  // Handle step values (*/n)
  if (field.startsWith('*/')) {
    const step = parseInt(field.substring(2));
    if (isNaN(step) || step <= 0 || step > max) {
      return { isValid: false, error: `Invalid step value: ${field}` };
    }
    return { isValid: true };
  }

  // Handle ranges (n-m)
  if (field.includes('-')) {
    const [start, end] = field.split('-').map(n => parseInt(n));
    if (isNaN(start) || isNaN(end) || start < min || end > max || start > end) {
      return { isValid: false, error: `Invalid range: ${field}` };
    }
    return { isValid: true };
  }

  // Handle lists (n,m,o)
  if (field.includes(',')) {
    const values = field.split(',').map(n => parseInt(n));
    for (const val of values) {
      if (isNaN(val) || val < min || val > max) {
        return { isValid: false, error: `Invalid value in list: ${val}` };
      }
    }
    return { isValid: true };
  }

  // Handle single value
  const value = parseInt(field);
  if (isNaN(value) || value < min || value > max) {
    return { isValid: false, error: `Value out of range: ${field}` };
  }

  return { isValid: true };
}

/**
 * Generates human-readable description for cron expression
 */
export function generateCronDescription(expression: string): string {
  const parts = expression.trim().split(/\s+/);
  if (parts.length !== 5) return expression;

  const [minute, hour, day, month, weekday] = parts;
  
  // Common patterns
  const patterns = [
    { pattern: '0 0 * * *', description: 'Daily at midnight' },
    { pattern: '0 */6 * * *', description: 'Every 6 hours' },
    { pattern: '0 2 * * 0', description: 'Weekly on Sunday at 2 AM' },
    { pattern: '*/15 * * * *', description: 'Every 15 minutes' },
    { pattern: '0 9 * * 1-5', description: 'Weekdays at 9 AM' },
    { pattern: '0 0 1 * *', description: 'Monthly on the 1st at midnight' },
    { pattern: '0 0 * * 0', description: 'Weekly on Sunday at midnight' },
    { pattern: '*/30 * * * *', description: 'Every 30 minutes' },
    { pattern: '0 */12 * * *', description: 'Every 12 hours' },
    { pattern: '0 8 * * 1', description: 'Weekly on Monday at 8 AM' },
    { pattern: '* * * * *', description: 'Every minute' }
  ];

  const match = patterns.find(p => p.pattern === expression);
  if (match) return match.description;

  // Build description from parts
  let description = '';
  
  // Minute
  if (minute === '*') {
    description += 'every minute';
  } else if (minute.startsWith('*/')) {
    description += `every ${minute.substring(2)} minutes`;
  } else {
    description += `at minute ${minute}`;
  }

  // Hour
  if (hour !== '*') {
    if (hour.startsWith('*/')) {
      description += ` of every ${hour.substring(2)} hours`;
    } else {
      description += ` of hour ${hour}`;
    }
  }

  // Day
  if (day !== '*') {
    description += ` on day ${day}`;
  }

  // Month
  if (month !== '*') {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                   'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    if (month.includes(',')) {
      const monthList = month.split(',').map(m => months[parseInt(m) - 1]).join(', ');
      description += ` in ${monthList}`;
    } else {
      description += ` in ${months[parseInt(month) - 1]}`;
    }
  }

  // Weekday
  if (weekday !== '*') {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    if (weekday.includes('-')) {
      const [start, end] = weekday.split('-').map(d => parseInt(d));
      description += ` on ${days[start]} through ${days[end]}`;
    } else if (weekday.includes(',')) {
      const dayList = weekday.split(',').map(d => days[parseInt(d)]).join(', ');
      description += ` on ${dayList}`;
    } else {
      description += ` on ${days[parseInt(weekday)]}`;
    }
  }

  return description || expression;
}

/**
 * Calculates the next run time for a cron expression (simplified implementation)
 */
export function calculateNextRun(schedule: string, fromDate: Date = new Date()): Date {
  const nextRun = new Date(fromDate);
  
  // This is a simplified implementation for common patterns
  // In production, you'd use a proper cron parser library like node-cron
  
  if (schedule === '0 0 * * *') {
    // Daily at midnight
    nextRun.setDate(nextRun.getDate() + 1);
    nextRun.setHours(0, 0, 0, 0);
  } else if (schedule === '0 */6 * * *') {
    // Every 6 hours
    const currentHour = nextRun.getHours();
    const nextHour = Math.ceil((currentHour + 1) / 6) * 6;
    if (nextHour >= 24) {
      nextRun.setDate(nextRun.getDate() + 1);
      nextRun.setHours(0, 0, 0, 0);
    } else {
      nextRun.setHours(nextHour, 0, 0, 0);
    }
  } else if (schedule === '*/15 * * * *') {
    // Every 15 minutes
    const currentMinute = nextRun.getMinutes();
    const nextMinute = Math.ceil((currentMinute + 1) / 15) * 15;
    if (nextMinute >= 60) {
      nextRun.setHours(nextRun.getHours() + 1);
      nextRun.setMinutes(0, 0, 0);
    } else {
      nextRun.setMinutes(nextMinute, 0, 0);
    }
  } else if (schedule === '0 2 * * 0') {
    // Weekly on Sunday at 2 AM
    const daysUntilSunday = (7 - nextRun.getDay()) % 7;
    if (daysUntilSunday === 0 && nextRun.getHours() >= 2) {
      nextRun.setDate(nextRun.getDate() + 7);
    } else {
      nextRun.setDate(nextRun.getDate() + daysUntilSunday);
    }
    nextRun.setHours(2, 0, 0, 0);
  } else {
    // Default: add 1 hour for unknown patterns
    nextRun.setHours(nextRun.getHours() + 1);
  }

  return nextRun;
}

/**
 * Filters jobs based on search criteria
 */
export function filterJobs(
  jobs: CronJob[], 
  searchTerm: string, 
  statusFilter: 'all' | 'active' | 'disabled' | 'failed' | 'running'
): CronJob[] {
  return jobs.filter(job => {
    // Search filter
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = 
        job.jobid.toString().includes(searchLower) ||
        job.command.toLowerCase().includes(searchLower) ||
        job.schedule.toLowerCase().includes(searchLower) ||
        (job.database && job.database.toLowerCase().includes(searchLower)) ||
        (job.username && job.username.toLowerCase().includes(searchLower));
      
      if (!matchesSearch) return false;
    }

    // Status filter
    switch (statusFilter) {
      case 'active':
        return job.active;
      case 'disabled':
        return !job.active;
      case 'failed':
        return job.successRate !== undefined && job.successRate < 80;
      case 'running':
        return job.isRunning === true;
      case 'all':
      default:
        return true;
    }
  });
}

/**
 * Sorts jobs based on specified criteria
 */
export function sortJobs(
  jobs: CronJob[], 
  sortBy: 'id' | 'lastRun' | 'nextRun' | 'frequency' | 'status' | 'successRate', 
  sortOrder: 'asc' | 'desc'
): CronJob[] {
  return [...jobs].sort((a, b) => {
    let comparison = 0;

    switch (sortBy) {
      case 'id':
        comparison = a.jobid - b.jobid;
        break;
      case 'lastRun':
        const aLastRun = a.lastRun?.getTime() || 0;
        const bLastRun = b.lastRun?.getTime() || 0;
        comparison = aLastRun - bLastRun;
        break;
      case 'nextRun':
        const aNextRun = a.nextRun?.getTime() || 0;
        const bNextRun = b.nextRun?.getTime() || 0;
        comparison = aNextRun - bNextRun;
        break;
      case 'frequency':
        comparison = a.schedule.localeCompare(b.schedule);
        break;
      case 'status':
        comparison = (a.active ? 1 : 0) - (b.active ? 1 : 0);
        break;
      case 'successRate':
        const aRate = a.successRate || 0;
        const bRate = b.successRate || 0;
        comparison = aRate - bRate;
        break;
      default:
        comparison = 0;
    }

    return sortOrder === 'asc' ? comparison : -comparison;
  });
}

/**
 * Calculates job statistics from run history
 */
export function calculateJobStatistics(runs: CronRun[]): {
  successRate: number;
  averageDuration: number;
  totalRuns: number;
  failedRuns: number;
  lastRun?: Date;
} {
  if (runs.length === 0) {
    return { successRate: 0, averageDuration: 0, totalRuns: 0, failedRuns: 0 };
  }

  const successfulRuns = runs.filter(run => run.success);
  const failedRuns = runs.filter(run => !run.success);
  const successRate = (successfulRuns.length / runs.length) * 100;
  
  const durationsWithValues = runs
    .filter(run => run.duration && run.duration > 0)
    .map(run => run.duration!);
  
  const averageDuration = durationsWithValues.length > 0
    ? durationsWithValues.reduce((sum, duration) => sum + duration, 0) / durationsWithValues.length
    : 0;

  const lastRun = runs.length > 0 && runs[0].started_at 
    ? toDateOrNull(runs[0].started_at)
    : null;

  return {
    successRate: Math.round(successRate * 100) / 100,
    averageDuration: Math.round(averageDuration),
    totalRuns: runs.length,
    failedRuns: failedRuns.length,
    lastRun
  };
}

/**
 * Formats duration in milliseconds to human-readable string
 */
export function formatDuration(milliseconds: number): string {
  if (milliseconds < 1000) {
    return `${milliseconds}ms`;
  }
  
  const seconds = Math.floor(milliseconds / 1000);
  if (seconds < 60) {
    return `${seconds}s`;
  }
  
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  
  if (minutes < 60) {
    return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
  }
  
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  
  return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
}

/**
 * Formats relative time (e.g., "2 minutes ago")
 */
export function formatRelativeTime(date: Date | null): string {
  if (!date) return 'No runs yet';
  
  try {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    
    if (diffMs < 60000) { // Less than 1 minute
      const seconds = Math.floor(diffMs / 1000);
      return `${seconds}s ago`;
    }
    
    if (diffMs < 3600000) { // Less than 1 hour
      const minutes = Math.floor(diffMs / 60000);
      return `${minutes}m ago`;
    }
    
    if (diffMs < 86400000) { // Less than 1 day
      const hours = Math.floor(diffMs / 3600000);
      return `${hours}h ago`;
    }
    
    const days = Math.floor(diffMs / 86400000);
    if (days < 7) {
      return `${days}d ago`;
    }
    
    // For older dates, show absolute date
    return date.toLocaleDateString();
  } catch {
    return 'Invalid date';
  }
}

/**
 * Generates example cron expressions for user guidance
 */
export function getExampleCronExpressions(): Array<{ expression: string; description: string }> {
  return [
    { expression: '0 0 * * *', description: 'Daily at midnight' },
    { expression: '0 9 * * 1-5', description: 'Weekdays at 9 AM' },
    { expression: '*/15 * * * *', description: 'Every 15 minutes' },
    { expression: '0 */6 * * *', description: 'Every 6 hours' },
    { expression: '0 2 * * 0', description: 'Weekly on Sunday at 2 AM' },
    { expression: '0 0 1 * *', description: 'Monthly on the 1st at midnight' },
    { expression: '*/30 * * * *', description: 'Every 30 minutes' },
    { expression: '0 12 * * *', description: 'Daily at noon' },
    { expression: '0 0 * * 1', description: 'Weekly on Monday at midnight' },
    { expression: '0 3 1,15 * *', description: 'Twice monthly (1st and 15th) at 3 AM' }
  ];
}

/**
 * Checks if a cron job should be considered "healthy" based on its metrics
 */
export function isJobHealthy(job: CronJob): boolean {
  // Job is unhealthy if:
  // - It's disabled
  // - Success rate is below 80%
  // - It hasn't run recently (more than 24 hours for daily jobs)
  // - It has been running for too long
  
  if (!job.active) return false;
  
  if (job.successRate !== undefined && job.successRate < 80) return false;
  
  // Check if job hasn't run recently (simplified check)
  if (job.lastRun) {
    const hoursSinceLastRun = (Date.now() - job.lastRun.getTime()) / (1000 * 60 * 60);
    
    // For daily jobs, should run within 25 hours
    if (job.schedule === '0 0 * * *' && hoursSinceLastRun > 25) return false;
    
    // For hourly jobs, should run within 2 hours
    if (job.schedule === '0 * * * *' && hoursSinceLastRun > 2) return false;
    
    // For jobs that run every 15 minutes, should run within 30 minutes
    if (job.schedule === '*/15 * * * *' && hoursSinceLastRun > 0.5) return false;
  }
  
  return true;
}

/**
 * Estimates the frequency of a cron job (runs per day)
 */
export function estimateJobFrequency(schedule: string): number {
  // This is a simplified estimation for common patterns
  const patterns = [
    { pattern: '* * * * *', frequency: 1440 }, // Every minute = 1440 times per day
    { pattern: '*/15 * * * *', frequency: 96 }, // Every 15 minutes = 96 times per day
    { pattern: '*/30 * * * *', frequency: 48 }, // Every 30 minutes = 48 times per day
    { pattern: '0 * * * *', frequency: 24 }, // Every hour = 24 times per day
    { pattern: '0 */6 * * *', frequency: 4 }, // Every 6 hours = 4 times per day
    { pattern: '0 */12 * * *', frequency: 2 }, // Every 12 hours = 2 times per day
    { pattern: '0 0 * * *', frequency: 1 }, // Daily = 1 time per day
    { pattern: '0 0 * * 0', frequency: 1/7 }, // Weekly = 1/7 times per day
    { pattern: '0 0 1 * *', frequency: 1/30 }, // Monthly = 1/30 times per day
  ];

  const match = patterns.find(p => p.pattern === schedule);
  if (match) return match.frequency;

  // Default estimation for unknown patterns
  return 1;
}