import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  History, 
  Download, 
  Mail, 
  Eye,
  Trash2,
  FileText,
  Calendar,
  Clock,
  User,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2
} from 'lucide-react';

interface ReportHistoryItem {
  id: string;
  name: string;
  type: 'manual' | 'scheduled';
  templateName: string;
  format: 'pdf' | 'excel' | 'csv';
  status: 'completed' | 'failed' | 'processing';
  createdAt: Date;
  completedAt?: Date;
  createdBy: string;
  fileSize?: string;
  downloadCount: number;
  recipients?: string[];
  error?: string;
}

const mockHistory: ReportHistoryItem[] = [
  {
    id: '1',
    name: 'דוח ביצועים שבועי - 15-22 ינואר',
    type: 'scheduled',
    templateName: 'דוח ביצועים שבועי',
    format: 'pdf',
    status: 'completed',
    createdAt: new Date('2024-01-22T09:00:00'),
    completedAt: new Date('2024-01-22T09:02:30'),
    createdBy: 'מערכת',
    fileSize: '2.4 MB',
    downloadCount: 3,
    recipients: ['manager@company.com', 'sales@company.com']
  },
  {
    id: '2',
    name: 'ניתוח מפורט לקוח ABC',
    type: 'manual',
    templateName: 'ניתוח מפורט לקוחות',
    format: 'excel',
    status: 'completed',
    createdAt: new Date('2024-01-21T14:30:00'),
    completedAt: new Date('2024-01-21T14:33:15'),
    createdBy: 'יוסי כהן',
    fileSize: '1.8 MB',
    downloadCount: 1
  },
  {
    id: '3',
    name: 'דוח השוואתי Q4 2023',
    type: 'manual',
    templateName: 'השוואת אנשי מכירות',
    format: 'pdf',
    status: 'processing',
    createdAt: new Date('2024-01-21T10:15:00'),
    createdBy: 'שרה לוי',
    downloadCount: 0
  },
  {
    id: '4',
    name: 'סיכום יומי - 20 ינואר',
    type: 'scheduled',
    templateName: 'דוח סיכום',
    format: 'csv',
    status: 'failed',
    createdAt: new Date('2024-01-20T18:00:00'),
    createdBy: 'מערכת',
    downloadCount: 0,
    recipients: ['team-lead@company.com'],
    error: 'שגיאה בחיבור למסד הנתונים'
  }
];

const statusConfig = {
  completed: { 
    label: 'הושלם', 
    color: 'bg-green-100 text-green-700', 
    icon: CheckCircle 
  },
  failed: { 
    label: 'נכשל', 
    color: 'bg-red-100 text-red-700', 
    icon: XCircle 
  },
  processing: { 
    label: 'בעיבוד', 
    color: 'bg-blue-100 text-blue-700', 
    icon: Loader2 
  }
};

const typeLabels = {
  manual: 'ידני',
  scheduled: 'מתוזמן'
};

