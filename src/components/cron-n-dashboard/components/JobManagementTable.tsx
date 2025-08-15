import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { 
  MoreVertical, 
  Play, 
  Edit, 
  Copy, 
  Trash2, 
  Eye, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  Zap,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Search,
  Filter,
  SortAsc,
  SortDesc
} from 'lucide-react';
import { format } from 'date-fns';
import { safeDistanceToNow } from '@/utils/safeTime';
import { CronJob } from '../types/cronTypes';
import { formatDateSafe, formatTimeSafe, formatDateDistanceSafe, sortByDateSafe } from '@/utils/dateHelpers';

// Helper function to format countdown seconds into mm:ss or hh:mm:ss
const formatCountdown = (seconds: number): string => {
  if (seconds <= 0) return 'Now';
  
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  
  if (hours > 0) {
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  } else {
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  }
};

interface JobManagementTableProps {
  jobs: CronJob[];
  loading: boolean;
  nextRunCountdowns: Record<number, number>;
  onToggleJob: (jobId: number, active: boolean) => Promise<void>;
  onEditSchedule: (jobId: number, schedule: string) => Promise<void>;
  onDeleteJob: (jobId: number) => Promise<void>;
  onDuplicateJob: (jobId: number) => Promise<void>;
  onInspectJob: (job: CronJob) => void;
  onRunNow: (jobId: number) => Promise<void>;
  isToggling: boolean;
  isDeleting: boolean;
  isDuplicating: boolean;
  isRunning: boolean;
}

