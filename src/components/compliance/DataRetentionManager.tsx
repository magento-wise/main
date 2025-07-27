import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Database, 
  Shield, 
  Clock,
  Trash2,
  Eye,
  AlertTriangle,
  CheckCircle,
  Settings,
  Play,
  Pause,
  RotateCcw,
  Download,
  UserX,
  FileText
} from 'lucide-react';
import { supabase } from '@/lib/auth';

interface RetentionPolicy {
  id: string;
  organization_id: string;
  data_type: string;
  retention_days: number;
  anonymize_after_days?: number;
  hard_delete_after_days?: number;
  is_active: boolean;
  auto_cleanup_enabled: boolean;
  last_cleanup_at?: string;
  created_at: string;
  updated_at: string;
}

interface RetentionJob {
  id: string;
  organization_id: string;
  job_type: 'cleanup' | 'anonymize' | 'hard_delete';
  data_type: string;
  records_processed: number;
  records_deleted: number;
  records_anonymized: number;
  status: 'pending' | 'running' | 'completed' | 'failed';
  started_at?: string;
  completed_at?: string;
  error_message?: string;
  created_at: string;
}

interface GDPRRequest {
  id: string;
  user_id: string;
  organization_id: string;
  request_type: 'export' | 'deletion' | 'rectification';
  reason?: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  requested_at: string;
  completed_at?: string;
  error_message?: string;
}

const dataTypeLabels: Record<string, string> = {
  'sales_calls': 'שיחות מכירות',
  'audit_logs': 'יומני ביקורת',
  'user_sessions': 'סשנים',
  'call_transcriptions': 'תמלולי שיחות',
  'call_analyses': 'ניתוחי שיחות',
  'methodology_analyses': 'ניתוחי מתודולוגיות',
  'call_recommendations': 'המלצות שיחות'
};

const jobTypeLabels: Record<string, string> = {
  'cleanup': 'ניקוי',
  'anonymize': 'אנונימיזציה',
  'hard_delete': 'מחיקה קשה'
};

const statusLabels: Record<string, string> = {
  'pending': 'ממתין',
  'running': 'רץ',
  'completed': 'הושלם',
  'failed': 'נכשל'
};

