import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Calendar, 
  Plus, 
  Edit, 
  Trash2, 
  Clock,
  Mail,
  Users,
  Play,
  Pause,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

interface ScheduledReport {
  id: string;
  name: string;
  templateName: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  dayOfWeek?: number; // 0-6 for weekly
  dayOfMonth?: number; // 1-31 for monthly
  time: string; // HH:MM format
  recipients: string[];
  isActive: boolean;
  lastRun?: Date;
  nextRun: Date;
  status: 'active' | 'paused' | 'error';
  createdAt: Date;
}

const mockScheduledReports: ScheduledReport[] = [
  {
    id: '1',
    name: 'דוח ביצועים שבועי',
    templateName: 'דוח ביצועים שבועי',
    frequency: 'weekly',
    dayOfWeek: 1, // Monday
    time: '09:00',
    recipients: ['manager@company.com', 'sales@company.com'],
    isActive: true,
    lastRun: new Date('2024-01-22T09:00:00'),
    nextRun: new Date('2024-01-29T09:00:00'),
    status: 'active',
    createdAt: new Date('2024-01-01')
  },
  {
    id: '2',
    name: 'סיכום יומי',
    templateName: 'דוח סיכום',
    frequency: 'daily',
    time: '18:00',
    recipients: ['team-lead@company.com'],
    isActive: true,
    lastRun: new Date('2024-01-23T18:00:00'),
    nextRun: new Date('2024-01-24T18:00:00'),
    status: 'active',
    createdAt: new Date('2024-01-15')
  },
  {
    id: '3',
    name: 'דוח חודשי מנהלים',
    templateName: 'ניתוח מפורט לקוחות',
    frequency: 'monthly',
    dayOfMonth: 1,
    time: '08:00',
    recipients: ['ceo@company.com', 'vp-sales@company.com'],
    isActive: false,
    lastRun: new Date('2024-01-01T08:00:00'),
    nextRun: new Date('2024-02-01T08:00:00'),
    status: 'paused',
    createdAt: new Date('2023-12-01')
  }
];

const frequencyLabels = {
  daily: 'יומי',
  weekly: 'שבועי',
  monthly: 'חודשי'
};

const statusConfig = {
  active: { label: 'פעיל', color: 'bg-green-100 text-green-700', icon: CheckCircle },
  paused: { label: 'מושהה', color: 'bg-yellow-100 text-yellow-700', icon: Pause },
  error: { label: 'שגיאה', color: 'bg-red-100 text-red-700', icon: AlertCircle }
};

const dayNames = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

export const ScheduledReports: React.FC = () => {
  const [reports, setReports] = useState<ScheduledReport[]>(mockScheduledReports);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredReports = reports.filter(report =>
    report.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    report.templateName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleReportStatus = (reportId: string) => {
    setReports(prev => prev.map(report =>
      report.id === reportId
        ? { 
            ...report, 
            isActive: !report.isActive,
            status: !report.isActive ? 'active' : 'paused'
          }
        : report
    ));
  };

  const deleteReport = (reportId: string) => {
    setReports(prev => prev.filter(report => report.id !== reportId));
  };

  const runReportNow = (reportId: string) => {
    // TODO: Implement immediate report generation
    console.log('Running report now:', reportId);
  };

  const getFrequencyDescription = (report: ScheduledReport) => {
    switch (report.frequency) {
      case 'daily':
        return `יומי ב-${report.time}`;
      case 'weekly':
        return `שבועי ביום ${dayNames[report.dayOfWeek!]} ב-${report.time}`;
      case 'monthly':
        return `חודשי ב-${report.dayOfMonth} לחודש ב-${report.time}`;
      default:
        return '';
    }
  };

  const formatNextRun = (date: Date) => {
    const now = new Date();
    const diffMs = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'היום';
    if (diffDays === 1) return 'מחר';
    if (diffDays < 7) return `בעוד ${diffDays} ימים`;
    
    return date.toLocaleDateString('he-IL');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">דוחות מתוזמנים</h2>
          <p className="text-gray-600 text-sm mt-1">
            נהל דוחות אוטומטיים שנשלחים במועדים קבועים
          </p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-1" />
          דוח מתוזמן חדש
        </Button>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-4">
          <Input
            placeholder="חיפוש דוחות מתוזמנים..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </CardContent>
      </Card>

      {/* Reports List */}
      <div className="space-y-4">
        {filteredReports.map(report => {
          const statusInfo = statusConfig[report.status];
          const StatusIcon = statusInfo.icon;
          
          return (
            <Card key={report.id}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 rtl:space-x-reverse mb-2">
                      <h3 className="text-lg font-medium">{report.name}</h3>
                      <Badge className={statusInfo.color}>
                        <StatusIcon className="h-3 w-3 mr-1" />
                        {statusInfo.label}
                      </Badge>
                      <Badge variant="outline">
                        {frequencyLabels[report.frequency]}
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                      <div>
                        <div className="font-medium text-gray-900 mb-1">תבנית</div>
                        <div>{report.templateName}</div>
                      </div>
                      
                      <div>
                        <div className="font-medium text-gray-900 mb-1">תזמון</div>
                        <div className="flex items-center space-x-1 rtl:space-x-reverse">
                          <Clock className="h-4 w-4" />
                          <span>{getFrequencyDescription(report)}</span>
                        </div>
                      </div>
                      
                      <div>
                        <div className="font-medium text-gray-900 mb-1">נמענים</div>
                        <div className="flex items-center space-x-1 rtl:space-x-reverse">
                          <Mail className="h-4 w-4" />
                          <span>{report.recipients.length} נמענים</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 text-sm">
                      {report.lastRun && (
                        <div>
                          <span className="text-gray-600">הרצה אחרונה: </span>
                          <span className="font-medium">
                            {report.lastRun.toLocaleDateString('he-IL')} ב-{report.lastRun.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      )}
                      
                      <div>
                        <span className="text-gray-600">הרצה הבאה: </span>
                        <span className="font-medium">
                          {formatNextRun(report.nextRun)} ב-{report.time}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <Switch
                      checked={report.isActive}
                      onCheckedChange={() => toggleReportStatus(report.id)}
                    />
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => runReportNow(report.id)}
                      disabled={!report.isActive}
                    >
                      <Play className="h-4 w-4" />
                    </Button>
                    
                    <Button
                      variant="outline"
                      size="sm"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteReport(report.id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                
                {/* Recipients List */}
                <div className="mt-4 pt-4 border-t">
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <Users className="h-4 w-4 text-gray-400" />
                    <span className="text-sm font-medium text-gray-700">נמענים:</span>
                    <div className="flex flex-wrap gap-1">
                      {report.recipients.map((email, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {email}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredReports.length === 0 && (
        <Card>
          <CardContent className="p-8 text-center">
            <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              אין דוחות מתוזמנים
            </h3>
            <p className="text-gray-600 mb-4">
              {searchTerm ? 'לא נמצאו דוחות התואמים לחיפוש' : 'צור דוח מתוזמן חדש כדי להתחיל'}
            </p>
            <Button>
              <Plus className="h-4 w-4 mr-1" />
              צור דוח מתוזמן
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};