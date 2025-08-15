/**
 * Safe date handling utilities to prevent "Invalid time value" errors
 */

export function toDateOrNull(v: string | Date | null | undefined): Date | null {
  if (!v) return null;
  
  try {
    const d = v instanceof Date ? v : new Date(v);
    return isNaN(d.getTime()) ? null : d;
  } catch {
    return null;
  }
}

export function formatDateSafe(date: string | Date | null | undefined, options?: Intl.DateTimeFormatOptions): string {
  const validDate = toDateOrNull(date);
  if (!validDate) return 'No runs yet';
  
  try {
    return validDate.toLocaleString(undefined, options);
  } catch {
    return 'Invalid date';
  }
}

export function formatTimeSafe(date: string | Date | null | undefined, options?: Intl.DateTimeFormatOptions): string {
  const validDate = toDateOrNull(date);
  if (!validDate) return 'Unknown';
  
  try {
    return validDate.toLocaleTimeString(undefined, options);
  } catch {
    return 'Invalid time';
  }
}

export function formatDateDistanceSafe(date: string | Date | null | undefined): string {
  const validDate = toDateOrNull(date);
  if (!validDate) return 'No runs yet';
  
  try {
    const now = new Date();
    const diffMs = now.getTime() - validDate.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    
    return `${Math.floor(diffDays / 365)} years ago`;
  } catch {
    return 'Unknown';
  }
}

export function sortByDateSafe(a: any, b: any, dateField: string): number {
  const dateA = toDateOrNull(a[dateField])?.getTime() ?? -Infinity;
  const dateB = toDateOrNull(b[dateField])?.getTime() ?? -Infinity;
  return dateB - dateA; // Most recent first
}

/**
 * Normalizes job data to ensure all date fields are safe
 */
export function normalizeJobs(rows: any[] | null | undefined): any[] {
  if (!Array.isArray(rows)) return [];
  
  return rows.map((r) => ({
    ...r,
    lastRun: toDateOrNull(r.lastRun ?? r.last_run_at ?? null),
    nextRun: toDateOrNull(r.nextRun ?? r.next_run_at ?? null),
    last_run_at: toDateOrNull(r.last_run_at ?? r.lastRun ?? null),
    next_run_at: toDateOrNull(r.next_run_at ?? r.nextRun ?? null),
  }));
}

/**
 * Safe job mapping function for cron service
 */
export function mapJobRow(row: any) {
  const lastRun = toDateOrNull(row.last_run_at ?? row.lastRun ?? null);
  const nextRun = toDateOrNull(row.next_run_at ?? row.nextRun ?? null);

  return {
    jobId: row.jobid ?? row.id ?? row.jobId,
    schedule: row.schedule ?? "",
    command: row.command ?? "",
    active: Boolean(row.active),
    lastRun,            // ← explicitly Date|null
    nextRun,            // ← explicitly Date|null
    nodename: row.nodename ?? row.node ?? null,
    database: row.database ?? null,
    username: row.username ?? null,
  };
}
