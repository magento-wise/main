/**
 * Centralized status utilities to eliminate duplicacy across the codebase
 */

import { CheckCircle, Clock, AlertCircle, XCircle, Play, Pause, Stop, Loader2, Eye, EyeOff } from 'lucide-react';

/**
 * Common status types used across the application
 */
export type StatusType = 
  | 'success' | 'error' | 'warning' | 'info' 
  | 'pending' | 'processing' | 'completed' | 'failed'
  | 'active' | 'inactive' | 'draft' | 'published'
  | 'approved' | 'rejected' | 'queued' | 'running'
  | 'stopped' | 'paused' | 'online' | 'offline';

/**
 * Get color for a given status
 * @param status - Status type
 * @returns CSS color class or hex color
 */
export const getStatusColor = (status: StatusType): string => {
  switch (status) {
    case 'success':
    case 'completed':
    case 'approved':
    case 'published':
    case 'active':
    case 'online':
      return 'text-green-500';
    case 'error':
    case 'failed':
    case 'rejected':
    case 'offline':
      return 'text-red-500';
    case 'warning':
    case 'pending':
    case 'draft':
    case 'queued':
      return 'text-yellow-500';
    case 'info':
    case 'processing':
    case 'running':
      return 'text-blue-500';
    case 'paused':
    case 'stopped':
    case 'inactive':
      return 'text-gray-500';
    default:
      return 'text-gray-400';
  }
};

/**
 * Get background color for a given status
 * @param status - Status type
 * @returns CSS background color class
 */
export const getStatusBgColor = (status: StatusType): string => {
  switch (status) {
    case 'success':
    case 'completed':
    case 'approved':
    case 'published':
    case 'active':
    case 'online':
      return 'bg-green-100 dark:bg-green-900/20';
    case 'error':
    case 'failed':
    case 'rejected':
    case 'offline':
      return 'bg-red-100 dark:bg-red-900/20';
    case 'warning':
    case 'pending':
    case 'draft':
    case 'queued':
      return 'bg-yellow-100 dark:bg-yellow-900/20';
    case 'info':
    case 'processing':
    case 'running':
      return 'bg-blue-100 dark:bg-blue-900/20';
    case 'paused':
    case 'stopped':
    case 'inactive':
      return 'bg-gray-100 dark:bg-gray-900/20';
    default:
      return 'bg-gray-100 dark:bg-gray-900/20';
  }
};

/**
 * Get border color for a given status
 * @param status - Status type
 * @returns CSS border color class
 */
export const getStatusBorderColor = (status: StatusType): string => {
  switch (status) {
    case 'success':
    case 'completed':
    case 'approved':
    case 'published':
    case 'active':
    case 'online':
      return 'border-green-200 dark:border-green-800';
    case 'error':
    case 'failed':
    case 'rejected':
    case 'offline':
      return 'border-red-200 dark:border-red-800';
    case 'warning':
    case 'pending':
    case 'draft':
    case 'queued':
      return 'border-yellow-200 dark:border-yellow-800';
    case 'info':
    case 'processing':
    case 'running':
      return 'border-blue-200 dark:border-blue-800';
    case 'paused':
    case 'stopped':
    case 'inactive':
      return 'border-gray-200 dark:border-gray-800';
    default:
      return 'border-gray-200 dark:border-gray-800';
  }
};

/**
 * Get icon for a given status
 * @param status - Status type
 * @returns Lucide React icon component
 */
export const getStatusIcon = (status: StatusType) => {
  switch (status) {
    case 'success':
    case 'completed':
    case 'approved':
    case 'published':
    case 'active':
    case 'online':
      return CheckCircle;
    case 'error':
    case 'failed':
    case 'rejected':
    case 'offline':
      return XCircle;
    case 'warning':
    case 'pending':
    case 'draft':
    case 'queued':
      return Clock;
    case 'info':
    case 'processing':
    case 'running':
      return Loader2;
    case 'paused':
      return Pause;
    case 'stopped':
      return Stop;
    case 'inactive':
      return EyeOff;
    default:
      return AlertCircle;
  }
};

/**
 * Get status badge variant for shadcn/ui Badge component
 * @param status - Status type
 * @returns Badge variant
 */
export const getStatusBadgeVariant = (status: StatusType): 'default' | 'secondary' | 'destructive' | 'outline' => {
  switch (status) {
    case 'success':
    case 'completed':
    case 'approved':
    case 'published':
    case 'active':
    case 'online':
      return 'default';
    case 'error':
    case 'failed':
    case 'rejected':
    case 'offline':
      return 'destructive';
    case 'warning':
    case 'pending':
    case 'draft':
    case 'queued':
      return 'secondary';
    case 'info':
    case 'processing':
    case 'running':
      return 'outline';
    case 'paused':
    case 'stopped':
    case 'inactive':
      return 'secondary';
    default:
      return 'outline';
  }
};

/**
 * Get urgency color for queue items
 * @param urgency - Urgency level (1-5)
 * @returns CSS color class
 */
