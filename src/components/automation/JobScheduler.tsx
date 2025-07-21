import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  Calendar, 
  Clock, 
  Plus, 
  Trash2, 
  Play, 
  Pause,
  RefreshCw,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface ScheduledJob {
  id: string;
  job_type: string;
  job_data: any;
  status: string;
  priority: string;
  scheduled_for: string;
  created_at: string;
  retry_count: number;
  max_retries: number;
}

interface RecurringJob {
  id: string;
  job_type: string;
  job_data: any;
  cron_schedule: string;
  is_active: boolean;
  last_run_at: string | null;
  next_run_at: string | null;
  created_at: string;
}

interface JobSchedulerProps {
  onStatsUpdate?: () => void;
}

const JobScheduler = ({ onStatsUpdate }: JobSchedulerProps) => {
  const { user } = useAuth();
  const [scheduledJobs, setScheduledJobs] = useState<ScheduledJob[]>([]);
  const [recurringJobs, setRecurringJobs] = useState<RecurringJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewJobDialog, setShowNewJobDialog] = useState(false);

  // New job form state
  const [newJob, setNewJob] = useState({
    jobType: '',
    priority: 'normal',
    scheduledFor: '',
    recurring: false,
    cronSchedule: '',
    jobData: {}
  });

  useEffect(() => {
    if (user) {
      loadJobs();
    }
  }, [user]);

  const loadJobs = async () => {
    try {
      setLoading(true);

      const [scheduledRes, recurringRes] = await Promise.all([
        supabase
          .from('scheduled_jobs')
          .select('*')
          .eq('user_id', user?.id)
          .order('scheduled_for', { ascending: true }),
        supabase
          .from('recurring_jobs')
          .select('*')
          .eq('user_id', user?.id)
          .order('created_at', { ascending: false })
      ]);

      if (scheduledRes.error) throw scheduledRes.error;
      if (recurringRes.error) throw recurringRes.error;

      setScheduledJobs(scheduledRes.data || []);
      setRecurringJobs(recurringRes.data || []);

    } catch (error) {
      console.error('Error loading jobs:', error);
      toast({
        title: "Error",
        description: "Failed to load scheduled jobs",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const scheduleNewJob = async () => {
    try {
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user?.id)
        .single();

      const { data: result, error } = await supabase.functions.invoke('job-scheduler/schedule-job', {
        body: {
          jobType: newJob.jobType,
          jobData: newJob.jobData,
          scheduledFor: newJob.recurring ? null : newJob.scheduledFor,
          priority: newJob.priority,
          userId: user?.id,
          customerId: customer?.id,
          recurring: newJob.recurring,
          cronSchedule: newJob.recurring ? newJob.cronSchedule : null
        }
      });

      if (error) throw error;

      toast({
        title: "Job Scheduled",
        description: `${newJob.recurring ? 'Recurring' : 'One-time'} job scheduled successfully`,
      });

      setShowNewJobDialog(false);
      setNewJob({
        jobType: '',
        priority: 'normal',
        scheduledFor: '',
        recurring: false,
        cronSchedule: '',
        jobData: {}
      });

      await loadJobs();
      onStatsUpdate?.();

    } catch (error) {
      console.error('Error scheduling job:', error);
      toast({
        title: "Scheduling Failed",
        description: "Failed to schedule the job",
        variant: "destructive"
      });
    }
  };

  const cancelJob = async (jobId: string, isRecurring: boolean) => {
    try {
      const { error } = await supabase.functions.invoke('job-scheduler/cancel-job', {
        body: {
          jobId,
          jobType: isRecurring ? 'recurring' : 'scheduled'
        }
      });

      if (error) throw error;

      toast({
        title: "Job Cancelled",
        description: "Job has been cancelled successfully",
      });

      await loadJobs();
      onStatsUpdate?.();

    } catch (error) {
      console.error('Error cancelling job:', error);
      toast({
        title: "Cancellation Failed",
        description: "Failed to cancel the job",
        variant: "destructive"
      });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="w-4 h-4 text-green-400" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-400" />;
      case 'running':
        return <RefreshCw className="w-4 h-4 text-blue-400 animate-spin" />;
      default:
        return <Clock className="w-4 h-4 text-yellow-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      pending: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
      running: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
      completed: 'bg-green-500/20 text-green-300 border-green-500/30',
      failed: 'bg-red-500/20 text-red-300 border-red-500/30',
      cancelled: 'bg-gray-500/20 text-gray-300 border-gray-500/30',
      scheduled: 'bg-purple-500/20 text-purple-300 border-purple-500/30'
    };
    return colors[status as keyof typeof colors] || colors.pending;
  };

  if (loading) {
    return (
      <Card className="bg-gray-800/50 border-gray-700">
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <RefreshCw className="w-6 h-6 animate-spin mr-2 text-white" />
            <span className="text-white">Loading job scheduler...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with New Job Button */}
      <Card className="bg-gray-800/50 border-gray-700">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-white">Job Scheduler</CardTitle>
              <CardDescription className="text-gray-400">
                Schedule one-time or recurring automation jobs
              </CardDescription>
            </div>
            <Dialog open={showNewJobDialog} onOpenChange={setShowNewJobDialog}>
              <DialogTrigger asChild>
                <Button className="bg-blue-600 hover:bg-blue-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Schedule Job
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-gray-800 border-gray-700">
                <DialogHeader>
                  <DialogTitle className="text-white">Schedule New Job</DialogTitle>
                  <DialogDescription className="text-gray-400">
                    Create a new scheduled or recurring automation job
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label className="text-white">Job Type</Label>
                    <Select value={newJob.jobType} onValueChange={(value) => setNewJob({...newJob, jobType: value})}>
                      <SelectTrigger className="bg-gray-700 border-gray-600 text-white">
                        <SelectValue placeholder="Select job type" />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-700 border-gray-600">
                        <SelectItem value="youtube_monitor">Monitor YouTube Channels</SelectItem>
                        <SelectItem value="process_content_queue">Process Content Queue</SelectItem>
                        <SelectItem value="publish_articles">Publish Articles</SelectItem>
                        <SelectItem value="api_key_rotation">Rotate API Keys</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="text-white">Priority</Label>
                    <Select value={newJob.priority} onValueChange={(value) => setNewJob({...newJob, priority: value})}>
                      <SelectTrigger className="bg-gray-700 border-gray-600 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-700 border-gray-600">
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="critical">Critical</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={newJob.recurring}
                      onChange={(e) => setNewJob({...newJob, recurring: e.target.checked})}
                      className="rounded"
                    />
                    <Label className="text-white">Recurring Job</Label>
                  </div>

                  {newJob.recurring ? (
                    <div>
                      <Label className="text-white">Cron Schedule</Label>
                      <Select value={newJob.cronSchedule} onValueChange={(value) => setNewJob({...newJob, cronSchedule: value})}>
                        <SelectTrigger className="bg-gray-700 border-gray-600 text-white">
                          <SelectValue placeholder="Select schedule" />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-700 border-gray-600">
                          <SelectItem value="0 */2 * * *">Every 2 hours</SelectItem>
                          <SelectItem value="0 8 * * *">Daily at 8 AM</SelectItem>
                          <SelectItem value="0 0 * * 1">Weekly on Monday</SelectItem>
                          <SelectItem value="0 0 1 * *">Monthly on 1st</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  ) : (
                    <div>
                      <Label className="text-white">Scheduled For</Label>
                      <Input
                        type="datetime-local"
                        value={newJob.scheduledFor}
                        onChange={(e) => setNewJob({...newJob, scheduledFor: e.target.value})}
                        className="bg-gray-700 border-gray-600 text-white"
                      />
                    </div>
                  )}

                  <Button onClick={scheduleNewJob} className="w-full bg-blue-600 hover:bg-blue-700">
                    Schedule Job
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
      </Card>

      {/* Scheduled Jobs */}
      <Card className="bg-gray-800/50 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">Scheduled Jobs ({scheduledJobs.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {scheduledJobs.map((job) => (
              <div key={job.id} className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
                <div className="flex items-center gap-4">
                  {getStatusIcon(job.status)}
                  <div>
                    <p className="font-medium text-white">{job.job_type.replace('_', ' ').toUpperCase()}</p>
                    <p className="text-sm text-gray-400">
                      Scheduled for {new Date(job.scheduled_for).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={getStatusBadge(job.status)}>
                    {job.status}
                  </Badge>
                  {job.status === 'scheduled' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => cancelJob(job.id, false)}
                      className="border-red-500/50 text-red-400 hover:bg-red-500/20"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
            {scheduledJobs.length === 0 && (
              <p className="text-center text-gray-400 py-8">No scheduled jobs</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Recurring Jobs */}
      <Card className="bg-gray-800/50 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">Recurring Jobs ({recurringJobs.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recurringJobs.map((job) => (
              <div key={job.id} className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
                <div className="flex items-center gap-4">
                  {job.is_active ? (
                    <Play className="w-4 h-4 text-green-400" />
                  ) : (
                    <Pause className="w-4 h-4 text-gray-400" />
                  )}
                  <div>
                    <p className="font-medium text-white">{job.job_type.replace('_', ' ').toUpperCase()}</p>
                    <p className="text-sm text-gray-400">Schedule: {job.cron_schedule}</p>
                    {job.next_run_at && (
                      <p className="text-xs text-gray-500">
                        Next run: {new Date(job.next_run_at).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={job.is_active 
                    ? 'bg-green-500/20 text-green-300 border-green-500/30'
                    : 'bg-gray-500/20 text-gray-300 border-gray-500/30'
                  }>
                    {job.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => cancelJob(job.id, true)}
                    className="border-red-500/50 text-red-400 hover:bg-red-500/20"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
            {recurringJobs.length === 0 && (
              <p className="text-center text-gray-400 py-8">No recurring jobs</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default JobScheduler;