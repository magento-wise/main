import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Activity, 
  Server, 
  Database, 
  Cpu, 
  HardDrive,
  Users,
  Phone,
  TrendingUp,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';

interface SystemMetric {
  name: string;
  value: string;
  status: 'healthy' | 'warning' | 'critical';
  change?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const systemMetrics: SystemMetric[] = [
  {
    name: 'זמן פעילות מערכת',
    value: '99.9%',
    status: 'healthy',
    change: '+0.1%',
    icon: Activity
  },
  {
    name: 'עומס שרת',
    value: '45%',
    status: 'healthy',
    change: '-5%',
    icon: Server
  },
  {
    name: 'שימוש מעבד',
    value: '62%',
    status: 'warning',
    change: '+8%',
    icon: Cpu
  },
  {
    name: 'שימוש זיכרון',
    value: '78%',
    status: 'warning',
    change: '+12%',
    icon: HardDrive
  },
  {
    name: 'שימוש מסד נתונים',
    value: '34%',
    status: 'healthy',
    change: '+2%',
    icon: Database
  }
];

const usageStats = {
  totalCalls: 15420,
  callsToday: 342,
  activeUsers: 189,
  processingQueue: 23,
  storageUsed: 245.6,
  storageTotal: 1000
};

export const SystemMetrics: React.FC = () => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      case 'warning':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
      case 'critical':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
      case 'critical':
        return <AlertTriangle className="h-4 w-4 text-red-600" />;
      default:
        return <CheckCircle className="h-4 w-4 text-gray-600" />;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          סקירת מערכת
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          מצב המערכת, ביצועים וסטטיסטיקות שימוש
        </p>
      </div>

      {/* System Health */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {systemMetrics.map((metric, index) => {
          const Icon = metric.icon;
          return (
            <Card key={index} className="dark-glow">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 rtl:space-x-reverse">
                    <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                      <Icon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                        {metric.name}
                      </p>
                      <p className="text-xl font-bold text-gray-900 dark:text-white">
                        {metric.value}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end space-y-1">
                    <Badge className={getStatusColor(metric.status)}>
                      {getStatusIcon(metric.status)}
                      <span className="mr-1">
                        {metric.status === 'healthy' ? 'תקין' : 
                         metric.status === 'warning' ? 'אזהרה' : 'קריטי'}
                      </span>
                    </Badge>
                    {metric.change && (
                      <span className={`text-xs ${
                        metric.change.startsWith('+') ? 'text-red-600' : 'text-green-600'
                      }`}>
                        {metric.change}
                      </span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Usage Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="dark-glow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  סה"כ שיחות
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {usageStats.totalCalls.toLocaleString()}
                </p>
              </div>
              <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-full">
                <Phone className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
            <div className="flex items-center mt-2 text-sm">
              <TrendingUp className="h-4 w-4 text-green-600 mr-1" />
              <span className="text-green-600">+{usageStats.callsToday}</span>
              <span className="text-gray-600 dark:text-gray-400 mr-1">היום</span>
            </div>
          </CardContent>
        </Card>

        <Card className="dark-glow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  משתמשים פעילים
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {usageStats.activeUsers}
                </p>
              </div>
              <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-full">
                <Users className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
            <div className="flex items-center mt-2 text-sm">
              <Activity className="h-4 w-4 text-blue-600 mr-1" />
              <span className="text-blue-600">כעת מחוברים</span>
            </div>
          </CardContent>
        </Card>

        <Card className="dark-glow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  תור עיבוד
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {usageStats.processingQueue}
                </p>
              </div>
              <div className="p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-full">
                <Activity className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
              </div>
            </div>
            <div className="flex items-center mt-2 text-sm">
              <span className="text-gray-600 dark:text-gray-400">שיחות בעיבוד</span>
            </div>
          </CardContent>
        </Card>

        <Card className="dark-glow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  אחסון
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {usageStats.storageUsed}GB
                </p>
              </div>
              <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-full">
                <HardDrive className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
            <div className="mt-2">
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div 
                  className="bg-purple-600 h-2 rounded-full" 
                  style={{ width: `${(usageStats.storageUsed / usageStats.storageTotal) * 100}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400 mt-1">
                <span>{usageStats.storageUsed}GB</span>
                <span>{usageStats.storageTotal}GB</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card className="dark-glow">
        <CardHeader>
          <CardTitle>פעילות אחרונה</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center space-x-3 rtl:space-x-reverse">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                15:30 - שיחה חדשה התקבלה מ-+972-50-123-4567
              </span>
            </div>
            <div className="flex items-center space-x-3 rtl:space-x-reverse">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                15:28 - ניתוח שיחה הושלם עבור לקוח ABC
              </span>
            </div>
            <div className="flex items-center space-x-3 rtl:space-x-reverse">
              <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                15:25 - משתמש חדש נרשם למערכת
              </span>
            </div>
            <div className="flex items-center space-x-3 rtl:space-x-reverse">
              <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                15:20 - גיבוי אוטומטי הושלם בהצלחה
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};