export const getUrgencyColor = (urgency: number): string => {
  if (urgency >= 5) return 'text-red-500';
  if (urgency >= 4) return 'text-orange-500';
  if (urgency >= 3) return 'text-yellow-500';
  if (urgency >= 2) return 'text-blue-500';
  return 'text-gray-500';
};

/**
 * Get progress color based on percentage
 * @param percentage - Progress percentage (0-100)
 * @returns CSS color class
 */
export const getProgressColor = (percentage: number): string => {
  if (percentage >= 80) return 'text-green-500';
  if (percentage >= 60) return 'text-blue-500';
  if (percentage >= 40) return 'text-yellow-500';
  if (percentage >= 20) return 'text-orange-500';
  return 'text-red-500';
};

/**
 * Get usage color based on usage percentage
 * @param used - Used amount
 * @param total - Total amount
 * @returns CSS color class
 */
export const getUsageColor = (used: number, total: number): string => {
  const percentage = (used / total) * 100;
  if (percentage >= 90) return 'text-red-500';
  if (percentage >= 75) return 'text-orange-500';
  if (percentage >= 50) return 'text-yellow-500';
  return 'text-green-500';
};

/**
 * Get activity score color
 * @param score - Activity score (0-100)
 * @returns CSS color class
 */
export const getActivityScore = (score: number): string => {
  if (score >= 80) return 'text-green-500';
  if (score >= 60) return 'text-blue-500';
  if (score >= 40) return 'text-yellow-500';
  if (score >= 20) return 'text-orange-500';
  return 'text-red-500';
};

/**
 * Get engagement score color
 * @param score - Engagement score (0-100)
 * @returns CSS color class
 */
export const getEngagementScore = (score: number): string => {
  if (score >= 80) return 'text-green-500';
  if (score >= 60) return 'text-blue-500';
  if (score >= 40) return 'text-yellow-500';
  if (score >= 20) return 'text-orange-500';
  return 'text-red-500';
};

/**
 * Get quality score color
 * @param score - Quality score (0-100)
 * @returns CSS color class
 */
export const getQualityScore = (score: number): string => {
  if (score >= 90) return 'text-green-500';
  if (score >= 75) return 'text-blue-500';
  if (score >= 60) return 'text-yellow-500';
  if (score >= 40) return 'text-orange-500';
  return 'text-red-500';
};

/**
 * Get priority badge color
 * @param priority - Priority level
 * @returns CSS color class
 */
export const getPriorityBadge = (priority: string): string => {
  switch (priority.toLowerCase()) {
    case 'high':
    case 'critical':
      return 'text-red-500 bg-red-100 dark:bg-red-900/20';
    case 'medium':
    case 'normal':
      return 'text-yellow-500 bg-yellow-100 dark:bg-yellow-900/20';
    case 'low':
      return 'text-green-500 bg-green-100 dark:bg-green-900/20';
    default:
      return 'text-gray-500 bg-gray-100 dark:bg-gray-900/20';
  }
};

/**
 * Get status badge color
 * @param status - Status string
 * @returns CSS color class
 */
export const getStatusBadge = (status: string): string => {
  const statusType = status.toLowerCase() as StatusType;
  return getStatusColor(statusType);
};

/**
 * Get health badge variant (alias for getStatusBadgeVariant)
 * @param status - Status type
 * @returns Badge variant
 */
export const getHealthBadgeVariant = (status: StatusType): 'default' | 'secondary' | 'destructive' | 'outline' => {
  return getStatusBadgeVariant(status);
};

/**
 * Get health badge (alias for getStatusBadge)
 * @param status - Status string
 * @returns CSS color class
 */
export const getHealthBadge = (status: string): string => {
  return getStatusBadge(status);
};

/**
 * Get health color (alias for getStatusColor)
 * @param status - Status type
 * @returns CSS color class
 */
export const getHealthColor = (status: StatusType): string => {
  return getStatusColor(status);
};

/**
 * Get health icon (alias for getStatusIcon)
 * @param status - Status type
 * @returns Lucide React icon component
 */
export const getHealthIcon = (status: StatusType) => {
  return getStatusIcon(status);
};

/**
 * Get severity icon (alias for getStatusIcon)
 * @param severity - Severity level
 * @returns Lucide React icon component
 */
export const getSeverityIcon = (severity: 'low' | 'medium' | 'high' | 'critical') => {
  const severityMap: Record<string, StatusType> = {
    'low': 'info',
    'medium': 'warning',
    'high': 'error',
    'critical': 'error'
  };
  return getStatusIcon(severityMap[severity]);
};

/**
 * Get error icon (alias for getStatusIcon with error status)
 * @returns Lucide React icon component
 */
export const getErrorIcon = () => {
  return getStatusIcon('error');
};

/**
 * Get engagement color (alias for getStatusColor)
 * @param status - Status type
 * @returns CSS color class
 */
export const getEngagementColor = (status: StatusType): string => {
  return getStatusColor(status);
};
