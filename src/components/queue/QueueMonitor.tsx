import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Activity,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Pause,
  Play,
  RotateCcw,
  Zap,
  Users,
  BarChart3,
  TrendingUp,
  Server,
  Cpu,
  Timer
} from 'lucide-react';
import { useQueueStats, useCallJobs, useJob } from '@/hooks/useQueue';
import { QueueJob, JobType, JobPriority, JobStatus } from '@/lib/queue/QueueManager';
import { formatDistanceToNow, format } from 'date-fns';
import { he } from 'date-fns/locale';

interface QueueMonitorProps {
  callId?: string;
  showGlobalStats?: boolean;
}

export const QueueMonitor: React.FC<QueueMonitorProps> = ({
  callId,
  showGlobalStats = true
}) => {
  const { stats, loading: statsLoading, error: statsError, refresh } = useQueueStats();
  const { jobs, loading: jobsLoading, callStats } = useCallJobs(callId || null);
  const [selectedJobType, setSelectedJobType] = useState<JobType | 'all'>('all');
  const [selectedStatus, setSelectedStatus] = useState<JobStatus | 'all'>('all');

  const getStatusIcon = (status: JobStatus) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'processing':
        return <Activity className="h-4 w-4 text-blue-500 animate-pulse" />;
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'cancelled':
        return <Pause className="h-4 w-4 text-gray-500" />;
      case 'retrying':
        return <RotateCcw className="h-4 w-4 text-orange-500 animate-spin" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: JobStatus) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800';
      case 'retrying':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: JobPriority) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-100 text-red-800';
      case 'high':
        return 'bg-orange-100 text-orange-800';
      case 'normal':
        return 'bg-blue-100 text-blue-800';
      case 'low':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getJobTypeLabel = (type: JobType) => {
    switch (type) {
      case 'speech_to_text':
        return 'תמלול';
      case 'audio_analysis':
        return 'ניתוח אודיו';
      case 'ai_analysis':
        return 'ניתוח AI';
      case 'generate_recommendations':
        return 'המלצות';
      case 'full_analysis':
        return 'ניתוח מלא';
      default:
        return type;
    }
  };

  const filteredJobs = jobs.filter(job => {
    const typeMatch = selectedJobType === 'all' || job.job_type === selectedJobType;
    const statusMatch = selectedStatus === 'all' || job.status === selectedStatus;
    return typeMatch && statusMatch;
  });

  if (statsError) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          שגיאה בטעינת נתוני התור: {statsError}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Global Queue Statistics */}
      {showGlobalStats && stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">סה"כ משימות</p>
                  <p className="text-2xl font-bold">{stats.total_jobs}</p>
                </div>
                <BarChart3 className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">בעיבוד</p>
                  <p className="text-2xl font-bold text-blue-600">{stats.processing_jobs}</p>
                </div>
                <Activity className="h-8 w-8 text-blue-500 animate-pulse" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">זמן עיבוד ממוצע</p>
                  <p className="text-2xl font-bold text-green-600">
                    {Math.round(stats.avg_processing_time)}s
                  </p>
                </div>
                <Timer className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">עובדים פעילים</p>
                  <p className="text-2xl font-bold text-purple-600">{stats.active_workers}</p>
                </div>
                <Users className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Call-specific Statistics */}
      {callId && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 rtl:space-x-reverse">
              <Zap className="h-5 w-5" />
              <span>סטטוס עיבוד השיחה</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{callStats.processing}</div>
                <div className="text-sm text-gray-600">בעיבוד</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{callStats.completed}</div>
                <div className="text-sm text-gray-600">הושלמו</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{callStats.failed}</div>
                <div className="text-sm text-gray-600">נכשלו</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-600">{callStats.pending}</div>
                <div className="text-sm text-gray-600">ממתינות</div>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>התקדמות כללית</span>
                <span>{Math.round(callStats.overallProgress)}%</span>
              </div>
              <Progress value={callStats.overallProgress} className="h-2" />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Jobs List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-2 rtl:space-x-reverse">
              <Server className="h-5 w-5" />
              <span>רשימת משימות</span>
            </CardTitle>
            <div className="flex space-x-2 rtl:space-x-reverse">
              <Select value={selectedJobType} onValueChange={(value) => setSelectedJobType(value as JobType | 'all')}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="סוג משימה" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">הכל</SelectItem>
                  <SelectItem value="speech_to_text">תמלול</SelectItem>
                  <SelectItem value="audio_analysis">ניתוח אודיו</SelectItem>
                  <SelectItem value="ai_analysis">ניתוח AI</SelectItem>
                  <SelectItem value="generate_recommendations">המלצות</SelectItem>
                  <SelectItem value="full_analysis">ניתוח מלא</SelectItem>
                </SelectContent>
              </Select>

              <Select value={selectedStatus} onValueChange={(value) => setSelectedStatus(value as JobStatus | 'all')}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="סטטוס" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">הכל</SelectItem>
                  <SelectItem value="pending">ממתין</SelectItem>
                  <SelectItem value="processing">בעיבוד</SelectItem>
                  <SelectItem value="completed">הושלם</SelectItem>
                  <SelectItem value="failed">נכשל</SelectItem>
                  <SelectItem value="cancelled">בוטל</SelectItem>
                  <SelectItem value="retrying">מנסה שוב</SelectItem>
                </SelectContent>
              </Select>

              <Button variant="outline" size="sm" onClick={refresh}>
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {jobsLoading ? (
            <div className="flex items-center justify-center py-8">
              <Activity className="h-6 w-6 animate-spin" />
              <span className="mr-2">Loading tasks...</span>
            </div>
          ) : filteredJobs.length === 0 ? (
                          <div className="text-center py-8 text-gray-500">
                No tasks to display
              </div>
          ) : (
            <div className="space-y-3">
              {filteredJobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// Individual Job Card Component
interface JobCardProps {
  job: QueueJob;
}

const JobCard: React.FC<JobCardProps> = ({ job }) => {
  const getStatusIcon = (status: JobStatus) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'processing':
        return <Activity className="h-4 w-4 text-blue-500 animate-pulse" />;
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'cancelled':
        return <Pause className="h-4 w-4 text-gray-500" />;
      case 'retrying':
        return <RotateCcw className="h-4 w-4 text-orange-500 animate-spin" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: JobStatus) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800';
      case 'retrying':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: JobPriority) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-100 text-red-800';
      case 'high':
        return 'bg-orange-100 text-orange-800';
      case 'normal':
        return 'bg-blue-100 text-blue-800';
      case 'low':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getJobTypeLabel = (type: JobType) => {
    switch (type) {
      case 'speech_to_text':
        return 'Transcription';
      case 'audio_analysis':
        return 'Audio Analysis';
      case 'ai_analysis':
        return 'AI Analysis';
      case 'generate_recommendations':
        return 'Recommendations';
      case 'full_analysis':
        return 'Full Analysis';
      default:
        return type;
    }
  };

  return (
    <div className="border rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          {getStatusIcon(job.status)}
          <div>
            <div className="font-medium">{getJobTypeLabel(job.job_type)}</div>
            <div className="text-sm text-gray-500">
              נוצר {formatDistanceToNow(new Date(job.created_at), { 
                addSuffix: true, 
                locale: he 
              })}
            </div>
          </div>
        </div>
        
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <Badge className={getPriorityColor(job.priority)}>
            {job.priority}
          </Badge>
          <Badge className={getStatusColor(job.status)}>
            {job.status}
          </Badge>
        </div>
      </div>

      {job.status === 'processing' && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>{job.current_step || 'מעבד...'}</span>
            <span>{job.progress_percentage}%</span>
          </div>
          <Progress value={job.progress_percentage} className="h-2" />
          {job.estimated_completion && (
            <div className="text-xs text-gray-500">
              סיום משוער: {format(new Date(job.estimated_completion), 'HH:mm:ss')}
            </div>
          )}
        </div>
      )}

      {job.status === 'failed' && job.error_message && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-sm">
            {job.error_message}
            {job.retry_count > 0 && (
              <span className="block mt-1">
                ניסיונות חוזרים: {job.retry_count}/{job.max_retries}
              </span>
            )}
          </AlertDescription>
        </Alert>
      )}

      {job.worker_id && (
        <div className="text-xs text-gray-500">
          עובד: {job.worker_id}
          {job.worker_instance && ` (${job.worker_instance})`}
        </div>
      )}
    </div>
  );
};