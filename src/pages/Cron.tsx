import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Clock, 
  Play, 
  Pause, 
  Trash2, 
  Plus, 
  RefreshCw, 
  AlertCircle,
  CheckCircle,
  XCircle,
  Activity,
  Database,
  Settings
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface CronJob {
  jobid: number;
  schedule: string;
  command: string;
  nodename: string;
  nodeport: number;
  database: string;
  username: string;
  active: boolean;
  jobname: string;
}

interface CronHistory {
  runid: number;
  jobid: number;
  job_pid: number;
  database: string;
  username: string;
  command: string;
  status: string;
  return_message: string;
  start_time: string;
  end_time: string;
}

const Cron: React.FC = () => {
  const [jobs, setJobs] = useState<CronJob[]>([]);
  const [history, setHistory] = useState<CronHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newJob, setNewJob] = useState({
    jobname: '',
    schedule: '0 * * * *', // Every hour
    command: '',
    database: 'postgres'
  });
  const { toast } = useToast();

  useEffect(() => {
    loadCronData();
  }, []);

  const loadCronData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Load cron jobs using existing function
      const { data: jobsData, error: jobsError } = await supabase
        .rpc('get_active_cron_jobs');
      
      if (jobsError) {
        console.error('Error loading cron jobs:', jobsError);
        setError(`Failed to load cron jobs: ${jobsError.message}`);
      } else {
        // Transform the data to match our interface
        const transformedJobs = (jobsData || []).map((job: any) => ({
          jobid: job.jobid,
          schedule: job.schedule,
          command: job.command,
          nodename: 'localhost',
          nodeport: 5432,
          database: 'postgres',
          username: 'postgres',
          active: job.active,
          jobname: job.jobname
        }));
        setJobs(transformedJobs);
      }

      // For now, we'll use an empty array for history since get_cron_history doesn't exist
      // We can implement this later if needed
      setHistory([]);
    } catch (err) {
      console.error('Error in loadCronData:', err);
      setError('Failed to load cron data');
    } finally {
      setLoading(false);
    }
  };

  const createJob = async () => {
    if (!newJob.jobname || !newJob.schedule || !newJob.command) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    try {
      const { data, error } = await supabase
        .rpc('create_cron_job', {
          job_name: newJob.jobname,
          job_schedule: newJob.schedule,
          job_command: newJob.command,
          job_database: newJob.database
        });

      if (error) {
        throw error;
      }

      toast({
        title: "Success",
        description: "Cron job created successfully"
      });

      setNewJob({
        jobname: '',
        schedule: '0 * * * *',
        command: '',
        database: 'postgres'
      });

      loadCronData();
    } catch (err: any) {
      console.error('Error creating cron job:', err);
      toast({
        title: "Error",
        description: `Failed to create cron job: ${err.message}`,
        variant: "destructive"
      });
    }
  };

  const toggleJob = async (jobId: number, currentActive: boolean) => {
    try {
      const { error } = await supabase
        .rpc('toggle_cron_job', {
          job_id: jobId,
          new_active_state: !currentActive
        });

      if (error) {
        throw error;
      }

      toast({
        title: "Success",
        description: `Job ${!currentActive ? 'enabled' : 'disabled'} successfully`
      });

      loadCronData();
    } catch (err: any) {
      console.error('Error toggling cron job:', err);
      toast({
        title: "Error",
        description: `Failed to toggle job: ${err.message}`,
        variant: "destructive"
      });
    }
  };

  const deleteJob = async (jobId: number) => {
    if (!confirm('Are you sure you want to delete this cron job?')) {
      return;
    }

    try {
      const { error } = await supabase
        .rpc('delete_cron_job', {
          job_id: jobId
        });

      if (error) {
        throw error;
      }

      toast({
        title: "Success",
        description: "Cron job deleted successfully"
      });

      loadCronData();
    } catch (err: any) {
      console.error('Error deleting cron job:', err);
      toast({
        title: "Error",
        description: `Failed to delete job: ${err.message}`,
        variant: "destructive"
      });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'succeeded':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'running':
        return <Activity className="w-4 h-4 text-blue-500 animate-spin" />;
      default:
        return <AlertCircle className="w-4 h-4 text-yellow-500" />;
    }
  };

  const formatDateTime = (dateString: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 animate-spin" />
          <span className="ml-2">Loading cron data...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Clock className="w-8 h-8" />
            Cron Management
          </h1>
          <p className="text-muted-foreground">
            Manage automated tasks and scheduled jobs
          </p>
        </div>
        <Button onClick={loadCronData} variant="outline">
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="jobs" className="space-y-4">
        <TabsList>
          <TabsTrigger value="jobs">Active Jobs ({jobs.length})</TabsTrigger>
          <TabsTrigger value="history">Execution History</TabsTrigger>
          <TabsTrigger value="create">Create New Job</TabsTrigger>
        </TabsList>

        <TabsContent value="jobs" className="space-y-4">
          {jobs.length === 0 ? (
            <Card>
              <CardContent className="flex items-center justify-center h-32">
                <p className="text-muted-foreground">No cron jobs found</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {jobs.map((job) => (
                <Card key={job.jobid}>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <div>
                      <CardTitle className="text-lg">{job.jobname}</CardTitle>
                      <CardDescription>
                        Schedule: {job.schedule} | Database: {job.database}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={job.active ? "default" : "secondary"}>
                        {job.active ? "Active" : "Inactive"}
                      </Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleJob(job.jobid, job.active)}
                      >
                        {job.active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => deleteJob(job.jobid)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="bg-muted p-3 rounded-md">
                      <code className="text-sm">{job.command}</code>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          {history.length === 0 ? (
            <Card>
              <CardContent className="flex items-center justify-center h-32">
                <p className="text-muted-foreground">No execution history found</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {history.slice(0, 50).map((run) => (
                <Card key={run.runid}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {getStatusIcon(run.status)}
                        <div>
                          <p className="font-medium">Job ID: {run.jobid}</p>
                          <p className="text-sm text-muted-foreground">
                            {formatDateTime(run.start_time)} - {formatDateTime(run.end_time)}
                          </p>
                        </div>
                      </div>
                      <Badge variant={run.status === 'succeeded' ? 'default' : 'destructive'}>
                        {run.status}
                      </Badge>
                    </div>
                    {run.return_message && (
                      <div className="mt-2 p-2 bg-muted rounded text-sm">
                        {run.return_message}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="create" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Create New Cron Job</CardTitle>
              <CardDescription>
                Schedule a new automated task
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="jobname">Job Name</Label>
                  <Input
                    id="jobname"
                    value={newJob.jobname}
                    onChange={(e) => setNewJob({ ...newJob, jobname: e.target.value })}
                    placeholder="e.g., Daily Cleanup"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="schedule">Schedule (Cron Format)</Label>
                  <Input
                    id="schedule"
                    value={newJob.schedule}
                    onChange={(e) => setNewJob({ ...newJob, schedule: e.target.value })}
                    placeholder="0 * * * *"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="command">Command</Label>
                <Textarea
                  id="command"
                  value={newJob.command}
                  onChange={(e) => setNewJob({ ...newJob, command: e.target.value })}
                  placeholder="SELECT * FROM cleanup_old_data();"
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="database">Database</Label>
                <Input
                  id="database"
                  value={newJob.database}
                  onChange={(e) => setNewJob({ ...newJob, database: e.target.value })}
                  placeholder="postgres"
                />
              </div>
              <Button onClick={createJob} className="w-full">
                <Plus className="w-4 h-4 mr-2" />
                Create Cron Job
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Cron;
