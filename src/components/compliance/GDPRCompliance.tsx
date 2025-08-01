import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Shield, 
  UserCheck, 
  Download,
  Trash2,
  FileText,
  AlertTriangle,
  CheckCircle,
  Clock,
  Eye,
  Mail,
  Lock,
  Users
} from 'lucide-react';
import { supabase } from '@/lib/auth';
import CustomAlert from '@/components/ui/custom-alert';

interface ComplianceSettings {
  id: string;
  organization_id: string;
  gdpr_enabled: boolean;
  ccpa_enabled: boolean;
  data_processing_lawful_basis: string;
  consent_required: boolean;
  retention_notice_days: number;
  auto_anonymize_enabled: boolean;
  data_export_format: 'json' | 'csv' | 'xml';
  settings: Record<string, any>;
  created_at: string;
  updated_at: string;
}

interface DataSubject {
  id: string;
  email: string;
  full_name: string;
  consent_status: 'granted' | 'withdrawn' | 'pending';
  consent_date?: string;
  data_categories: string[];
  retention_period?: number;
  last_activity?: string;
}

interface GDPRRequest {
  id: string;
  user_id: string;
  request_type: 'export' | 'deletion' | 'rectification' | 'portability' | 'restriction';
  status: 'pending' | 'processing' | 'completed' | 'rejected';
  reason?: string;
  requested_at: string;
  processed_at?: string;
  completed_at?: string;
  response_data?: any;
  notes?: string;
}

const lawfulBasisOptions = [
  { value: 'consent', label: 'הסכמה' },
  { value: 'contract', label: 'חוזה' },
  { value: 'legal_obligation', label: 'חובה חוקית' },
  { value: 'vital_interests', label: 'אינטרסים חיוניים' },
  { value: 'public_task', label: 'משימה ציבורית' },
  { value: 'legitimate_interest', label: 'אינטרס לגיטימי' }
];

const requestTypeLabels = {
  export: 'ייצוא נתונים',
  deletion: 'מחיקת נתונים',
  rectification: 'תיקון נתונים',
  portability: 'ניידות נתונים',
  restriction: 'הגבלת עיבוד'
};

const statusLabels = {
      pending: 'Pending',
      processing: 'Processing',
    completed: 'Completed',
          rejected: 'Rejected'
};

