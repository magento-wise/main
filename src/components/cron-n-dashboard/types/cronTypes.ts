// Enhanced CronJob Type extending existing pg_cron interface
export interface CronJob {
  jobid: number;
  schedule: string;
  command: string;
  nodename: string | null;
  nodeport: number | null;
  database: string | null;
  username: string | null;
  active: boolean;
  // Enhanced fields for dashboard functionality
  lastRun?: Date;
  nextRun?: Date;
  successRate?: number;
  averageDuration?: number;
  isRunning?: boolean;
  totalRuns?: number;
  failedRuns?: number;
  lastError?: string;
}

// Enhanced CronRun Type for execution history
export interface CronRun {
  runid: number;
  jobid: number;
  status: string | null;
  return_message: string | null;
  started_at: string | null;
  finished_at: string | null;
  // Enhanced fields
  duration?: number;
  errorCode?: string;
  triggerType?: 'scheduled' | 'manual';
  success?: boolean;
}

// Dashboard State Type
export interface DashboardState {
  jobs: CronJob[];
  selectedJob: CronJob | null;
  runs: CronRun[];
  loading: boolean;
  error: string | null;
  searchTerm: string;
  statusFilter: 'all' | 'active' | 'disabled' | 'failed';
  sortBy: 'id' | 'lastRun' | 'nextRun' | 'frequency' | 'status';
  sortOrder: 'asc' | 'desc';
  lastUpdate: Date;
  stats: DashboardStats;
}

// Dashboard Statistics
export interface DashboardStats {
  totalJobs: number;
  activeJobs: number;
  disabledJobs: number;
  failedJobs: number;
  runningJobs: number;
  lastUpdateTime: Date;
}

// Job Execution Request
export interface JobExecutionRequest {
  jobId: number;
  command?: string;
  schedule?: string;
}

// Job Creation Request
export interface JobCreationRequest {
  schedule: string;
  command: string;
  database?: string;
  username?: string;
}

// Job Update Request
export interface JobUpdateRequest {
  jobId: number;
  schedule?: string;
  command?: string;
  active?: boolean;
}

// Search and Filter State
export interface SearchFilterState {
  searchTerm: string;
  statusFilter: 'all' | 'active' | 'disabled' | 'failed';
  sortBy: 'id' | 'lastRun' | 'nextRun' | 'frequency' | 'status';
  sortOrder: 'asc' | 'desc';
}

// Component Props Interfaces

export interface JobOverviewPanelProps {
  stats: DashboardStats;
  loading?: boolean;
}

export interface JobManagementTableProps {
  jobs: CronJob[];
  loading: boolean;
  onToggleJob: (jobId: number, active: boolean) => Promise<void>;
  onEditSchedule: (jobId: number, schedule: string) => Promise<void>;
  onDeleteJob: (jobId: number) => Promise<void>;
  onDuplicateJob: (jobId: number) => Promise<void>;
  onInspectJob: (job: CronJob) => void;
  onRunNow: (jobId: number) => Promise<void>;
}

export interface JobDetailsModalProps {
  job: CronJob | null;
  runs: CronRun[];
  isOpen: boolean;
  onClose: () => void;
  onSave: (job: CronJob) => Promise<void>;
  onRunNow: (jobId: number) => Promise<void>;
  onDelete: (jobId: number) => Promise<void>;
}

export interface ExecutionHistoryPanelProps {
  runs: CronRun[];
  loading?: boolean;
  jobId?: number;
}

export interface SearchAndFiltersProps {
  searchTerm: string;
  statusFilter: 'all' | 'active' | 'disabled' | 'failed';
  sortBy: 'id' | 'lastRun' | 'nextRun' | 'frequency' | 'status';
  sortOrder: 'asc' | 'desc';
  onSearchChange: (term: string) => void;
  onStatusFilterChange: (status: 'all' | 'active' | 'disabled' | 'failed') => void;
  onSortChange: (field: string, order: 'asc' | 'desc') => void;
}

export interface ManualControlsProps {
  job: CronJob;
  onRunNow: (jobId: number) => Promise<void>;
  onStopJob: (jobId: number) => Promise<void>;
  disabled?: boolean;
}

// API Response Types
export interface CronServiceResponse<T> {
  data: T | null;
  error: string | null;
  success: boolean;
}

export interface JobExecutionResponse {
  success: boolean;
  message: string;
  runId?: number;
  error?: string;
}

// Error Types
export interface CronError {
  code: string;
  message: string;
  details?: any;
}

// Validation Types
export interface CronValidationResult {
  isValid: boolean;
  error?: string;
  nextRuns?: Date[];
  description?: string;
}
