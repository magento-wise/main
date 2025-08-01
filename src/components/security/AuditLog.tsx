import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { 
  Shield, 
  Search, 
  Filter,
  Calendar as CalendarIcon,
  User,
  Activity,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Eye,
  Download,
  RefreshCw
} from 'lucide-react';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import { supabase } from '@/lib/auth';

interface AuditLogEntry {
  id: string;
  user_id: string;
  user?: {
    full_name: string;
    email: string;
    avatar_url?: string;
  };
  action: string;
  resource_type: string;
  resource_id?: string;
  old_values?: Record<string, any>;
  new_values?: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
  success: boolean;
  error_message?: string;
  created_at: string;
}

interface AuditLogFilters {
  user_id?: string;
  action?: string;
  resource_type?: string;
  success?: boolean;
  date_from?: Date;
  date_to?: Date;
  search?: string;
}

const actionLabels: Record<string, string> = {
  'LOGIN': 'התחברות',
  'LOGOUT': 'התנתקות',
  'CREATE': 'יצירה',
  'UPDATE': 'עדכון',
  'DELETE': 'מחיקה',
  'VIEW': 'צפייה',
  'EXPORT': 'ייצוא',
  'IMPORT': 'ייבוא',
  'DOWNLOAD': 'הורדה',
  'UPLOAD': 'העלאה'
};

const resourceLabels: Record<string, string> = {
  'auth': 'אימות',
  'sales_call': 'שיחת מכירות',
  'user': 'משתמש',
  'report': 'דוח',
  'organization': 'ארגון',
      'settings': 'Settings'
};