export const ReportHistory: React.FC = () => {
  const [history, setHistory] = useState<ReportHistoryItem[]>(mockHistory);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const filteredHistory = history.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.templateName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.createdBy.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchesType = typeFilter === 'all' || item.type === typeFilter;
    
    return matchesSearch && matchesStatus && matchesType;
  });

  const downloadReport = (item: ReportHistoryItem) => {
    if (item.status !== 'completed') return;
    
    // Update download count
    setHistory(prev => prev.map(h => 
      h.id === item.id 
        ? { ...h, downloadCount: h.downloadCount + 1 }
        : h
    ));
    
    // Simulate file download
    const blob = new Blob(['Mock report content'], { 
      type: item.format === 'pdf' ? 'application/pdf' : 
            item.format === 'excel' ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' :
            'text/csv'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${item.name}.${item.format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const resendReport = (item: ReportHistoryItem) => {
    // TODO: Implement email resending
    console.log('Resending report:', item.id);
  };

  const deleteReport = (itemId: string) => {
    setHistory(prev => prev.filter(item => item.id !== itemId));
  };

  const retryReport = (itemId: string) => {
    setHistory(prev => prev.map(item => 
      item.id === itemId 
        ? { ...item, status: 'processing' as const, error: undefined }
        : item
    ));
    
    // Simulate retry
    setTimeout(() => {
      setHistory(prev => prev.map(item => 
        item.id === itemId 
          ? { 
              ...item, 
              status: 'completed' as const, 
              completedAt: new Date(),
              fileSize: '2.1 MB'
            }
          : item
      ));
    }, 3000);
  };

  const formatDuration = (start: Date, end?: Date) => {
    if (!end) return '-';
    const diffMs = end.getTime() - start.getTime();
    const diffSeconds = Math.floor(diffMs / 1000);
    const minutes = Math.floor(diffSeconds / 60);
    const seconds = diffSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-semibold">היסטוריית דוחות</h2>
        <p className="text-gray-600 text-sm mt-1">
          צפה בדוחות שנוצרו בעבר והורד אותם שוב
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="חיפוש דוחות..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">כל הסטטוסים</SelectItem>
                  <SelectItem value="completed">הושלם</SelectItem>
                  <SelectItem value="processing">בעיבוד</SelectItem>
                  <SelectItem value="failed">נכשל</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">כל הסוגים</SelectItem>
                  <SelectItem value="manual">ידני</SelectItem>
                  <SelectItem value="scheduled">מתוזמן</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* History List */}
      <div className="space-y-4">
        {filteredHistory.map(item => {
          const statusInfo = statusConfig[item.status];
          const StatusIcon = statusInfo.icon;
          
          return (
            <Card key={item.id}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 rtl:space-x-reverse mb-2">
                      <h3 className="text-lg font-medium">{item.name}</h3>
                      <Badge className={statusInfo.color}>
                        <StatusIcon className={`h-3 w-3 mr-1 ${item.status === 'processing' ? 'animate-spin' : ''}`} />
                        {statusInfo.label}
                      </Badge>
                      <Badge variant="outline">
                        {typeLabels[item.type]}
                      </Badge>
                      <Badge variant="outline" className="uppercase">
                        {item.format}
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm text-gray-600">
                      <div>
                        <div className="font-medium text-gray-900 mb-1">תבנית</div>
                        <div>{item.templateName}</div>
                      </div>
                      
                      <div>
                        <div className="font-medium text-gray-900 mb-1">נוצר על ידי</div>
                        <div className="flex items-center space-x-1 rtl:space-x-reverse">
                          <User className="h-4 w-4" />
                          <span>{item.createdBy}</span>
                        </div>
                      </div>
                      
                      <div>
                        <div className="font-medium text-gray-900 mb-1">תאריך יצירה</div>
                        <div className="flex items-center space-x-1 rtl:space-x-reverse">
                          <Calendar className="h-4 w-4" />
                          <span>{item.createdAt.toLocaleDateString('he-IL')}</span>
                          <span>{item.createdAt.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      </div>
                      
                      <div>
                        <div className="font-medium text-gray-900 mb-1">משך יצירה</div>
                        <div className="flex items-center space-x-1 rtl:space-x-reverse">
                          <Clock className="h-4 w-4" />
                          <span>{formatDuration(item.createdAt, item.completedAt)}</span>
                        </div>
                      </div>
                    </div>
                    
                    {item.status === 'completed' && (
                      <div className="flex items-center space-x-4 rtl:space-x-reverse mt-3 text-sm text-gray-600">
                        <span>גודל קובץ: {item.fileSize}</span>
                        <span>הורדות: {item.downloadCount}</span>
                        {item.recipients && (
                          <span>נשלח ל-{item.recipients.length} נמענים</span>
                        )}
                      </div>
                    )}
                    
                    {item.error && (
                      <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                        <div className="flex items-center space-x-2 rtl:space-x-reverse">
                          <AlertCircle className="h-4 w-4 text-red-600" />
                          <span className="text-sm font-medium text-red-800">שגיאה:</span>
                        </div>
                        <p className="text-sm text-red-700 mt-1">{item.error}</p>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    {item.status === 'completed' && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => downloadReport(item)}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        
                        {item.recipients && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => resendReport(item)}
                          >
                            <Mail className="h-4 w-4" />
                          </Button>
                        )}
                      </>
                    )}
                    
                    {item.status === 'failed' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => retryReport(item.id)}
                      >
                        נסה שוב
                      </Button>
                    )}
                    
                    <Button
                      variant="outline"
                      size="sm"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteReport(item.id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredHistory.length === 0 && (
        <Card>
          <CardContent className="p-8 text-center">
            <History className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              אין היסטוריית דוחות
            </h3>
            <p className="text-gray-600">
              {searchTerm || statusFilter !== 'all' || typeFilter !== 'all' 
                ? 'לא נמצאו דוחות התואמים לקריטריונים' 
                : 'דוחות שיווצרו יופיעו כאן'}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};