const JobManagementTable: React.FC<JobManagementTableProps> = ({
  jobs,
  loading,
  nextRunCountdowns,
  onToggleJob,
  onEditSchedule,
  onDeleteJob,
  onDuplicateJob,
  onInspectJob,
  onRunNow,
  isToggling,
  isDeleting,
  isDuplicating,
  isRunning
}) => {
  const [editingJobId, setEditingJobId] = useState<number | null>(null);
  const [editingSchedule, setEditingSchedule] = useState<string>('');
  const [deletingJobId, setDeletingJobId] = useState<number | null>(null);

  const handleEditStart = (job: CronJob) => {
    setEditingJobId(job.jobid);
    setEditingSchedule(job.schedule);
  };

  const handleEditSave = async () => {
    if (editingJobId && editingSchedule.trim()) {
      try {
        await onEditSchedule(editingJobId, editingSchedule.trim());
        setEditingJobId(null);
        setEditingSchedule('');
      } catch (error) {
        console.error('Error updating schedule:', error);
      }
    }
  };

  const handleEditCancel = () => {
    setEditingJobId(null);
    setEditingSchedule('');
  };

  const getStatusIcon = (job: CronJob) => {
    if (job.isRunning) {
      return <Zap className="w-4 h-4 text-purple-400 animate-pulse" />;
    }
    if (job.active) {
      return <CheckCircle className="w-4 h-4 text-green-400" />;
    }
    return <XCircle className="w-4 h-4 text-red-400" />;
  };

  const getStatusBadge = (job: CronJob) => {
    if (job.isRunning) {
      return <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">Running</Badge>;
    }
    if (job.active) {
      return <Badge className="bg-green-500/20 text-green-400 border-green-500/30">Active</Badge>;
    }
    return <Badge className="bg-red-500/20 text-red-400 border-red-500/30">Disabled</Badge>;
  };

  const getSuccessRateColor = (rate: number | undefined) => {
    if (rate === undefined) return 'text-gray-400';
    if (rate >= 90) return 'text-green-400';
    if (rate >= 70) return 'text-yellow-400';
    return 'text-red-400';
  };

  const formatDuration = (ms: number | undefined) => {
    if (!ms) return 'N/A';
    const seconds = Math.round(ms / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  // Remove console trap that causes warnings
  // jobs?.slice(0, 50).forEach((job: any) => {
  //   if (job.lastRun && !toValidDate(job.lastRun)) {
  //     console.warn("Invalid time value", { 
  //       column: "lastRun", 
  //       value: job.lastRun,
  //       job: job.jobname 
  //     });
  //   }
  // });

  if (loading) {
    return (
      <Card className="bg-white/5 border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Cron Jobs</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center space-x-4 p-4 bg-white/5 rounded-lg animate-pulse">
                <div className="h-4 bg-white/10 rounded w-8"></div>
                <div className="h-4 bg-white/10 rounded flex-1"></div>
                <div className="h-4 bg-white/10 rounded w-24"></div>
                <div className="h-4 bg-white/10 rounded w-16"></div>
                <div className="h-4 bg-white/10 rounded w-20"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <span>Cron Jobs ({jobs.length})</span>
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <Clock className="w-4 h-4" />
            <span>Real-time data</span>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-white/10">
                <TableHead className="text-white font-medium">ID</TableHead>
                <TableHead className="text-white font-medium">Status</TableHead>
                <TableHead className="text-white font-medium">Schedule</TableHead>
                <TableHead className="text-white font-medium">Command</TableHead>
                <TableHead className="text-white font-medium">Last Run</TableHead>
                <TableHead className="text-white font-medium">Next Run</TableHead>
                <TableHead className="text-white font-medium">Success Rate</TableHead>
                <TableHead className="text-white font-medium">Avg Duration</TableHead>
                <TableHead className="text-white font-medium">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-gray-400 py-8">
                    No cron jobs found
                  </TableCell>
                </TableRow>
              ) : (
                jobs.map((job) => (
                  <TableRow key={job.jobid} className="border-white/10 hover:bg-white/5">
                    <TableCell className="text-white font-mono text-sm">
                      #{job.jobid}
                    </TableCell>
                    
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(job)}
                        {getStatusBadge(job)}
                      </div>
                    </TableCell>
                    
                    <TableCell>
                      {editingJobId === job.jobid ? (
                        <div className="flex items-center gap-2">
                          <Input
                            value={editingSchedule}
                            onChange={(e) => setEditingSchedule(e.target.value)}
                            className="w-32 text-xs font-mono bg-white/10 border-white/20 text-white"
                            placeholder="* * * * *"
                          />
                          <Button
                            size="sm"
                            onClick={handleEditSave}
                            disabled={isToggling}
                            className="bg-green-600 hover:bg-green-700 text-white"
                          >
                            Save
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={handleEditCancel}
                            className="bg-white/10 border-white/20 text-white"
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <code className="text-xs font-mono text-gray-300 bg-white/10 px-2 py-1 rounded">
                            {job.schedule}
                          </code>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEditStart(job)}
                            className="text-gray-400 hover:text-white"
                          >
                            <Edit className="w-3 h-3" />
                          </Button>
                        </div>
                      )}
                    </TableCell>
                    
                    <TableCell>
                      <div className="max-w-xs truncate text-sm text-gray-300">
                        {job.command}
                      </div>
                    </TableCell>
                    
                    <TableCell className="text-sm text-gray-400">
                      {job.lastRun ? (
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDateDistanceSafe(job.lastRun)}
                        </div>
                      ) : (
                        'Never'
                      )}
                    </TableCell>
                    
                    <TableCell className="text-sm text-gray-400">
                      <div className="flex items-center gap-1">
                        <Zap className="w-3 h-3 text-yellow-400" />
                        <span className="font-mono">
                          {formatCountdown(nextRunCountdowns[job.jobid] || 0)}
                        </span>
                      </div>
                    </TableCell>
                    
                    <TableCell>
                      <span className={`text-sm font-medium ${getSuccessRateColor(job.successRate)}`}>
                        {job.successRate !== undefined ? `${job.successRate.toFixed(1)}%` : 'N/A'}
                      </span>
                    </TableCell>
                    
                    <TableCell className="text-sm text-gray-400">
                      {formatDuration(job.averageDuration)}
                    </TableCell>
                    
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="bg-gray-900 border-gray-700">
                          <DropdownMenuItem
                            onClick={() => onInspectJob(job)}
                            className="text-white hover:bg-gray-800"
                          >
                            <Eye className="w-4 h-4 mr-2" />
                            Inspect
                          </DropdownMenuItem>
                          
                          <DropdownMenuItem
                            onClick={() => onRunNow(job.jobid)}
                            disabled={isRunning}
                            className="text-white hover:bg-gray-800"
                          >
                            <Play className="w-4 h-4 mr-2" />
                            Run Now
                          </DropdownMenuItem>
                          
                          <DropdownMenuItem
                            onClick={() => onDuplicateJob(job.jobid)}
                            disabled={isDuplicating}
                            className="text-white hover:bg-gray-800"
                          >
                            <Copy className="w-4 h-4 mr-2" />
                            Duplicate
                          </DropdownMenuItem>
                          
                          <DropdownMenuItem
                            onClick={() => setDeletingJobId(job.jobid)}
                            disabled={isDeleting}
                            className="text-red-400 hover:bg-red-500/10"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                      
                      <div className="flex items-center gap-2 mt-2">
                        <Switch
                          checked={job.active}
                          onCheckedChange={(checked) => onToggleJob(job.jobid, checked)}
                          disabled={isToggling}
                          className="data-[state=checked]:bg-green-600"
                        />
                        <span className="text-xs text-gray-400">
                          {job.active ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={!!deletingJobId} onOpenChange={() => setDeletingJobId(null)}>
          <AlertDialogContent className="bg-gray-900 border-gray-700">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-white">Delete Cron Job</AlertDialogTitle>
              <AlertDialogDescription className="text-gray-300">
                Are you sure you want to delete this cron job? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="bg-gray-800 border-gray-600 text-white hover:bg-gray-700">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (deletingJobId) {
                    onDeleteJob(deletingJobId);
                    setDeletingJobId(null);
                  }
                }}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
};

export default JobManagementTable;