export const AuditLog: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AuditLogFilters>({});
  const [selectedEntry, setSelectedEntry] = useState<AuditLogEntry | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    loadAuditLogs();
  }, [filters]);

  const loadAuditLogs = async () => {
    try {
      setLoading(true);
      
      let query = supabase
        .from('audit_logs')
        .select(`
          *,
          user:users(full_name, email, avatar_url)
        `)
        .order('created_at', { ascending: false })
        .limit(100);

      // Apply filters
      if (filters.user_id) {
        query = query.eq('user_id', filters.user_id);
      }
      
      if (filters.action) {
        query = query.eq('action', filters.action);
      }
      
      if (filters.resource_type) {
        query = query.eq('resource_type', filters.resource_type);
      }
      
      if (filters.success !== undefined) {
        query = query.eq('success', filters.success);
      }
      
      if (filters.date_from) {
        query = query.gte('created_at', filters.date_from.toISOString());
      }
      
      if (filters.date_to) {
        query = query.lte('created_at', filters.date_to.toISOString());
      }
      
      if (filters.search) {
        query = query.or(`action.ilike.%${filters.search}%,resource_type.ilike.%${filters.search}%`);
      }

      const { data, error } = await query;
      
      if (error) throw error;
      
      setLogs(data || []);
    } catch (error) {
      console.error('Error loading audit logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateFilter = (key: keyof AuditLogFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({});
  };

  const exportLogs = async () => {
    try {
      const csvContent = generateCSV(logs);
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `audit-logs-${format(new Date(), 'yyyy-MM-dd')}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Error exporting logs:', error);
    }
  };

  const generateCSV = (logs: AuditLogEntry[]): string => {
    const headers = ['תאריך', 'משתמש', 'פעולה', 'משאב', 'סטטוס', 'כתובת IP'];
    const rows = logs.map(log => [
      format(new Date(log.created_at), 'dd/MM/yyyy HH:mm:ss'),
      log.user?.full_name || 'לא ידוע',
      actionLabels[log.action] || log.action,
      resourceLabels[log.resource_type] || log.resource_type,
      log.success ? 'הצליח' : 'נכשל',
      log.ip_address || 'לא ידוע'
    ]);
    
    return [headers, ...rows].map(row => row.join(',')).join('\n');
  };

  const getActionIcon = (action: string, success: boolean) => {
    if (!success) {
      return <XCircle className="h-4 w-4 text-red-500" />;
    }
    
    switch (action) {
      case 'LOGIN':
      case 'LOGOUT':
        return <User className="h-4 w-4 text-blue-500" />;
      case 'CREATE':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'UPDATE':
        return <Activity className="h-4 w-4 text-yellow-500" />;
      case 'DELETE':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Activity className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (success: boolean) => {
    return (
      <Badge className={success ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
        {success ? 'הצליח' : 'נכשל'}
      </Badge>
    );
  };

  const formatUserAgent = (userAgent?: string) => {
    if (!userAgent) return 'לא ידוע';
    
    // Simple user agent parsing
    if (userAgent.includes('Chrome')) return 'Chrome';
    if (userAgent.includes('Firefox')) return 'Firefox';
    if (userAgent.includes('Safari')) return 'Safari';
    if (userAgent.includes('Edge')) return 'Edge';
    
    return 'דפדפן אחר';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center space-x-2 rtl:space-x-reverse">
            <Shield className="h-6 w-6 text-blue-600" />
            <span>יומן ביקורת</span>
          </h1>
          <p className="text-gray-600 mt-1">
            Track all system activities for security and audit purposes
          </p>
        </div>
        
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <Button variant="outline" onClick={loadAuditLogs}>
            <RefreshCw className="h-4 w-4 mr-1" />
            רענן
          </Button>
          <Button variant="outline" onClick={exportLogs}>
            <Download className="h-4 w-4 mr-1" />
            ייצא
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <Input
                placeholder="חיפוש..."
                value={filters.search || ''}
                onChange={(e) => updateFilter('search', e.target.value)}
                className="w-full"
              />
            </div>
            
            <Select value={filters.action || ''} onValueChange={(value) => updateFilter('action', value || undefined)}>
              <SelectTrigger>
                <SelectValue placeholder="פעולה" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">כל הפעולות</SelectItem>
                {Object.entries(actionLabels).map(([key, label]) => (
                  <SelectItem key={key} value={key}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={filters.resource_type || ''} onValueChange={(value) => updateFilter('resource_type', value || undefined)}>
              <SelectTrigger>
                <SelectValue placeholder="סוג משאב" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">כל המשאבים</SelectItem>
                {Object.entries(resourceLabels).map(([key, label]) => (
                  <SelectItem key={key} value={key}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={filters.success?.toString() || ''} onValueChange={(value) => updateFilter('success', value ? value === 'true' : undefined)}>
              <SelectTrigger>
                <SelectValue placeholder="סטטוס" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">כל הסטטוסים</SelectItem>
                <SelectItem value="true">הצליח</SelectItem>
                <SelectItem value="false">נכשל</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex items-center justify-between mt-4">
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm">
                    <CalendarIcon className="h-4 w-4 mr-1" />
                    {filters.date_from ? format(filters.date_from, 'dd/MM/yyyy') : 'מתאריך'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={filters.date_from}
                    onSelect={(date) => updateFilter('date_from', date)}
                  />
                </PopoverContent>
              </Popover>
              
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm">
                    <CalendarIcon className="h-4 w-4 mr-1" />
                    {filters.date_to ? format(filters.date_to, 'dd/MM/yyyy') : 'עד תאריך'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={filters.date_to}
                    onSelect={(date) => updateFilter('date_to', date)}
                  />
                </PopoverContent>
              </Popover>
            </div>
            
            <Button variant="outline" size="sm" onClick={clearFilters}>
              נקה פילטרים
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Logs Table */}
      <Card>
        <CardHeader>
          <CardTitle>רשומות ביקורת ({logs.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-8">
              <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">לא נמצאו רשומות ביקורת</p>
            </div>
          ) : (
            <div className="space-y-2">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 cursor-pointer"
                  onClick={() => {
                    setSelectedEntry(log);
                    setShowDetails(true);
                  }}
                >
                  <div className="flex items-center space-x-4 rtl:space-x-reverse">
                    {getActionIcon(log.action, log.success)}
                    
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={log.user?.avatar_url} />
                      <AvatarFallback>
                        {log.user?.full_name?.split(' ').map(n => n[0]).join('') || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    
                    <div>
                      <div className="flex items-center space-x-2 rtl:space-x-reverse">
                        <span className="font-medium">
                          {log.user?.full_name || 'משתמש לא ידוע'}
                        </span>
                        <span className="text-gray-600">
                          {actionLabels[log.action] || log.action}
                        </span>
                        <span className="text-gray-600">
                          {resourceLabels[log.resource_type] || log.resource_type}
                        </span>
                      </div>
                      <div className="text-sm text-gray-500">
                        {format(new Date(log.created_at), 'dd/MM/yyyy HH:mm:ss', { locale: he })}
                        {log.ip_address && ` • ${log.ip_address}`}
                        {log.user_agent && ` • ${formatUserAgent(log.user_agent)}`}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    {getStatusBadge(log.success)}
                    <Button variant="ghost" size="sm">
                      <Eye className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Details Modal would go here */}
      {showDetails && selectedEntry && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-2xl max-h-[80vh] overflow-y-auto">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>פרטי רשומת ביקורת</span>
                <Button variant="ghost" size="sm" onClick={() => setShowDetails(false)}>
                  ✕
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">משתמש:</label>
                  <p>{selectedEntry.user?.full_name || 'לא ידוע'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">פעולה:</label>
                  <p>{actionLabels[selectedEntry.action] || selectedEntry.action}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">משאב:</label>
                  <p>{resourceLabels[selectedEntry.resource_type] || selectedEntry.resource_type}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">סטטוס:</label>
                  <p>{selectedEntry.success ? 'הצליח' : 'נכשל'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">תאריך:</label>
                  <p>{format(new Date(selectedEntry.created_at), 'dd/MM/yyyy HH:mm:ss')}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">כתובת IP:</label>
                  <p>{selectedEntry.ip_address || 'לא ידוע'}</p>
                </div>
              </div>
              
              {selectedEntry.error_message && (
                <div>
                  <label className="text-sm font-medium text-red-600">הודעת שגיאה:</label>
                  <p className="text-red-600">{selectedEntry.error_message}</p>
                </div>
              )}
              
              {selectedEntry.old_values && (
                <div>
                  <label className="text-sm font-medium">ערכים קודמים:</label>
                  <pre className="bg-gray-100 p-2 rounded text-xs overflow-x-auto">
                    {JSON.stringify(selectedEntry.old_values, null, 2)}
                  </pre>
                </div>
              )}
              
              {selectedEntry.new_values && (
                <div>
                  <label className="text-sm font-medium">ערכים חדשים:</label>
                  <pre className="bg-gray-100 p-2 rounded text-xs overflow-x-auto">
                    {JSON.stringify(selectedEntry.new_values, null, 2)}
                  </pre>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};