export const GDPRCompliance: React.FC = () => {
  const [settings, setSettings] = useState<ComplianceSettings | null>(null);
  const [dataSubjects, setDataSubjects] = useState<DataSubject[]>([]);
  const [gdprRequests, setGdprRequests] = useState<GDPRRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'settings' | 'subjects' | 'requests'>('settings');
  
  // Custom alert state
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    title: '',
    message: '',
    type: 'info' as const
  });

  const showAlert = (title: string, message: string, type: 'info' | 'warning' | 'error' | 'success' = 'info') => {
    setAlertConfig({ title, message, type });
    setAlertOpen(true);
  };

  const [newRequestForm, setNewRequestForm] = useState({
    user_email: '',
    request_type: 'export' as const,
    reason: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        loadComplianceSettings(),
        loadDataSubjects(),
        loadGDPRRequests()
      ]);
    } catch (error) {
      console.error('Error loading GDPR data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadComplianceSettings = async () => {
    const { data, error } = await supabase
      .from('compliance_settings')
      .select('*')
      .single();

    if (error && error.code !== 'PGRST116') { // Not found is OK
      throw error;
    }

    setSettings(data);
  };

  const loadDataSubjects = async () => {
    // This would load actual data subjects from the users table
    // For now, we'll use mock data
    const mockSubjects: DataSubject[] = [
      {
        id: '1',
        email: 'user1@example.com',
        full_name: 'יוסי כהן',
        consent_status: 'granted',
        consent_date: '2024-01-15',
        data_categories: ['profile', 'calls', 'analytics'],
        retention_period: 1095,
        last_activity: '2024-01-20'
      },
      {
        id: '2',
        email: 'user2@example.com',
        full_name: 'שרה לוי',
        consent_status: 'pending',
        data_categories: ['profile', 'calls'],
        retention_period: 365,
        last_activity: '2024-01-18'
      }
    ];

    setDataSubjects(mockSubjects);
  };

  const loadGDPRRequests = async () => {
    const { data, error } = await supabase
      .from('gdpr_requests')
      .select('*')
      .order('requested_at', { ascending: false });

    if (error) throw error;
    setGdprRequests(data || []);
  };

  const updateSettings = async (updates: Partial<ComplianceSettings>) => {
    try {
      if (settings) {
        const { error } = await supabase
          .from('compliance_settings')
          .update(updates)
          .eq('id', settings.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('compliance_settings')
          .insert(updates);

        if (error) throw error;
      }

      await loadComplianceSettings();
    } catch (error) {
      console.error('Error updating settings:', error);
    }
  };

  const submitGDPRRequest = async () => {
    try {
      // Find user by email
      const { data: user, error: userError } = await supabase
        .from('users')
        .select('id')
        .eq('email', newRequestForm.user_email)
        .single();

      if (userError) {
        showAlert('User Not Found', 'User not found', 'error');
        return;
      }

      const { error } = await supabase
        .from('gdpr_requests')
        .insert({
          user_id: user.id,
          request_type: newRequestForm.request_type,
          reason: newRequestForm.reason,
          status: 'pending'
        });

      if (error) throw error;

      setNewRequestForm({
        user_email: '',
        request_type: 'export',
        reason: ''
      });

      await loadGDPRRequests();
    } catch (error) {
      console.error('Error submitting GDPR request:', error);
    }
  };

  const processGDPRRequest = async (requestId: string, action: 'approve' | 'reject', notes?: string) => {
    try {
      const request = gdprRequests.find(r => r.id === requestId);
      if (!request) return;

      if (action === 'approve') {
        // Call the data retention manager function
        const response = await supabase.functions.invoke('data-retention-manager', {
          body: {
            action: request.request_type === 'deletion' ? 'gdpr_delete_user_data' : 'export_user_data',
            user_id: request.user_id,
            reason: request.reason
          }
        });

        if (response.error) throw response.error;

        // Update request status
        await supabase
          .from('gdpr_requests')
          .update({
            status: 'completed',
            processed_at: new Date().toISOString(),
            completed_at: new Date().toISOString(),
            response_data: response.data,
            notes
          })
          .eq('id', requestId);
      } else {
        // Reject request
        await supabase
          .from('gdpr_requests')
          .update({
            status: 'rejected',
            processed_at: new Date().toISOString(),
            completed_at: new Date().toISOString(),
            notes
          })
          .eq('id', requestId);
      }

      await loadGDPRRequests();
    } catch (error) {
      console.error('Error processing GDPR request:', error);
    }
  };

  const getStatusBadge = (status: string) => {
    const config = {
      pending: { color: 'bg-yellow-100 text-yellow-700', icon: Clock },
      processing: { color: 'bg-blue-100 text-blue-700', icon: Clock },
      completed: { color: 'bg-green-100 text-green-700', icon: CheckCircle },
      rejected: { color: 'bg-red-100 text-red-700', icon: AlertTriangle }
    };

    const { color, icon: Icon } = config[status as keyof typeof config] || config.pending;

    return (
      <Badge className={color}>
        <Icon className="h-3 w-3 mr-1" />
        {statusLabels[status as keyof typeof statusLabels] || status}
      </Badge>
    );
  };

  const getConsentBadge = (status: string) => {
    const config = {
      granted: { color: 'bg-green-100 text-green-700', label: 'ניתנה' },
      withdrawn: { color: 'bg-red-100 text-red-700', label: 'נמשכה' },
      pending: { color: 'bg-yellow-100 text-yellow-700', label: 'ממתינה' }
    };

    const { color, label } = config[status as keyof typeof config] || config.pending;

    return <Badge className={color}>{label}</Badge>;
  };

  const renderSettingsTab = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>הגדרות תאימות כלליות</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">GDPR מופעל</label>
              <Switch
                checked={settings?.gdpr_enabled || false}
                onCheckedChange={(checked) => updateSettings({ gdpr_enabled: checked })}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">CCPA מופעל</label>
              <Switch
                checked={settings?.ccpa_enabled || false}
                onCheckedChange={(checked) => updateSettings({ ccpa_enabled: checked })}
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium block mb-2">בסיס חוקי לעיבוד נתונים</label>
            <Select
              value={settings?.data_processing_lawful_basis || 'legitimate_interest'}
              onValueChange={(value) => updateSettings({ data_processing_lawful_basis: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {lawfulBasisOptions.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">הסכמה נדרשת</label>
              <Switch
                checked={settings?.consent_required || false}
                onCheckedChange={(checked) => updateSettings({ consent_required: checked })}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">אנונימיזציה אוטומטית</label>
              <Switch
                checked={settings?.auto_anonymize_enabled || false}
                onCheckedChange={(checked) => updateSettings({ auto_anonymize_enabled: checked })}
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium block mb-2">ימי התראה לפני מחיקה</label>
            <Input
              type="number"
              value={settings?.retention_notice_days || 30}
              onChange={(e) => updateSettings({ retention_notice_days: parseInt(e.target.value) })}
            />
          </div>

          <div>
            <label className="text-sm font-medium block mb-2">פורמט ייצוא נתונים</label>
            <Select
              value={settings?.data_export_format || 'json'}
              onValueChange={(value) => updateSettings({ data_export_format: value as any })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="json">JSON</SelectItem>
                <SelectItem value="csv">CSV</SelectItem>
                <SelectItem value="xml">XML</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Alert>
        <Shield className="h-4 w-4" />
        <AlertDescription>
          הגדרות אלו משפיעות על אופן עיבוד הנתונים בכל המערכת. שינויים יכנסו לתוקף מיידית.
        </AlertDescription>
      </Alert>
    </div>
  );

  const renderSubjectsTab = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">נושאי נתונים</h3>
        <Button>
          <Mail className="h-4 w-4 mr-1" />
          שלח בקשת הסכמה
        </Button>
      </div>

      <div className="space-y-3">
        {dataSubjects.map(subject => (
          <Card key={subject.id}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <span className="font-medium">{subject.full_name}</span>
                    <span className="text-gray-600">({subject.email})</span>
                    {getConsentBadge(subject.consent_status)}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    קטגוריות נתונים: {subject.data_categories.join(', ')}
                    {subject.consent_date && (
                      <> • הסכמה: {new Date(subject.consent_date).toLocaleDateString('he-IL')}</>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <Button variant="outline" size="sm">
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" className="text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderRequestsTab = () => (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>בקשה חדשה</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <Input
              placeholder="אימייל משתמש"
              value={newRequestForm.user_email}
              onChange={(e) => setNewRequestForm({
                ...newRequestForm,
                user_email: e.target.value
              })}
            />
            
            <Select
              value={newRequestForm.request_type}
              onValueChange={(value) => setNewRequestForm({
                ...newRequestForm,
                request_type: value as any
              })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(requestTypeLabels).map(([key, label]) => (
                  <SelectItem key={key} value={key}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Button onClick={submitGDPRRequest}>
              שלח בקשה
            </Button>
          </div>
          
          <Textarea
            placeholder="סיבה לבקשה (אופציונלי)"
            value={newRequestForm.reason}
            onChange={(e) => setNewRequestForm({
              ...newRequestForm,
              reason: e.target.value
            })}
          />
        </CardContent>
      </Card>

      <div className="space-y-3">
        {gdprRequests.map(request => (
          <Card key={request.id}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <span className="font-medium">
                      {requestTypeLabels[request.request_type as keyof typeof requestTypeLabels]}
                    </span>
                    {getStatusBadge(request.status)}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    נבקש: {new Date(request.requested_at).toLocaleString('he-IL')}
                    {request.reason && <> • {request.reason}</>}
                  </div>
                  {request.notes && (
                    <div className="text-sm text-gray-600 mt-1">
                      Notes: {request.notes}
                    </div>
                  )}
                </div>
                
                {request.status === 'pending' && (
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <Button
                      size="sm"
                      onClick={() => processGDPRRequest(request.id, 'approve')}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => processGDPRRequest(request.id, 'reject')}
                    >
                      Reject
                    </Button>
                  </div>
                )}
              </div>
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
            <Shield className="h-6 w-6 text-blue-600" />
            <span>GDPR Compliance</span>
          </h1>
          <p className="text-gray-600 mt-1">
            Manage compliance with the General Data Protection Regulation (GDPR)
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b">
        <nav className="flex space-x-8 rtl:space-x-reverse">
          <button
            onClick={() => setActiveTab('settings')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'settings'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Settings
          </button>
          <button
            onClick={() => setActiveTab('subjects')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'subjects'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Data Subjects
          </button>
          <button
            onClick={() => setActiveTab('requests')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'requests'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            GDPR Requests
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'settings' && renderSettingsTab()}
      {activeTab === 'subjects' && renderSubjectsTab()}
      {activeTab === 'requests' && renderRequestsTab()}

      {/* Custom Alert */}
      <CustomAlert
        open={alertOpen}
        onOpenChange={setAlertOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        confirmText="OK"
      />
    </div>
  );
};