export const DataRetentionManager: React.FC = () => {
  const [policies, setPolicies] = useState<RetentionPolicy[]>([]);
  const [jobs, setJobs] = useState<RetentionJob[]>([]);
  const [gdprRequests, setGdprRequests] = useState<GDPRRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'policies' | 'jobs' | 'gdpr'>('policies');
  const [editingPolicy, setEditingPolicy] = useState<RetentionPolicy | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        loadRetentionPolicies(),
        loadRetentionJobs(),
        loadGDPRRequests()
      ]);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadRetentionPolicies = async () => {
    const { data, error } = await supabase
      .from('data_retention_policies')
      .select('*')
      .order('data_type');

    if (error) throw error;
    setPolicies(data || []);
  };

  const loadRetentionJobs = async () => {
    const { data, error } = await supabase
      .from('data_retention_jobs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;
    setJobs(data || []);
  };

  const loadGDPRRequests = async () => {
    const { data, error } = await supabase
      .from('gdpr_requests')
      .select('*')
      .order('requested_at', { ascending: false })
      .limit(50);

    if (error) throw error;
    setGdprRequests(data || []);
  };

  const updatePolicy = async (policyId: string, updates: Partial<RetentionPolicy>) => {
    try {
      const { error } = await supabase
        .from('data_retention_policies')
        .update(updates)
        .eq('id', policyId);

      if (error) throw error;
      
      await loadRetentionPolicies();
    } catch (error) {
      console.error('Error updating policy:', error);
    }
  };

  const runRetentionCleanup = async (dataType?: string) => {
    try {
      const response = await supabase.functions.invoke('data-retention-manager', {
        body: {
          action: 'run_retention_cleanup',
          data_type: dataType,
          force_run: true
        }
      });

      if (response.error) throw response.error;
      
      await loadRetentionJobs();
    } catch (error) {
      console.error('Error running cleanup:', error);
    }
  };

  const processGDPRDeletion = async (userId: string, reason: string) => {
    try {
      const response = await supabase.functions.invoke('data-retention-manager', {
        body: {
          action: 'gdpr_delete_user_data',
          user_id: userId,
          reason
        }
      });

      if (response.error) throw response.error;
      
      await loadGDPRRequests();
    } catch (error) {
      console.error('Error processing GDPR deletion:', error);
    }
  };

  const exportUserData = async (userId: string) => {
    try {
      const response = await supabase.functions.invoke('data-retention-manager', {
        body: {
          action: 'export_user_data',
          user_id: userId
        }
      });

      if (response.error) throw response.error;
      
      // Download the exported data
      const blob = new Blob([JSON.stringify(response.data, null, 2)], {
        type: 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `user-data-${userId}-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
    } catch (error) {
      console.error('Error exporting user data:', error);
    }
  };

  const getStatusBadge = (status: string) => {
    const config = {
      pending: { color: 'bg-yellow-100 text-yellow-700', icon: Clock },
      running: { color: 'bg-blue-100 text-blue-700', icon: Play },
      completed: { color: 'bg-green-100 text-green-700', icon: CheckCircle },
      failed: { color: 'bg-red-100 text-red-700', icon: AlertTriangle }
    };

    const { color, icon: Icon } = config[status as keyof typeof config] || config.pending;

    return (
      <Badge className={color}>
        <Icon className="h-3 w-3 mr-1" />
        {statusLabels[status] || status}
      </Badge>
    );
  };

  const formatDuration = (days: number) => {
    if (days < 30) return `${days} ימים`;
    if (days < 365) return `${Math.round(days / 30)} חודשים`;
    return `${Math.round(days / 365)} שנים`;
  };

  const renderPoliciesTab = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">מדיניות שמירת נתונים</h3>
        <Button onClick={() => runRetentionCleanup()}>
          <Play className="h-4 w-4 mr-1" />
          הרץ ניקוי כללי
        </Button>
      </div>

      <div className="grid gap-4">
        {policies.map(policy => (
          <Card key={policy.id}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h4 className="font-medium">{dataTypeLabels[policy.data_type] || policy.data_type}</h4>
                  <p className="text-sm text-gray-600">
                    שמירה: {formatDuration(policy.retention_days)}
                    {policy.anonymize_after_days && ` • אנונימיזציה: ${formatDuration(policy.anonymize_after_days)}`}
                    {policy.hard_delete_after_days && ` • מחיקה קשה: ${formatDuration(policy.hard_delete_after_days)}`}
                  </p>
                </div>
                
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <Switch
                    checked={policy.is_active}
                    onCheckedChange={(checked) => updatePolicy(policy.id, { is_active: checked })}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingPolicy(policy)}
                  >
                    <Settings className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => runRetentionCleanup(policy.data_type)}
                  >
                    <Play className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">סטטוס:</span>
                  <div className="mt-1">
                    {policy.is_active ? (
                      <Badge className="bg-green-100 text-green-700">פעיל</Badge>
                    ) : (
                      <Badge className="bg-gray-100 text-gray-700">לא פעיל</Badge>
                    )}
                  </div>
                </div>
                
                <div>
                  <span className="text-gray-600">ניקוי אוטומטי:</span>
                  <div className="mt-1">
                    {policy.auto_cleanup_enabled ? (
                      <Badge className="bg-blue-100 text-blue-700">מופעל</Badge>
                    ) : (
                      <Badge className="bg-gray-100 text-gray-700">מבוטל</Badge>
                    )}
                  </div>
                </div>
                
                <div>
                  <span className="text-gray-600">ניקוי אחרון:</span>
                  <div className="mt-1 text-sm">
                    {policy.last_cleanup_at 
                      ? new Date(policy.last_cleanup_at).toLocaleDateString('he-IL')
                      : 'אף פעם'
                    }
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderJobsTab = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">משימות שמירת נתונים</h3>
        <Button variant="outline" onClick={loadRetentionJobs}>
          <RotateCcw className="h-4 w-4 mr-1" />
          רענן
        </Button>
      </div>

      <div className="space-y-3">
        {jobs.map(job => (
          <Card key={job.id}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4 rtl:space-x-reverse">
                  <div>
                    <div className="flex items-center space-x-2 rtl:space-x-reverse">
                      <span className="font-medium">
                        {jobTypeLabels[job.job_type]} - {dataTypeLabels[job.data_type]}
                      </span>
                      {getStatusBadge(job.status)}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                      נוצר: {new Date(job.created_at).toLocaleString('he-IL')}
                      {job.completed_at && (
                        <> • הושלם: {new Date(job.completed_at).toLocaleString('he-IL')}</>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="text-right text-sm">
                  <div>עובד: {job.records_processed}</div>
                  <div>נמחק: {job.records_deleted}</div>
                  <div>אנונימי: {job.records_anonymized}</div>
                </div>
              </div>
              
              {job.error_message && (
                <Alert variant="destructive" className="mt-3">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>{job.error_message}</AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderGDPRTab = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">בקשות GDPR</h3>
        <div className="flex space-x-2 rtl:space-x-reverse">
          <Button variant="outline">
            <UserX className="h-4 w-4 mr-1" />
            בקשת מחיקה
          </Button>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-1" />
            ייצוא נתונים
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        {gdprRequests.map(request => (
          <Card key={request.id}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <span className="font-medium">
                      {request.request_type === 'deletion' ? 'מחיקת נתונים' : 
                       request.request_type === 'export' ? 'ייצוא נתונים' : 'תיקון נתונים'}
                    </span>
                    {getStatusBadge(request.status)}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    נבקש: {new Date(request.requested_at).toLocaleString('he-IL')}
                    {request.reason && <> • סיבה: {request.reason}</>}
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <Button variant="outline" size="sm">
                    <Eye className="h-4 w-4" />
                  </Button>
                  {request.request_type === 'export' && request.status === 'completed' && (
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => exportUserData(request.user_id)}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
              
              {request.error_message && (
                <Alert variant="destructive" className="mt-3">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>{request.error_message}</AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center space-x-2 rtl:space-x-reverse">
            <Database className="h-6 w-6 text-blue-600" />
            <span>ניהול שמירת נתונים</span>
          </h1>
          <p className="text-gray-600 mt-1">
            ניהול מדיניות שמירה, אנונימיזציה ותאימות GDPR
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b">
        <nav className="flex space-x-8 rtl:space-x-reverse">
          <button
            onClick={() => setActiveTab('policies')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'policies'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            מדיניות שמירה
          </button>
          <button
            onClick={() => setActiveTab('jobs')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'jobs'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            משימות ניקוי
          </button>
          <button
            onClick={() => setActiveTab('gdpr')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'gdpr'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            בקשות GDPR
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'policies' && renderPoliciesTab()}
      {activeTab === 'jobs' && renderJobsTab()}
      {activeTab === 'gdpr' && renderGDPRTab()}

      {/* Policy Edit Modal */}
      {editingPolicy && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>עריכת מדיניות שמירה</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium">סוג נתונים</label>
                <p className="text-sm text-gray-600">
                  {dataTypeLabels[editingPolicy.data_type]}
                </p>
              </div>
              
              <div>
                <label className="text-sm font-medium">ימי שמירה</label>
                <Input
                  type="number"
                  value={editingPolicy.retention_days}
                  onChange={(e) => setEditingPolicy({
                    ...editingPolicy,
                    retention_days: parseInt(e.target.value)
                  })}
                />
              </div>
              
              <div>
                <label className="text-sm font-medium">ימים לאנונימיזציה (אופציונלי)</label>
                <Input
                  type="number"
                  value={editingPolicy.anonymize_after_days || ''}
                  onChange={(e) => setEditingPolicy({
                    ...editingPolicy,
                    anonymize_after_days: e.target.value ? parseInt(e.target.value) : undefined
                  })}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">ניקוי אוטומטי</label>
                <Switch
                  checked={editingPolicy.auto_cleanup_enabled}
                  onCheckedChange={(checked) => setEditingPolicy({
                    ...editingPolicy,
                    auto_cleanup_enabled: checked
                  })}
                />
              </div>
              
              <div className="flex justify-end space-x-2 rtl:space-x-reverse">
                <Button
                  variant="outline"
                  onClick={() => setEditingPolicy(null)}
                >
                  ביטול
                </Button>
                <Button
                  onClick={async () => {
                    await updatePolicy(editingPolicy.id, {
                      retention_days: editingPolicy.retention_days,
                      anonymize_after_days: editingPolicy.anonymize_after_days,
                      auto_cleanup_enabled: editingPolicy.auto_cleanup_enabled
                    });
                    setEditingPolicy(null);
                  }}
                >
                  שמור
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};